import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { requireAuth, requirePermission, requireRole } from '../middleware/auth.js';
import {
  deleteDocument,
  generateId,
  getDocument,
  listCollection,
  setDocument,
  updateDocument,
} from '../services/dataStore.js';
import { logAdminAction, getRecentAdminLogs } from '../services/auditService.js';
import { parseAndValidateStudentCsv } from '../services/csvService.js';
import { ALL_PERMISSIONS, hashPassword } from '../seed/initialData.js';
import { indexPharmifyDocument, removePharmifyDocument } from '../services/ragService.js';
import type {
  Announcement,
  AssociationEvent,
  AssociationProject,
  BlogArticle,
  EmailSubscriber,
  FinanceTransaction,
  HomepageSettings,
  LeadershipMember,
  LecturerRecord,
  LibraryResource,
  NewsArticle,
  OfficialDocument,
  Permission,
  PharmifyDocument,
  SiteStatistics,
  StudentRecord,
  TimetableItem,
  UserRecord,
} from '../types/index.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin', 'super_admin', 'lecturer'));

// --- 1. Overview Dashboard ---
adminRouter.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [students, transactions, events, announcements, logs] = await Promise.all([
      listCollection<StudentRecord>('students'),
      listCollection<FinanceTransaction>('financeTransactions'),
      listCollection<AssociationEvent>('events'),
      listCollection<Announcement>('announcements'),
      getRecentAdminLogs(10),
    ]);

    const verifiedMembers = students.filter((s) => s.membershipVerified).length;
    const paidSubscriptions = students.filter(
      (s) => s.subscriptionStatus === 'paid'
    ).length;

    const recordedIncome = transactions
      .filter((t) => t.type === 'income' || t.type === 'subscription')
      .reduce((sum, t) => sum + t.amount, 0);

    const recordedExpenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const upcomingEvents = events
      .filter((e) => e.status === 'published')
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);

    const recentAnnouncements = announcements
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 5);

    res.json({
      totalStudents: students.length,
      verifiedMembers,
      unverifiedMembers: students.length - verifiedMembers,
      paidSubscriptions,
      unpaidSubscriptions: students.length - paidSubscriptions,
      recordedIncome,
      recordedExpenses,
      netBalance: recordedIncome - recordedExpenses,
      upcomingEvents,
      recentAnnouncements,
      recentActivity: logs,
    });
  })
);

// --- 2. Member Management ---
adminRouter.get(
  '/members',
  requirePermission('manage_members'),
  asyncHandler(async (_req, res) => {
    const [students, lecturers, users] = await Promise.all([
      listCollection<StudentRecord>('students'),
      listCollection<LecturerRecord>('lecturers'),
      listCollection<UserRecord>('users'),
    ]);

    const userMap = new Map(users.map((u) => [u.uid, u]));
    res.json({
      students: students
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
        .map((s) => ({
          ...s,
          mustChangePassword: userMap.get(s.uid)?.mustChangePassword ?? true,
        })),
      lecturers: lecturers
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
        .map((l) => ({
          ...l,
          mustChangePassword: userMap.get(l.uid)?.mustChangePassword ?? true,
        })),
    });
  })
);

const provisionStudentSchema = z.object({
  registrationNumber: z.string().trim().min(4),
  fullName: z.string().trim().min(2),
  program: z.string().trim().default('Bachelor of Pharmacy'),
  yearOfStudy: z.string().trim().default('Year 1'),
  classGroup: z.string().trim().default('Year 1'),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().optional(),
  membershipVerified: z.boolean().default(true),
  subscriptionStatus: z.enum(['paid', 'unpaid']).default('unpaid'),
});

async function createProvisionedStudent(
  data: z.infer<typeof provisionStudentSchema>
): Promise<StudentRecord> {
  const now = new Date().toISOString();
  const uid = `stu-${generateId()}`;
  const cleanId = data.registrationNumber.trim();
  const internalEmail = `${cleanId.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}@students.supsa.internal`;

  const user: UserRecord = {
    id: uid,
    uid,
    identifier: cleanId,
    email: internalEmail,
    fullName: data.fullName,
    role: 'student',
    memberType: 'student',
    permissions: [],
    accountStatus: 'active',
    mustChangePassword: true,
    passwordHash: hashPassword(cleanId),
    phone: data.phone,
    createdAt: now,
    updatedAt: now,
  };
  await setDocument('users', user.id, user);

  const student: StudentRecord = {
    id: generateId(),
    uid,
    registrationNumber: cleanId,
    fullName: data.fullName,
    program: data.program,
    yearOfStudy: data.yearOfStudy,
    classGroup: data.classGroup,
    email: data.email || undefined,
    phone: data.phone,
    membershipVerified: data.membershipVerified,
    subscriptionStatus: data.subscriptionStatus,
    accountStatus: 'active',
    createdAt: now,
    updatedAt: now,
  };
  await setDocument('students', student.id, student);
  return student;
}

adminRouter.post(
  '/members/students',
  requirePermission('manage_members'),
  asyncHandler(async (req, res) => {
    const parsed = provisionStudentSchema.parse(req.body);
    const existing = await listCollection<StudentRecord>('students');
    if (
      existing.some(
        (s) =>
          s.registrationNumber.toUpperCase() ===
          parsed.registrationNumber.toUpperCase()
      )
    ) {
      throw new AppError(409, 'A student with this registration number already exists.');
    }

    const student = await createProvisionedStudent(parsed);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'STUDENT_PROVISIONED',
      targetCollection: 'students',
      targetId: student.id,
      summary: `Provisioned student ${student.fullName} (${student.registrationNumber}).`,
    });

    res.status(201).json(student);
  })
);

adminRouter.post(
  '/members/import-csv',
  requirePermission('manage_members'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      csvText: z.string().min(5),
      dryRun: z.boolean().default(false),
      defaultYearOfStudy: z.string().trim().optional(),
    });
    const { csvText, dryRun, defaultYearOfStudy } = schema.parse(req.body);

    const existing = await listCollection<StudentRecord>('students');
    const existingSet = new Set(
      existing.map((s) => s.registrationNumber.trim().toUpperCase())
    );
    const result = parseAndValidateStudentCsv(csvText, existingSet, {
      defaultYearOfStudy,
    });

    if (dryRun) {
      res.json({
        dryRun: true,
        validCount: result.validRows.length,
        duplicates: result.duplicates,
        incompleteRows: result.incompleteRows,
        preview: result.validRows.slice(0, 20),
      });
      return;
    }

    const created: StudentRecord[] = [];
    for (const row of result.validRows) {
      const s = await createProvisionedStudent(row);
      created.push(s);
    }

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'STUDENTS_CSV_IMPORTED',
      targetCollection: 'students',
      targetId: 'bulk-import',
      summary: `Imported ${created.length} students (${result.duplicates.length} duplicates skipped, ${result.incompleteRows.length} incomplete skipped).`,
    });

    res.status(201).json({
      importedCount: created.length,
      duplicates: result.duplicates,
      incompleteRows: result.incompleteRows,
    });
  })
);

adminRouter.patch(
  '/members/students/:id',
  requirePermission('manage_members'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).optional(),
      program: z.string().trim().optional(),
      yearOfStudy: z.string().trim().optional(),
      classGroup: z.string().trim().optional(),
      membershipVerified: z.boolean().optional(),
      subscriptionStatus: z.enum(['paid', 'unpaid']).optional(),
      accountStatus: z.enum(['active', 'suspended']).optional(),
    });
    const parsed = schema.parse(req.body);
    const now = new Date().toISOString();

    const updated = await updateDocument<StudentRecord>('students', String(req.params.id), {
      ...parsed,
      updatedAt: now,
    });
    if (!updated) throw new AppError(404, 'Student not found.');

    await updateDocument<UserRecord>('users', updated.uid, {
      fullName: updated.fullName,
      accountStatus: updated.accountStatus,
      updatedAt: now,
    });

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'STUDENT_UPDATED',
      targetCollection: 'students',
      targetId: updated.id,
      summary: `Updated ${updated.registrationNumber}: verified=${updated.membershipVerified}, subscription=${updated.subscriptionStatus}, status=${updated.accountStatus}.`,
    });

    res.json(updated);
  })
);

const provisionLecturerSchema = z.object({
  lecturerId: z.string().trim().min(4),
  fullName: z.string().trim().min(2),
  title: z.string().trim().default('Lecturer'),
  department: z.string().trim().default('School of Pharmacy'),
  email: z.string().trim().email().optional().or(z.literal('')),
  phone: z.string().trim().optional(),
});

adminRouter.post(
  '/members/lecturers',
  requirePermission('manage_members'),
  asyncHandler(async (req, res) => {
    const parsed = provisionLecturerSchema.parse(req.body);
    const existing = await listCollection<LecturerRecord>('lecturers');
    if (
      existing.some(
        (l) => l.lecturerId.toUpperCase() === parsed.lecturerId.toUpperCase()
      )
    ) {
      throw new AppError(409, 'Lecturer ID already exists.');
    }

    const now = new Date().toISOString();
    const uid = `lec-${generateId()}`;
    const cleanId = parsed.lecturerId.trim();
    const user: UserRecord = {
      id: uid,
      uid,
      identifier: cleanId,
      email: `${cleanId.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}@lecturers.supsa.internal`,
      fullName: parsed.fullName,
      role: 'lecturer',
      memberType: 'lecturer',
      permissions: ['manage_timetables', 'manage_library'],
      accountStatus: 'active',
      mustChangePassword: true,
      passwordHash: hashPassword(cleanId),
      phone: parsed.phone,
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('users', user.id, user);

    const lecturer: LecturerRecord = {
      id: generateId(),
      uid,
      lecturerId: cleanId,
      fullName: parsed.fullName,
      title: parsed.title,
      department: parsed.department,
      email: parsed.email || undefined,
      phone: parsed.phone,
      accountStatus: 'active',
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('lecturers', lecturer.id, lecturer);

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'LECTURER_PROVISIONED',
      targetCollection: 'lecturers',
      targetId: lecturer.id,
      summary: `Provisioned lecturer ${lecturer.fullName} (${lecturer.lecturerId}).`,
    });

    res.status(201).json(lecturer);
  })
);

adminRouter.patch(
  '/members/lecturers/:id',
  requirePermission('manage_members'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).optional(),
      title: z.string().trim().optional(),
      department: z.string().trim().optional(),
      accountStatus: z.enum(['active', 'suspended']).optional(),
    });
    const parsed = schema.parse(req.body);
    const now = new Date().toISOString();
    const updated = await updateDocument<LecturerRecord>('lecturers', String(req.params.id), {
      ...parsed,
      updatedAt: now,
    });
    if (!updated) throw new AppError(404, 'Lecturer not found.');
    await updateDocument<UserRecord>('users', updated.uid, {
      fullName: updated.fullName,
      accountStatus: updated.accountStatus,
      updatedAt: now,
    });
    res.json(updated);
  })
);

// --- 3. Leadership Management ---
adminRouter.get(
  '/leadership',
  requirePermission('manage_leadership'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<LeadershipMember>('leadership');
    res.json(list.sort((a, b) => a.order - b.order));
  })
);

const leadershipSchema = z.object({
  position: z.string().trim().min(2),
  name: z.string().trim().min(2),
  academicYear: z.string().trim().default('2026'),
  order: z.number().int().min(1).default(1),
  photoUrl: z.string().trim().optional().default(''),
  bio: z.string().trim().default(''),
  description: z.string().trim().default(''),
  isPublished: z.boolean().default(true),
});

adminRouter.post(
  '/leadership',
  requirePermission('manage_leadership'),
  asyncHandler(async (req, res) => {
    const parsed = leadershipSchema.parse(req.body);
    const item: LeadershipMember = {
      id: generateId(),
      ...parsed,
      updatedAt: new Date().toISOString(),
    };
    await setDocument('leadership', item.id, item);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'LEADERSHIP_CREATED',
      targetCollection: 'leadership',
      targetId: item.id,
      summary: `Added executive ${item.position}: ${item.name}.`,
    });
    res.status(201).json(item);
  })
);

adminRouter.patch(
  '/leadership/:id',
  requirePermission('manage_leadership'),
  asyncHandler(async (req, res) => {
    const parsed = leadershipSchema.partial().parse(req.body);
    const updated = await updateDocument<LeadershipMember>('leadership', String(req.params.id), {
      ...parsed,
      updatedAt: new Date().toISOString(),
    });
    if (!updated) throw new AppError(404, 'Leadership record not found.');
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'LEADERSHIP_UPDATED',
      targetCollection: 'leadership',
      targetId: updated.id,
      summary: `Updated executive ${updated.position} (${updated.name}).`,
    });
    res.json(updated);
  })
);

adminRouter.delete(
  '/leadership/:id',
  requirePermission('manage_leadership'),
  asyncHandler(async (req, res) => {
    await deleteDocument('leadership', String(req.params.id));
    res.json({ message: 'Leadership entry deleted.' });
  })
);

// --- 4. Finance Management (UGX Ledger, NO Payment Gateway) ---
adminRouter.get(
  '/finance',
  requirePermission('manage_finance'),
  asyncHandler(async (_req, res) => {
    const tx = await listCollection<FinanceTransaction>('financeTransactions');
    const sorted = tx.sort((a, b) => b.date.localeCompare(a.date));
    const totalIncome = sorted
      .filter((t) => t.type === 'income' || t.type === 'subscription')
      .reduce((s, t) => s + t.amount, 0);
    const totalExpenses = sorted
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    res.json({
      currency: 'UGX',
      totalIncome,
      totalExpenses,
      balance: totalIncome - totalExpenses,
      transactions: sorted,
    });
  })
);

const financeSchema = z.object({
  type: z.enum(['subscription', 'income', 'expense']),
  amount: z.number().positive('Amount must be positive (UGX).'),
  date: z.string().min(4),
  paymentMethod: z.string().trim().min(2),
  reference: z.string().trim().optional(),
  description: z.string().trim().min(3),
  memberIdentifier: z.string().trim().optional(),
});

adminRouter.post(
  '/finance',
  requirePermission('manage_finance'),
  asyncHandler(async (req, res) => {
    const parsed = financeSchema.parse(req.body);
    const entry: FinanceTransaction = {
      id: generateId(),
      ...parsed,
      recordedByUid: req.user!.uid,
      recordedByName: req.user!.fullName,
      createdAt: new Date().toISOString(),
    };
    await setDocument('financeTransactions', entry.id, entry);

    // If recording a student subscription payment, optionally sync student subscription status
    if (parsed.type === 'subscription' && parsed.memberIdentifier) {
      const students = await listCollection<StudentRecord>('students');
      const match = students.find(
        (s) =>
          s.registrationNumber.toUpperCase() ===
          parsed.memberIdentifier!.toUpperCase()
      );
      if (match) {
        await updateDocument<StudentRecord>('students', match.id, {
          subscriptionStatus: 'paid',
          updatedAt: new Date().toISOString(),
        });
      }
    }

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'FINANCE_RECORDED',
      targetCollection: 'financeTransactions',
      targetId: entry.id,
      summary: `Recorded ${entry.type} of UGX ${entry.amount.toLocaleString()}: ${entry.description}.`,
    });

    res.status(201).json(entry);
  })
);

adminRouter.delete(
  '/finance/:id',
  requirePermission('manage_finance'),
  asyncHandler(async (req, res) => {
    const deleted = await deleteDocument('financeTransactions', String(req.params.id));
    if (!deleted) throw new AppError(404, 'Transaction not found.');
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'FINANCE_DELETED',
      targetCollection: 'financeTransactions',
      targetId: String(req.params.id),
      summary: `Removed finance transaction ${String(req.params.id)}.`,
    });
    res.json({ message: 'Transaction deleted.' });
  })
);

// --- 5. Timetable Management ---
adminRouter.get(
  '/timetables',
  requirePermission('manage_timetables'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<TimetableItem>('timetables');
    res.json(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  })
);

const timetableSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(3),
  academicYear: z.string().trim().min(2),
  semester: z.string().trim().min(1),
  classGroup: z.string().trim().min(1),
  fileUrl: z.string().trim().min(1),
  fileName: z.string().trim().min(1),
  status: z.enum(['draft', 'published']).default('published'),
});

adminRouter.post(
  '/timetables',
  requirePermission('manage_timetables'),
  asyncHandler(async (req, res) => {
    const parsed = timetableSchema.parse(req.body);
    const now = new Date().toISOString();
    const item: TimetableItem = {
      id: generateId(),
      ...parsed,
      uploadedByUid: req.user!.uid,
      uploadedByName: req.user!.fullName,
      publishedAt: parsed.status === 'published' ? now : undefined,
      updatedAt: now,
    };
    await setDocument('timetables', item.id, item);

    if (item.status === 'published') {
      const notifId = generateId();
      await setDocument('notifications', notifId, {
        id: notifId,
        recipientUid: 'STUDENTS',
        title: `Timetable Published: ${item.title}`,
        message: `${item.classGroup} (${item.academicYear}, ${item.semester}) timetable is ready.`,
        type: 'timetable',
        relatedId: item.id,
        readByUids: [],
        createdAt: now,
      });
    }

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'TIMETABLE_CREATED',
      targetCollection: 'timetables',
      targetId: item.id,
      summary: `Created timetable "${item.title}" (${item.status}).`,
    });

    res.status(201).json(item);
  })
);

adminRouter.patch(
  '/timetables/:id',
  requirePermission('manage_timetables'),
  asyncHandler(async (req, res) => {
    const parsed = timetableSchema.partial().parse(req.body);
    const now = new Date().toISOString();
    const updated = await updateDocument<TimetableItem>('timetables', String(req.params.id), {
      ...parsed,
      updatedAt: now,
    });
    if (!updated) throw new AppError(404, 'Timetable not found.');
    res.json(updated);
  })
);

adminRouter.delete(
  '/timetables/:id',
  requirePermission('manage_timetables'),
  asyncHandler(async (req, res) => {
    await deleteDocument('timetables', String(req.params.id));
    res.json({ message: 'Timetable deleted.' });
  })
);

// --- 6. Library Management ---
adminRouter.get(
  '/library',
  requirePermission('manage_library'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<LibraryResource>('libraryResources');
    res.json(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  })
);

const librarySchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(3),
  category: z.string().trim().min(2),
  subtopic: z.string().trim().optional().default(''),
  resourceType: z.string().trim().optional().default('Textbook / Reference'),
  academicYear: z.string().trim().optional().default('General / All Years'),
  semester: z.string().trim().optional().default('N/A'),
  courseUnit: z.string().trim().optional().default(''),
  fileUrl: z.string().trim().min(1),
  fileName: z.string().trim().min(1),
  fileType: z.string().trim().default('PDF'),
  fileSize: z.string().trim().optional().default(''),
  status: z.enum(['draft', 'published']).default('published'),
  visibility: z.enum(['public', 'members']).optional(),
  accessLevel: z.enum(['public', 'members_only']).optional(),
});

adminRouter.post(
  '/library',
  requirePermission('manage_library'),
  asyncHandler(async (req, res) => {
    const parsed = librarySchema.parse(req.body);
    const resolvedAccess: 'public' | 'members_only' =
      parsed.accessLevel || (parsed.visibility === 'public' ? 'public' : 'members_only');
    const resolvedVisibility: 'public' | 'members' =
      resolvedAccess === 'public' ? 'public' : 'members';
    const now = new Date().toISOString();
    const item: LibraryResource = {
      id: generateId(),
      ...parsed,
      accessLevel: resolvedAccess,
      visibility: resolvedVisibility,
      uploadedByUid: req.user!.uid,
      uploadedByName: req.user!.fullName,
      uploadedAt: now,
      publishedAt: parsed.status === 'published' ? now : undefined,
      updatedAt: now,
    };
    await setDocument('libraryResources', item.id, item);

    if (item.status === 'published') {
      const nid = generateId();
      await setDocument('notifications', nid, {
        id: nid,
        recipientUid: 'ALL_MEMBERS',
        title: `New Library Resource: ${item.title}`,
        message: `${item.category} (${item.courseUnit}) is now available in the portal library.`,
        type: 'library',
        relatedId: item.id,
        readByUids: [],
        createdAt: now,
      });
    }

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'LIBRARY_CREATED',
      targetCollection: 'libraryResources',
      targetId: item.id,
      summary: `Added library resource "${item.title}".`,
    });

    res.status(201).json(item);
  })
);

adminRouter.patch(
  '/library/:id',
  requirePermission('manage_library'),
  asyncHandler(async (req, res) => {
    const parsed = librarySchema.partial().parse(req.body);
    const patch: Partial<LibraryResource> = {
      ...parsed,
      updatedAt: new Date().toISOString(),
    };
    if (parsed.accessLevel) {
      patch.visibility = parsed.accessLevel === 'public' ? 'public' : 'members';
    } else if (parsed.visibility) {
      patch.accessLevel = parsed.visibility === 'public' ? 'public' : 'members_only';
    }
    const updated = await updateDocument<LibraryResource>(
      'libraryResources',
      String(req.params.id),
      patch
    );
    if (!updated) throw new AppError(404, 'Library resource not found.');
    res.json(updated);
  })
);

adminRouter.delete(
  '/library/:id',
  requirePermission('manage_library'),
  asyncHandler(async (req, res) => {
    await deleteDocument('libraryResources', String(req.params.id));
    res.json({ message: 'Library resource deleted.' });
  })
);

// --- 7. Announcements & Notifications ---
adminRouter.get(
  '/announcements',
  requirePermission('manage_announcements'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<Announcement>('announcements');
    res.json(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  })
);

const announcementSchema = z.object({
  title: z.string().trim().min(3),
  content: z.string().trim().min(3),
  audience: z.enum(['public', 'portal', 'both']).default('both'),
  status: z.enum(['draft', 'published']).default('published'),
  isActiveTicker: z.boolean().default(true),
  imageUrl: z.string().trim().optional().default(''),
});

adminRouter.post(
  '/announcements',
  requirePermission('manage_announcements'),
  asyncHandler(async (req, res) => {
    const parsed = announcementSchema.parse(req.body);
    const now = new Date().toISOString();
    const item: Announcement = {
      id: generateId(),
      ...parsed,
      authorId: req.user!.uid,
      authorName: req.user!.fullName,
      publishedAt: parsed.status === 'published' ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('announcements', item.id, item);

    if (item.status === 'published' && (item.audience === 'portal' || item.audience === 'both')) {
      const nid = generateId();
      await setDocument('notifications', nid, {
        id: nid,
        recipientUid: 'ALL_MEMBERS',
        title: `Announcement: ${item.title}`,
        message: item.content.slice(0, 160),
        type: 'announcement',
        relatedId: item.id,
        readByUids: [],
        createdAt: now,
      });
    }

    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'ANNOUNCEMENT_CREATED',
      targetCollection: 'announcements',
      targetId: item.id,
      summary: `Created announcement "${item.title}" (${item.status}).`,
    });

    res.status(201).json(item);
  })
);

adminRouter.patch(
  '/announcements/:id',
  requirePermission('manage_announcements'),
  asyncHandler(async (req, res) => {
    const parsed = announcementSchema.partial().parse(req.body);
    const now = new Date().toISOString();
    const updated = await updateDocument<Announcement>('announcements', String(req.params.id), {
      ...parsed,
      publishedAt: parsed.status === 'published' ? now : undefined,
      updatedAt: now,
    });
    if (!updated) throw new AppError(404, 'Announcement not found.');
    res.json(updated);
  })
);

adminRouter.delete(
  '/announcements/:id',
  requirePermission('manage_announcements'),
  asyncHandler(async (req, res) => {
    await deleteDocument('announcements', String(req.params.id));
    res.json({ message: 'Announcement deleted.' });
  })
);

// --- 8. Events Management ---
adminRouter.get(
  '/events',
  requirePermission('manage_events'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<AssociationEvent>('events');
    res.json(list.sort((a, b) => a.date.localeCompare(b.date)));
  })
);

const eventSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(3),
  date: z.string().min(4),
  time: z.string().min(2),
  venue: z.string().trim().min(2),
  imageUrl: z.string().trim().optional().default(''),
  status: z.enum(['draft', 'published']).default('published'),
});

adminRouter.post(
  '/events',
  requirePermission('manage_events'),
  asyncHandler(async (req, res) => {
    const parsed = eventSchema.parse(req.body);
    const now = new Date().toISOString();
    const item: AssociationEvent = {
      id: generateId(),
      ...parsed,
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('events', item.id, item);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'EVENT_CREATED',
      targetCollection: 'events',
      targetId: item.id,
      summary: `Created event "${item.title}" on ${item.date}.`,
    });
    res.status(201).json(item);
  })
);

adminRouter.patch(
  '/events/:id',
  requirePermission('manage_events'),
  asyncHandler(async (req, res) => {
    const parsed = eventSchema.partial().parse(req.body);
    const updated = await updateDocument<AssociationEvent>('events', String(req.params.id), {
      ...parsed,
      updatedAt: new Date().toISOString(),
    });
    if (!updated) throw new AppError(404, 'Event not found.');
    res.json(updated);
  })
);

adminRouter.delete(
  '/events/:id',
  requirePermission('manage_events'),
  asyncHandler(async (req, res) => {
    await deleteDocument('events', String(req.params.id));
    res.json({ message: 'Event deleted.' });
  })
);

// --- 8b. Association Projects Management ---
adminRouter.get(
  '/projects',
  requirePermission('manage_events'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<AssociationProject>('projects');
    res.json(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  })
);

const projectSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(5),
  category: z.string().trim().default('Community & Academic'),
  status: z.enum(['current', 'completed', 'future']).default('current'),
  committeeMembers: z.array(z.string().trim().min(1)).default([]),
  leadName: z.string().trim().optional().default(''),
  startDate: z.string().trim().optional().default(''),
  targetDate: z.string().trim().optional().default(''),
  imageUrl: z.string().trim().optional().default(''),
  isPublished: z.boolean().default(true),
});

adminRouter.post(
  '/projects',
  requirePermission('manage_events'),
  asyncHandler(async (req, res) => {
    const parsed = projectSchema.parse(req.body);
    const now = new Date().toISOString();
    const item: AssociationProject = {
      id: generateId(),
      ...parsed,
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('projects', item.id, item);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'PROJECT_CREATED',
      targetCollection: 'projects',
      targetId: item.id,
      summary: `Created ${item.status} project "${item.title}" (${item.committeeMembers.length} committee members).`,
    });
    res.status(201).json(item);
  })
);

adminRouter.patch(
  '/projects/:id',
  requirePermission('manage_events'),
  asyncHandler(async (req, res) => {
    const parsed = projectSchema.partial().parse(req.body);
    const updated = await updateDocument<AssociationProject>('projects', String(req.params.id), {
      ...parsed,
      updatedAt: new Date().toISOString(),
    });
    if (!updated) throw new AppError(404, 'Project not found.');
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'PROJECT_UPDATED',
      targetCollection: 'projects',
      targetId: updated.id,
      summary: `Updated project "${updated.title}" (status: ${updated.status}).`,
    });
    res.json(updated);
  })
);

adminRouter.delete(
  '/projects/:id',
  requirePermission('manage_events'),
  asyncHandler(async (req, res) => {
    await deleteDocument('projects', String(req.params.id));
    res.json({ message: 'Project deleted.' });
  })
);

// --- 9. Blog & News Management ---
function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

adminRouter.get(
  '/blog',
  requirePermission('manage_blog'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<BlogArticle>('blogArticles');
    res.json(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  })
);

const blogSchema = z.object({
  title: z.string().trim().min(3),
  excerpt: z.string().trim().min(10),
  content: z.string().trim().min(20),
  category: z.string().trim().min(2),
  author: z.string().trim().min(2),
  featuredImageUrl: z.string().trim().optional().default(''),
  status: z.enum(['draft', 'published']).default('draft'),
});

adminRouter.post(
  '/blog',
  requirePermission('manage_blog'),
  asyncHandler(async (req, res) => {
    const parsed = blogSchema.parse(req.body);
    const now = new Date().toISOString();
    const article: BlogArticle = {
      id: generateId(),
      slug: slugify(parsed.title),
      ...parsed,
      publishedAt: parsed.status === 'published' ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('blogArticles', article.id, article);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'BLOG_CREATED',
      targetCollection: 'blogArticles',
      targetId: article.id,
      summary: `Created blog article "${article.title}" (${article.status}).`,
    });
    res.status(201).json(article);
  })
);

adminRouter.patch(
  '/blog/:id',
  requirePermission('manage_blog'),
  asyncHandler(async (req, res) => {
    const parsed = blogSchema.partial().parse(req.body);
    const now = new Date().toISOString();
    const existing = await getDocument<BlogArticle>('blogArticles', String(req.params.id));
    if (!existing) throw new AppError(404, 'Blog article not found.');
    const updated = await updateDocument<BlogArticle>('blogArticles', String(req.params.id), {
      ...parsed,
      publishedAt:
        parsed.status === 'published' && !existing.publishedAt
          ? now
          : existing.publishedAt,
      updatedAt: now,
    });
    res.json(updated);
  })
);

adminRouter.delete(
  '/blog/:id',
  requirePermission('manage_blog'),
  asyncHandler(async (req, res) => {
    await deleteDocument('blogArticles', String(req.params.id));
    res.json({ message: 'Blog article deleted.' });
  })
);

// News management (kept separate from Blog)
adminRouter.get(
  '/news',
  requirePermission('manage_news'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<NewsArticle>('news');
    res.json(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  })
);

const newsSchema = z.object({
  title: z.string().trim().min(3),
  excerpt: z.string().trim().min(10),
  content: z.string().trim().min(20),
  category: z.string().trim().min(2),
  authorName: z.string().trim().default('SUPSA Communications'),
  featuredImageUrl: z.string().trim().optional().default(''),
  status: z.enum(['draft', 'published']).default('published'),
});

adminRouter.post(
  '/news',
  requirePermission('manage_news'),
  asyncHandler(async (req, res) => {
    const parsed = newsSchema.parse(req.body);
    const now = new Date().toISOString();
    const article: NewsArticle = {
      id: generateId(),
      slug: slugify(parsed.title),
      ...parsed,
      publishedAt: parsed.status === 'published' ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };
    await setDocument('news', article.id, article);
    res.status(201).json(article);
  })
);

adminRouter.patch(
  '/news/:id',
  requirePermission('manage_news'),
  asyncHandler(async (req, res) => {
    const parsed = newsSchema.partial().parse(req.body);
    const now = new Date().toISOString();
    const updated = await updateDocument<NewsArticle>('news', String(req.params.id), {
      ...parsed,
      updatedAt: now,
    });
    if (!updated) throw new AppError(404, 'News article not found.');
    res.json(updated);
  })
);

adminRouter.delete(
  '/news/:id',
  requirePermission('manage_news'),
  asyncHandler(async (req, res) => {
    await deleteDocument('news', String(req.params.id));
    res.json({ message: 'News article deleted.' });
  })
);

// --- 10. Documents Management ---
adminRouter.get(
  '/documents',
  requirePermission('manage_documents'),
  asyncHandler(async (_req, res) => {
    const list = await listCollection<OfficialDocument>('documents');
    res.json(list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  })
);

const documentSchema = z.object({
  title: z.string().trim().min(3),
  category: z.enum(['constitution', 'minutes', 'report', 'official', 'academic']),
  visibility: z.enum(['draft', 'public', 'members', 'executive']),
  fileUrl: z.string().trim().min(1),
  fileName: z.string().trim().min(1),
  description: z.string().trim().min(3),
});

adminRouter.post(
  '/documents',
  requirePermission('manage_documents'),
  asyncHandler(async (req, res) => {
    const parsed = documentSchema.parse(req.body);
    const item: OfficialDocument = {
      id: generateId(),
      ...parsed,
      uploadedByName: req.user!.fullName,
      createdAt: new Date().toISOString(),
    };
    await setDocument('documents', item.id, item);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'DOCUMENT_UPLOADED',
      targetCollection: 'documents',
      targetId: item.id,
      summary: `Uploaded official document "${item.title}" (${item.visibility}).`,
    });
    res.status(201).json(item);
  })
);

adminRouter.patch(
  '/documents/:id',
  requirePermission('manage_documents'),
  asyncHandler(async (req, res) => {
    const parsed = documentSchema.partial().parse(req.body);
    const updated = await updateDocument<OfficialDocument>(
      'documents',
      String(req.params.id),
      parsed
    );
    if (!updated) throw new AppError(404, 'Document not found.');
    res.json(updated);
  })
);

adminRouter.delete(
  '/documents/:id',
  requirePermission('manage_documents'),
  asyncHandler(async (req, res) => {
    await deleteDocument('documents', String(req.params.id));
    res.json({ message: 'Document removed.' });
  })
);

// --- 12. Administration, Website Media & Settings ---
adminRouter.get(
  '/settings',
  requirePermission('manage_settings'),
  asyncHandler(async (_req, res) => {
    const [homepage, statistics, users, subscribers] = await Promise.all([
      getDocument<HomepageSettings>('platformSettings', 'homepage'),
      getDocument<SiteStatistics>('platformSettings', 'statistics'),
      listCollection<UserRecord>('users'),
      listCollection<EmailSubscriber>('emailSubscribers'),
    ]);

    const adminAccounts = users
      .filter((u) => u.role === 'admin' || u.role === 'super_admin' || u.role === 'lecturer')
      .map(({ passwordHash: _ph, ...safe }) => safe);

    res.json({ homepage, statistics, adminAccounts, subscribers });
  })
);

adminRouter.put(
  '/settings/homepage',
  requirePermission('manage_settings'),
  asyncHandler(async (req, res) => {
    const existing = await getDocument<HomepageSettings>('platformSettings', 'homepage');
    if (!existing) throw new AppError(404, 'Homepage settings not initialized.');
    const updated: HomepageSettings = {
      ...existing,
      ...req.body,
      id: 'homepage',
      updatedAt: new Date().toISOString(),
    };
    await setDocument('platformSettings', 'homepage', updated);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'WEBSITE_MEDIA_UPDATED',
      targetCollection: 'platformSettings',
      targetId: 'homepage',
      summary: 'Updated public website photos, hero slides, or institutional sections.',
    });
    res.json(updated);
  })
);

adminRouter.put(
  '/settings/statistics',
  requirePermission('manage_settings'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      members: z.number().int().min(0),
      publicResources: z.number().int().min(0),
      completedProjects: z.number().int().min(0),
      platformAccess: z.string().trim().min(1),
    });
    const parsed = schema.parse(req.body);
    const updated: SiteStatistics = {
      id: 'statistics',
      ...parsed,
      updatedAt: new Date().toISOString(),
    };
    await setDocument('platformSettings', 'statistics', updated);
    res.json(updated);
  })
);

adminRouter.post(
  '/admin-accounts',
  requireRole('super_admin'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      identifier: z
        .string()
        .trim()
        .min(3, 'Login ID must be at least 3 characters (e.g. SUPSA-ADMIN-0002).')
        .max(50),
      fullName: z.string().trim().min(2, 'Full name is required.').max(120),
      email: z.string().trim().email().optional().or(z.literal('')),
      password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
      role: z.enum(['admin', 'super_admin']).default('admin'),
      permissions: z.array(z.string()).default([]),
      mustChangePassword: z.boolean().default(false),
    });

    const parsed = schema.parse(req.body);
    const identifier = parsed.identifier.toUpperCase();
    const existingUsers = await listCollection<UserRecord>('users');
    if (existingUsers.some((u) => u.identifier.trim().toUpperCase() === identifier)) {
      throw new AppError(409, `An account with login ID "${identifier}" already exists.`);
    }

    const now = new Date().toISOString();
    const uid = `admin-${generateId()}`;
    const safeEmail =
      parsed.email && parsed.email.trim()
        ? parsed.email.trim().toLowerCase()
        : `${identifier.toLowerCase().replace(/[^a-z0-9-]/g, '-')}@supsa.seeta.internal`;

    const newAccount: UserRecord = {
      id: uid,
      uid,
      identifier,
      email: safeEmail,
      fullName: parsed.fullName,
      role: parsed.role,
      memberType: 'lecturer',
      permissions:
        parsed.role === 'super_admin'
          ? ALL_PERMISSIONS
          : (parsed.permissions.filter((p) =>
              ALL_PERMISSIONS.includes(p as Permission)
            ) as Permission[]),
      accountStatus: 'active',
      mustChangePassword: parsed.mustChangePassword,
      passwordHash: hashPassword(parsed.password),
      createdAt: now,
      updatedAt: now,
    };

    await setDocument('users', newAccount.id, newAccount);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'ADMIN_ACCOUNT_CREATED',
      targetCollection: 'users',
      targetId: newAccount.id,
      summary: `Created ${newAccount.role} account ${newAccount.identifier} (${newAccount.fullName}) with ${newAccount.permissions.length} section permissions.`,
    });

    const { passwordHash: _ph, ...safe } = newAccount;
    res.status(201).json(safe);
  })
);

adminRouter.patch(
  '/admin-accounts/:id',
  requireRole('super_admin'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      fullName: z.string().trim().min(2).max(120).optional(),
      email: z.string().trim().email().optional(),
      role: z.enum(['student', 'lecturer', 'admin', 'super_admin']).optional(),
      permissions: z.array(z.string()).optional(),
      accountStatus: z.enum(['active', 'suspended']).optional(),
      newPassword: z.string().min(6, 'New password must be at least 6 characters.').max(128).optional().or(z.literal('')),
      mustChangePassword: z.boolean().optional(),
    });
    const parsed = schema.parse(req.body);
    const targetId = String(req.params.id);
    const existing = await getDocument<UserRecord>('users', targetId);
    if (!existing) throw new AppError(404, 'Account not found.');

    if (
      targetId === req.user!.uid &&
      (parsed.accountStatus === 'suspended' || (parsed.role && parsed.role !== 'super_admin'))
    ) {
      throw new AppError(400, 'You cannot suspend or demote your own Super Admin account.');
    }

    const patch: Partial<UserRecord> = {
      updatedAt: new Date().toISOString(),
    };
    if (parsed.fullName !== undefined) patch.fullName = parsed.fullName;
    if (parsed.email !== undefined) patch.email = parsed.email.toLowerCase();
    if (parsed.role !== undefined) patch.role = parsed.role;
    if (parsed.accountStatus !== undefined) patch.accountStatus = parsed.accountStatus;
    if (parsed.mustChangePassword !== undefined) patch.mustChangePassword = parsed.mustChangePassword;
    if (parsed.permissions !== undefined) {
      patch.permissions =
        (parsed.role || existing.role) === 'super_admin'
          ? ALL_PERMISSIONS
          : (parsed.permissions.filter((p) =>
              ALL_PERMISSIONS.includes(p as Permission)
            ) as Permission[]);
    } else if (parsed.role === 'super_admin') {
      patch.permissions = ALL_PERMISSIONS;
    }
    if (parsed.newPassword && parsed.newPassword.trim()) {
      patch.passwordHash = hashPassword(parsed.newPassword);
    }

    const updated = await updateDocument<UserRecord>('users', targetId, patch);
    if (!updated) throw new AppError(404, 'Account not found.');
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'RBAC_UPDATED',
      targetCollection: 'users',
      targetId: updated.id,
      summary: `Updated role/permissions for ${updated.identifier} -> role=${updated.role}, status=${updated.accountStatus}${parsed.newPassword ? ' (password reset)' : ''}.`,
    });
    const { passwordHash: _ph, ...safe } = updated;
    res.json(safe);
  })
);

adminRouter.delete(
  '/admin-accounts/:id',
  requireRole('super_admin'),
  asyncHandler(async (req, res) => {
    const targetId = String(req.params.id);
    if (targetId === req.user!.uid) {
      throw new AppError(400, 'You cannot delete your own Super Admin account.');
    }
    const existing = await getDocument<UserRecord>('users', targetId);
    if (!existing) throw new AppError(404, 'Account not found.');
    await deleteDocument('users', targetId);
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'ADMIN_ACCOUNT_DELETED',
      targetCollection: 'users',
      targetId,
      summary: `Deleted admin account ${existing.identifier} (${existing.fullName}).`,
    });
    res.json({ message: `Deleted account ${existing.identifier}.` });
  })
);

// Pharmify Knowledge Base Admin
adminRouter.get(
  '/pharmify/docs',
  requirePermission('manage_pharmify'),
  asyncHandler(async (_req, res) => {
    const docs = await listCollection<PharmifyDocument>('pharmifyDocuments');
    res.json(docs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  })
);

adminRouter.post(
  '/pharmify/docs',
  requirePermission('manage_pharmify'),
  asyncHandler(async (req, res) => {
    const schema = z.object({
      title: z.string().trim().min(3),
      sourceType: z.enum([
        'constitution',
        'objectives',
        'leadership',
        'announcement',
        'event',
        'resource',
        'document',
        'manual',
      ]),
      accessLevel: z.enum(['public', 'student', 'lecturer', 'admin']),
      rawText: z.string().trim().min(20),
    });
    const parsed = schema.parse(req.body);
    const result = await indexPharmifyDocument({
      ...parsed,
      uploadedByName: req.user!.fullName,
    });
    await logAdminAction({
      actorUid: req.user!.uid,
      actorName: req.user!.fullName,
      actorRole: req.user!.role,
      action: 'PHARMIFY_DOC_INDEXED',
      targetCollection: 'pharmifyDocuments',
      targetId: result.document.id,
      summary: `Indexed "${result.document.title}" (${result.chunkCount} chunks, access=${result.document.accessLevel}).`,
    });
    res.status(201).json(result);
  })
);

adminRouter.delete(
  '/pharmify/docs/:id',
  requirePermission('manage_pharmify'),
  asyncHandler(async (req, res) => {
    await removePharmifyDocument(String(req.params.id));
    res.json({ message: 'Mr Supsa knowledge document removed.' });
  })
);

// --- 13. Administrative Activity Log ---
adminRouter.get(
  '/audit-logs',
  requirePermission('view_audit_logs'),
  asyncHandler(async (_req, res) => {
    const logs = await getRecentAdminLogs(150);
    res.json(logs);
  })
);

import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import {
  generateId,
  listCollection,
  setDocument,
  updateDocument,
} from '../services/dataStore.js';
import { logAdminAction } from '../services/auditService.js';
import type {
  Announcement,
  Election,
  LecturerRecord,
  LibraryResource,
  NotificationItem,
  OfficialDocument,
  StudentRecord,
  TimetableItem,
  UserRecord,
} from '../types/index.js';

export const portalRouter = Router();

portalRouter.use(requireAuth);

async function isEligibleForActiveElection(user: UserRecord): Promise<boolean> {
  if (user.memberType !== 'student') return false;
  const students = await listCollection<StudentRecord>('students');
  const student = students.find(
    (s) => s.uid === user.uid || s.registrationNumber === user.identifier
  );
  if (!student || !student.membershipVerified) return false;

  const elections = await listCollection<Election>('elections');
  const now = Date.now();
  return elections.some((e) => {
    const openTime = new Date(e.opensAt).getTime();
    const closeTime = new Date(e.closesAt).getTime();
    const isWithinWindow = e.status === 'open' && now >= openTime && now <= closeTime;
    if (!isWithinWindow) return false;
    if (e.eligibleYears.length > 0 && !e.eligibleYears.includes(student.yearOfStudy)) {
      return false;
    }
    return true;
  });
}

portalRouter.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const [announcements, notifications, timetables, library, students, lecturers, hasActiveElection] =
      await Promise.all([
        listCollection<Announcement>('announcements'),
        listCollection<NotificationItem>('notifications'),
        listCollection<TimetableItem>('timetables'),
        listCollection<LibraryResource>('libraryResources'),
        listCollection<StudentRecord>('students'),
        listCollection<LecturerRecord>('lecturers'),
        isEligibleForActiveElection(user),
      ]);

    const portalAnnouncements = announcements
      .filter(
        (a) =>
          a.status === 'published' &&
          (a.audience === 'portal' || a.audience === 'both')
      )
      .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt))
      .slice(0, 5);

    const userNotifications = notifications
      .filter(
        (n) =>
          n.recipientUid === user.uid ||
          n.recipientUid === 'ALL_MEMBERS' ||
          (n.recipientUid === 'STUDENTS' && user.memberType === 'student') ||
          (n.recipientUid === 'LECTURERS' && user.memberType === 'lecturer')
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const unreadCount = userNotifications.filter(
      (n) => !n.readByUids.includes(user.uid)
    ).length;

    const student =
      user.memberType === 'student'
        ? students.find(
            (s) => s.uid === user.uid || s.registrationNumber === user.identifier
          ) || null
        : null;

    const lecturer =
      user.memberType === 'lecturer'
        ? lecturers.find(
            (l) => l.uid === user.uid || l.lecturerId === user.identifier
          ) || null
        : null;

    res.json({
      student,
      lecturer,
      recentAnnouncements: portalAnnouncements,
      recentNotifications: userNotifications.slice(0, 5),
      unreadNotificationsCount: unreadCount,
      timetablesCount: timetables.filter((t) => t.status === 'published').length,
      libraryCount: library.filter((l) => l.status === 'published').length,
      votingAvailable: hasActiveElection,
    });
  })
);

const updateProfileSchema = z.object({
  phone: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(500).optional(),
  photoUrl: z.string().trim().max(1000).optional(),
});

portalRouter.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const parsed = updateProfileSchema.parse(req.body);
    const now = new Date().toISOString();

    await updateDocument<UserRecord>('users', user.id, {
      phone: parsed.phone ?? user.phone,
      bio: parsed.bio ?? user.bio,
      photoUrl: parsed.photoUrl ?? user.photoUrl,
      updatedAt: now,
    });

    if (user.memberType === 'student') {
      const students = await listCollection<StudentRecord>('students');
      const s = students.find(
        (item) => item.uid === user.uid || item.registrationNumber === user.identifier
      );
      if (s) {
        await updateDocument<StudentRecord>('students', s.id, {
          phone: parsed.phone ?? s.phone,
          bio: parsed.bio ?? s.bio,
          photoUrl: parsed.photoUrl ?? s.photoUrl,
          updatedAt: now,
        });
      }
    } else {
      const lecturers = await listCollection<LecturerRecord>('lecturers');
      const l = lecturers.find(
        (item) => item.uid === user.uid || item.lecturerId === user.identifier
      );
      if (l) {
        await updateDocument<LecturerRecord>('lecturers', l.id, {
          phone: parsed.phone ?? l.phone,
          bio: parsed.bio ?? l.bio,
          photoUrl: parsed.photoUrl ?? l.photoUrl,
          updatedAt: now,
        });
      }
    }

    res.json({ message: 'Profile updated successfully.' });
  })
);

portalRouter.get(
  '/timetables',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<TimetableItem>('timetables');
    res.json(
      list
        .filter((t) => t.status === 'published')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );
  })
);

const timetableUploadSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(3),
  academicYear: z.string().trim().min(2),
  semester: z.string().trim().min(1),
  classGroup: z.string().trim().min(1),
  fileUrl: z.string().trim().min(1),
  fileName: z.string().trim().min(1),
});

portalRouter.post(
  '/timetables',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const canUpload =
      user.role === 'super_admin' ||
      user.role === 'lecturer' ||
      user.permissions.includes('manage_timetables');
    if (!canUpload) {
      throw new AppError(403, 'Only authorized lecturers and executives can upload timetables.');
    }

    const parsed = timetableUploadSchema.parse(req.body);
    const now = new Date().toISOString();
    const item: TimetableItem = {
      id: generateId(),
      ...parsed,
      status: 'published',
      uploadedByUid: user.uid,
      uploadedByName: user.fullName,
      publishedAt: now,
      updatedAt: now,
    };
    await setDocument('timetables', item.id, item);

    await setDocument('notifications', generateId(), {
      id: generateId(),
      recipientUid: 'STUDENTS',
      title: `New Timetable: ${item.title}`,
      message: `${item.classGroup} (${item.academicYear}, ${item.semester}) timetable is now available.`,
      type: 'timetable',
      relatedId: item.id,
      readByUids: [],
      createdAt: now,
    });

    await logAdminAction({
      actorUid: user.uid,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'TIMETABLE_PUBLISHED',
      targetCollection: 'timetables',
      targetId: item.id,
      summary: `Published timetable "${item.title}" for ${item.classGroup}.`,
    });

    res.status(201).json(item);
  })
);

portalRouter.get(
  '/library',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<LibraryResource>('libraryResources');
    res.json(
      list
        .filter((l) => l.status === 'published')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    );
  })
);

const libraryUploadSchema = z.object({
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

portalRouter.post(
  '/library',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const canUpload =
      user.role === 'super_admin' ||
      user.role === 'lecturer' ||
      user.permissions.includes('manage_library');
    if (!canUpload) {
      throw new AppError(
        403,
        'Ordinary students do not have permission to upload library materials.'
      );
    }

    const parsed = libraryUploadSchema.parse(req.body);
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
      uploadedByUid: user.uid,
      uploadedByName: user.fullName,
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
        message: `${item.category} (${item.courseUnit}) added by ${user.fullName}.`,
        type: 'library',
        relatedId: item.id,
        readByUids: [],
        createdAt: now,
      });
    }

    await logAdminAction({
      actorUid: user.uid,
      actorName: user.fullName,
      actorRole: user.role,
      action: 'LIBRARY_PUBLISHED',
      targetCollection: 'libraryResources',
      targetId: item.id,
      summary: `Published library material "${item.title}".`,
    });

    res.status(201).json(item);
  })
);

portalRouter.get(
  '/notifications',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const all = await listCollection<NotificationItem>('notifications');
    const mine = all
      .filter(
        (n) =>
          n.recipientUid === user.uid ||
          n.recipientUid === 'ALL_MEMBERS' ||
          (n.recipientUid === 'STUDENTS' && user.memberType === 'student') ||
          (n.recipientUid === 'LECTURERS' && user.memberType === 'lecturer')
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((n) => ({
        ...n,
        isRead: n.readByUids.includes(user.uid),
      }));
    res.json(mine);
  })
);

portalRouter.post(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const all = await listCollection<NotificationItem>('notifications');
    const found = all.find((n) => n.id === req.params.id);
    if (!found) throw new AppError(404, 'Notification not found.');

    if (!found.readByUids.includes(user.uid)) {
      await updateDocument<NotificationItem>('notifications', found.id, {
        readByUids: [...found.readByUids, user.uid],
      });
    }
    res.json({ message: 'Notification marked as read.' });
  })
);

portalRouter.get(
  '/announcements',
  asyncHandler(async (_req, res) => {
    const list = await listCollection<Announcement>('announcements');
    res.json(
      list
        .filter(
          (a) =>
            a.status === 'published' &&
            (a.audience === 'portal' || a.audience === 'both')
        )
        .sort((a, b) => (b.publishedAt || b.createdAt).localeCompare(a.publishedAt || a.createdAt))
    );
  })
);

portalRouter.get(
  '/documents',
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const docs = await listCollection<OfficialDocument>('documents');
    res.json(
      docs.filter(
        (d) =>
          d.visibility === 'public' ||
          d.visibility === 'members' ||
          (d.visibility === 'executive' &&
            (user.role === 'admin' || user.role === 'super_admin'))
      )
    );
  })
);

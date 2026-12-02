import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { authLoginLimiter } from '../middleware/rateLimit.js';
import {
  findUserByIdentifier,
  findUserByUid,
  signToken,
  syncFirebaseUserAndClaims,
  verifySignedToken,
} from '../services/authService.js';
import { hashPassword, verifyPasswordHash } from '../seed/initialData.js';
import { listCollection, updateDocument } from '../services/dataStore.js';
import { logAdminAction } from '../services/auditService.js';
import type { LecturerRecord, StudentRecord, UserRecord } from '../types/index.js';

export const authRouter = Router();

const loginInitiateSchema = z.object({
  identifier: z.string().trim().min(3, 'Registration number or Lecturer ID is required.'),
  password: z.string().min(3, 'Password is required.'),
});

async function getMemberDetails(user: UserRecord) {
  if (user.memberType === 'student') {
    const students = await listCollection<StudentRecord>('students');
    const student = students.find(
      (s) =>
        s.uid === user.uid ||
        s.registrationNumber.toUpperCase() === user.identifier.toUpperCase()
    );
    return { student: student || null, lecturer: null };
  }
  const lecturers = await listCollection<LecturerRecord>('lecturers');
  const lecturer = lecturers.find(
    (l) =>
      l.uid === user.uid ||
      l.lecturerId.toUpperCase() === user.identifier.toUpperCase()
  );
  return { student: null, lecturer: lecturer || null };
}

authRouter.post(
  '/login-initiate',
  authLoginLimiter,
  asyncHandler(async (req, res) => {
    const { identifier, password } = loginInitiateSchema.parse(req.body);
    const user = await findUserByIdentifier(identifier);

    if (!user) {
      throw new AppError(
        401,
        'Account not provisioned. Only verified Seeta University pharmacy students and authorized lecturers can sign in.'
      );
    }
    if (user.accountStatus !== 'active') {
      throw new AppError(403, 'This account is suspended. Please contact SUPSA Executive.');
    }

    const details = await getMemberDetails(user);

    // First-login workflow: verify temporary password (matches provisioned passwordHash or identifier)
    if (user.mustChangePassword) {
      const tempMatch = user.passwordHash
        ? verifyPasswordHash(password, user.passwordHash)
        : password.trim().toUpperCase() === user.identifier.trim().toUpperCase();

      if (!tempMatch) {
        throw new AppError(401, 'Invalid temporary credentials.');
      }

      const challengeToken = signToken({
        uid: user.uid,
        type: 'first_login_challenge',
        exp: Date.now() + 15 * 60 * 1000,
      });

      res.json({
        status: 'FIRST_LOGIN_VERIFICATION',
        challengeToken,
        accountPreview: {
          identifier: user.identifier,
          fullName: user.fullName,
          role: user.role,
          memberType: user.memberType,
          program: details.student?.program,
          yearOfStudy: details.student?.yearOfStudy,
          classGroup: details.student?.classGroup,
          membershipVerified: details.student?.membershipVerified,
          subscriptionStatus: details.student?.subscriptionStatus,
          department: details.lecturer?.department,
          title: details.lecturer?.title,
        },
      });
      return;
    }

    // Returning user verification
    if (!user.passwordHash || !verifyPasswordHash(password, user.passwordHash)) {
      throw new AppError(401, 'Invalid username or password.');
    }

    const sessionToken = signToken({
      uid: user.uid,
      type: 'session',
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    const firebaseCustomToken = await syncFirebaseUserAndClaims({
      user,
      verified: details.student ? details.student.membershipVerified : true,
    });

    const { passwordHash: _ph, ...safeUser } = user;
    res.json({
      status: 'AUTHENTICATED',
      token: sessionToken,
      firebaseCustomToken,
      user: safeUser,
      ...details,
    });
  })
);

const completeFirstLoginSchema = z
  .object({
    challengeToken: z.string().min(10),
    confirmed: z.literal(true, {
      errorMap: () => ({ message: 'Please confirm your verified account details.' }),
    }),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters long.')
      .max(128),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

authRouter.post(
  '/complete-first-login',
  authLoginLimiter,
  asyncHandler(async (req, res) => {
    const parsed = completeFirstLoginSchema.parse(req.body);
    const payload = verifySignedToken(parsed.challengeToken, 'first_login_challenge');
    if (!payload) {
      throw new AppError(401, 'Verification session expired. Please sign in again.');
    }

    const user = await findUserByUid(payload.uid);
    if (!user || user.accountStatus !== 'active') {
      throw new AppError(403, 'Account not available.');
    }
    if (!user.mustChangePassword) {
      throw new AppError(400, 'First-login setup already completed.');
    }
    if (
      parsed.newPassword.trim().toUpperCase() === user.identifier.trim().toUpperCase()
    ) {
      throw new AppError(
        400,
        'Your new password must be different from your temporary registration/lecturer ID.'
      );
    }

    const updated = await updateDocument<UserRecord>('users', user.id, {
      mustChangePassword: false,
      passwordHash: hashPassword(parsed.newPassword),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) throw new AppError(500, 'Failed to update account.');

    const details = await getMemberDetails(updated);
    const firebaseCustomToken = await syncFirebaseUserAndClaims({
      user: updated,
      password: parsed.newPassword,
      verified: details.student ? details.student.membershipVerified : true,
    });

    await logAdminAction({
      actorUid: updated.uid,
      actorName: updated.fullName,
      actorRole: updated.role,
      action: 'FIRST_LOGIN_ACTIVATED',
      targetCollection: 'users',
      targetId: updated.id,
      summary: `${updated.fullName} (${updated.identifier}) verified identity and set personal password.`,
    });

    const sessionToken = signToken({
      uid: updated.uid,
      type: 'session',
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    const { passwordHash: _ph, ...safeUser } = updated;
    res.json({
      status: 'AUTHENTICATED',
      token: sessionToken,
      firebaseCustomToken,
      user: safeUser,
      ...details,
    });
  })
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const details = await getMemberDetails(user);
    const { passwordHash: _ph, ...safeUser } = user;
    res.json({ user: safeUser, ...details });
  })
);

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'New passwords do not match.',
    path: ['confirmPassword'],
  });

authRouter.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    const parsed = changePasswordSchema.parse(req.body);

    if (!user.passwordHash || !verifyPasswordHash(parsed.currentPassword, user.passwordHash)) {
      throw new AppError(400, 'Current password is incorrect.');
    }

    const updated = await updateDocument<UserRecord>('users', user.id, {
      passwordHash: hashPassword(parsed.newPassword),
      mustChangePassword: false,
      updatedAt: new Date().toISOString(),
    });

    if (updated) {
      await syncFirebaseUserAndClaims({ user: updated, password: parsed.newPassword });
    }

    res.json({ message: 'Password updated successfully.' });
  })
);

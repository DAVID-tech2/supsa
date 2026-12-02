import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api';
import {
  signInFirebaseIfTokenProvided,
  signOutFirebaseClient,
} from '../lib/firebase';
import type { LecturerProfile, StudentProfile, UserProfile } from '../lib/types';

interface AuthState {
  user: UserProfile | null;
  student: StudentProfile | null;
  lecturer: LecturerProfile | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
  completeAuthSession: (payload: {
    token: string;
    firebaseCustomToken?: string | null;
    user: UserProfile;
    student?: StudentProfile | null;
    lecturer?: LecturerProfile | null;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [lecturer, setLecturer] = useState<LecturerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setStudent(null);
      setLecturer(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{
        user: UserProfile;
        student: StudentProfile | null;
        lecturer: LecturerProfile | null;
      }>('/auth/me');
      setUser(data.user);
      setStudent(data.student);
      setLecturer(data.lecturer);
    } catch {
      setStoredToken(null);
      setUser(null);
      setStudent(null);
      setLecturer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const completeAuthSession = useCallback(
    async (payload: {
      token: string;
      firebaseCustomToken?: string | null;
      user: UserProfile;
      student?: StudentProfile | null;
      lecturer?: LecturerProfile | null;
    }) => {
      setStoredToken(payload.token);
      await signInFirebaseIfTokenProvided(payload.firebaseCustomToken);
      setUser(payload.user);
      setStudent(payload.student || null);
      setLecturer(payload.lecturer || null);
    },
    []
  );

  const logout = useCallback(async () => {
    setStoredToken(null);
    await signOutFirebaseClient();
    setUser(null);
    setStudent(null);
    setLecturer(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        student,
        lecturer,
        loading,
        refreshSession,
        completeAuthSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}


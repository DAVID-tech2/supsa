import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  LogIn,
  KeyRound,
  UserCheck,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../lib/api';
import type { LecturerProfile, StudentProfile, UserProfile } from '../../lib/types';

type Step = 'credentials' | 'first_login';

interface AccountPreview {
  identifier: string;
  fullName: string;
  role: string;
  memberType: string;
  program?: string;
  yearOfStudy?: string;
  classGroup?: string;
  membershipVerified?: boolean;
  subscriptionStatus?: string;
  department?: string;
  title?: string;
}

interface AuthenticatedPayload {
  status: 'AUTHENTICATED';
  token: string;
  firebaseCustomToken?: string | null;
  user: UserProfile;
  student?: StudentProfile | null;
  lecturer?: LecturerProfile | null;
}

interface FirstLoginPayload {
  status: 'FIRST_LOGIN_VERIFICATION';
  challengeToken: string;
  accountPreview: AccountPreview;
}

type LoginInitiateResponse = AuthenticatedPayload | FirstLoginPayload;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { completeAuthSession } = useAuth();

  const [step, setStep] = useState<Step>('credentials');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // First-login verification state
  const [challengeToken, setChallengeToken] = useState('');
  const [accountPreview, setAccountPreview] = useState<AccountPreview | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const redirectByRole = (role: string) => {
    const isExecutive = role === 'admin' || role === 'super_admin';
    navigate(isExecutive ? '/admin' : '/portal', { replace: true });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<LoginInitiateResponse>('/auth/login-initiate', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      if (res.status === 'AUTHENTICATED') {
        await completeAuthSession({
          token: res.token,
          firebaseCustomToken: res.firebaseCustomToken,
          user: res.user,
          student: res.student,
          lecturer: res.lecturer,
        });
        redirectByRole(res.user.role);
      } else {
        setChallengeToken(res.challengeToken);
        setAccountPreview(res.accountPreview);
        setConfirmed(false);
        setStep('first_login');
      }
    } catch (err) {
      setError((err as Error).message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFirstLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!confirmed) {
      setError('Please confirm that the account details above belong to you.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<AuthenticatedPayload>('/auth/complete-first-login', {
        method: 'POST',
        body: JSON.stringify({
          challengeToken,
          confirmed: true,
          newPassword,
          confirmPassword,
        }),
      });
      await completeAuthSession({
        token: res.token,
        firebaseCustomToken: res.firebaseCustomToken,
        user: res.user,
        student: res.student,
        lecturer: res.lecturer,
      });
      redirectByRole(res.user.role);
    } catch (err) {
      setError((err as Error).message || 'Failed to activate account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0B2241] via-[#0E2547] to-[#081933] px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#E0F2FE]/80 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Public Website
        </Link>

        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#E2E8F0]">
          <div className="bg-[#081933] px-6 py-7 flex flex-col items-center text-center gap-3 border-b border-[#132F57]">
            <img
              src="/assets/brand/supsa-logo.jpg"
              alt="SUPSA Official Logo"
              className="h-16 w-auto rounded-lg object-contain bg-white p-1"
            />
            <div>
              <h1 className="font-display font-bold text-xl text-white">
                SUPSA Member Portal
              </h1>
              <p className="text-xs text-[#E0F2FE]/75 mt-0.5">
                Seeta University Pharmacy Students Association
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            {error && (
              <div className="mb-5 flex items-start gap-2.5 bg-red-50 border border-red-200 text-[#C81E2B] rounded-xl px-4 py-3 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {step === 'credentials' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5">
                    Registration Number or Staff ID
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. SUPSA-STU-0001"
                    required
                    className="w-full border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00AEEF]/40 focus:border-[#00AEEF]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="First login? Use your ID as temporary password"
                      required
                      className="w-full border border-[#E2E8F0] rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-[#00AEEF]/40 focus:border-[#00AEEF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      tabIndex={-1}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2241]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white font-semibold py-3 text-sm transition flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  {loading ? 'Verifying...' : 'Sign In'}
                </button>

                <div className="rounded-xl bg-[#F0F9FF] border border-[#E0F2FE] p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                  <p>
                    Only pre-registered Seeta University Pharmacy students, authorized lecturers, and executives can access the portal. On first login, enter your Registration/Staff ID as your temporary password.
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={handleFirstLogin} className="space-y-4">
                {accountPreview && (
                  <div className="rounded-xl bg-[#F0F9FF] border border-[#E0F2FE] p-4 space-y-1.5 text-xs">
                    <div className="flex items-center gap-2 font-display font-bold text-[#0B2241] text-sm mb-1">
                      <UserCheck className="w-4 h-4 text-[#00AEEF]" /> Verify Your Account Details
                    </div>
                    <p>
                      <span className="font-semibold text-slate-600">Full Name:</span>{' '}
                      <span className="font-semibold text-[#0B2241]">{accountPreview.fullName}</span>
                    </p>
                    <p>
                      <span className="font-semibold text-slate-600">ID / Reg No:</span>{' '}
                      <span className="font-mono font-semibold text-[#0B2241]">
                        {accountPreview.identifier}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-slate-600">Role:</span>{' '}
                      <span className="capitalize font-semibold text-[#0284C7]">
                        {accountPreview.role.replace('_', ' ')}
                      </span>
                    </p>
                    {accountPreview.program && (
                      <p>
                        <span className="font-semibold text-slate-600">Program:</span>{' '}
                        {accountPreview.program} ({accountPreview.yearOfStudy})
                      </p>
                    )}
                    {accountPreview.department && (
                      <p>
                        <span className="font-semibold text-slate-600">Department:</span>{' '}
                        {accountPreview.department}
                      </p>
                    )}
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 rounded border-amber-400 text-[#00AEEF] focus:ring-[#00AEEF]"
                  />
                  <span>
                    I confirm these are my official SUPSA account details and I am setting my personal password.
                  </span>
                </label>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5">
                    New Personal Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNew ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      minLength={8}
                      required
                      className="w-full border border-[#E2E8F0] rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-[#00AEEF]/40 focus:border-[#00AEEF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((v) => !v)}
                      tabIndex={-1}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2241]"
                    >
                      {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      required
                      className="w-full border border-[#E2E8F0] rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-[#00AEEF]/40 focus:border-[#00AEEF]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      tabIndex={-1}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2241]"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white font-semibold py-3 text-sm transition flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                  {loading ? 'Activating Account...' : 'Activate Account & Enter'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials');
                    setError(null);
                  }}
                  className="w-full text-center text-xs text-slate-500 hover:text-[#0B2241] transition"
                >
                  ← Back to Sign In
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          © {new Date().getFullYear()} SUPSA — Seeta University Pharmacy Students Association
        </p>
      </div>
    </div>
  );
};
export default LoginPage;

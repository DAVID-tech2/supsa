import React, { useState } from 'react';
import { KeyRound, Save, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../lib/api';
import { AvatarInitials } from '../../components/common/AvatarInitials';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';

export default function ProfilePage() {
  const { user, student, lecturer, refreshSession } = useAuth();

  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [photoUrl, setPhotoUrl] = useState(user?.photoUrl || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!user) return null;

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      await apiRequest('/portal/profile', {
        method: 'PUT',
        body: JSON.stringify({ phone, bio, photoUrl }),
      });
      await refreshSession();
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: (err as Error).message || 'Failed to update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPassword.length < 8) {
      setPwdMsg({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setSavingPwd(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdMsg({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setPwdMsg({ type: 'error', text: (err as Error).message || 'Failed to update password.' });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241]">My Profile</h1>
        <p className="text-sm text-slate-600 mt-1">
          View your institutional credentials and manage your account security.
        </p>
      </div>

      {/* Institutional Summary */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <AvatarInitials
          name={user.fullName}
          photoUrl={user.photoUrl}
          className="w-20 h-20 rounded-2xl"
          textClassName="text-2xl font-bold"
        />
        <div className="text-center sm:text-left space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <h2 className="font-display font-bold text-xl text-[#0B2241]">{user.fullName}</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase bg-[#F0F9FF] text-[#0284C7] border border-[#E0F2FE]">
              {user.role.replace('_', ' ')}
            </span>
          </div>
          <p className="font-mono text-xs text-slate-500">ID: {user.identifier}</p>
          {student && (
            <p className="text-sm text-slate-600">
              {student.program} · {student.yearOfStudy} ({student.classGroup}) · Subscription:{' '}
              <span className="font-semibold uppercase">{student.subscriptionStatus}</span>
            </p>
          )}
          {lecturer && (
            <p className="text-sm text-slate-600">
              {lecturer.title} · {lecturer.department}
            </p>
          )}
        </div>
      </div>

      {/* Update Profile */}
      <form
        onSubmit={handleProfileSave}
        className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4"
      >
        <h3 className="font-display font-bold text-base text-[#0B2241]">Contact & Bio</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
              Phone Number
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+256..."
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
            />
          </div>

          <MediaUploadInput
            label="Profile Photograph"
            value={photoUrl}
            onChange={(url) => setPhotoUrl(url)}
            folder="/supsa/profiles"
            accept="image/*"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
            Short Bio
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your pharmacy academic interests or leadership involvement"
            className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
          />
        </div>

        {profileMsg && (
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium ${
              profileMsg.type === 'success'
                ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                : 'bg-red-50 text-[#C81E2B] border border-red-200'
            }`}
          >
            {profileMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{profileMsg.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 transition"
        >
          {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Changes
        </button>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm space-y-4"
      >
        <h3 className="font-display font-bold text-base text-[#0B2241] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#00AEEF]" /> Change Password
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#0B2241]/80 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#00AEEF] focus:outline-none"
            />
          </div>
        </div>

        {pwdMsg && (
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium ${
              pwdMsg.type === 'success'
                ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                : 'bg-red-50 text-[#C81E2B] border border-red-200'
            }`}
          >
            {pwdMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{pwdMsg.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={savingPwd}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B2241] hover:bg-[#132F57] disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 transition"
        >
          {savingPwd ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
          Update Password
        </button>
      </form>
    </div>
  );
}


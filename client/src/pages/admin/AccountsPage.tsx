import React, { useEffect, useState } from 'react';
import {
  Shield,
  Pencil,
  X,
  AlertCircle,
  Plus,
  Trash2,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import type { UserProfile, UserRole } from '../../lib/types';

interface PermissionOption {
  key: string;
  label: string;
  group: string;
}

const ADMIN_SECTIONS: PermissionOption[] = [
  { key: 'manage_members', label: 'Members & CSV Imports', group: 'Membership & Governance' },
  { key: 'manage_leadership', label: 'Executive Leadership', group: 'Membership & Governance' },
  { key: 'manage_elections', label: 'Elections & Ballots', group: 'Membership & Governance' },
  { key: 'view_election_results', label: 'View Election Tallies', group: 'Membership & Governance' },
  { key: 'manage_announcements', label: 'Announcements & Ticker', group: 'Content & Communications' },
  { key: 'manage_news', label: 'News Articles', group: 'Content & Communications' },
  { key: 'manage_blog', label: 'Blog Articles', group: 'Content & Communications' },
  { key: 'manage_events', label: 'Events & Projects', group: 'Content & Communications' },
  { key: 'manage_timetables', label: 'Timetables', group: 'Academic & Documents' },
  { key: 'manage_library', label: 'Academic Library', group: 'Academic & Documents' },
  { key: 'manage_documents', label: 'Official Documents', group: 'Academic & Documents' },
  { key: 'manage_finance', label: 'Finance Ledger (UGX)', group: 'Finance' },
  { key: 'manage_settings', label: 'Website Media & Settings', group: 'Platform & AI' },
  { key: 'manage_pharmify', label: 'Mr Supsa Knowledge Base', group: 'Platform & AI' },
  { key: 'view_audit_logs', label: 'Activity Audit Logs', group: 'Platform & AI' },
];

const PERMISSION_LABEL_MAP: Record<string, string> = Object.fromEntries(
  ADMIN_SECTIONS.map((s) => [s.key, s.label])
);

const ALL_PERMISSION_KEYS = ADMIN_SECTIONS.map((s) => s.key);

function suggestNextAdminId(accounts: UserProfile[]): string {
  let maxNum = 1;
  for (const acc of accounts) {
    const match = acc.identifier.toUpperCase().match(/^SUPSA-ADMIN-(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `SUPSA-ADMIN-${String(maxNum + 1).padStart(4, '0')}`;
}

export default function AccountsPage() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create new delegated admin modal
  const [creatingModal, setCreatingModal] = useState(false);
  const [createIdentifier, setCreateIdentifier] = useState('');
  const [createFullName, setCreateFullName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [showCreatePwd, setShowCreatePwd] = useState(false);
  const [createRole, setCreateRole] = useState<'admin' | 'super_admin'>('admin');
  const [createPermissions, setCreatePermissions] = useState<string[]>([]);
  const [createMustChange, setCreateMustChange] = useState(false);

  // Edit existing account modal
  const [editing, setEditing] = useState<UserProfile | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const [permissions, setPermissions] = useState<string[]>([]);
  const [accountStatus, setAccountStatus] = useState<'active' | 'suspended'>('active');
  const [newPassword, setNewPassword] = useState('');
  const [showEditPwd, setShowEditPwd] = useState(false);
  const [editMustChange, setEditMustChange] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ adminAccounts: UserProfile[] }>('/admin/settings');
      setAccounts(res.adminAccounts || []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load admin accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  if (user?.role !== 'super_admin') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-[#C81E2B] flex items-center gap-2">
        <AlertCircle className="w-5 h-5" />
        Only Super Admins can create accounts and manage executive section permissions.
      </div>
    );
  }

  const openCreateModal = () => {
    setError(null);
    setNotice(null);
    setCreateIdentifier(suggestNextAdminId(accounts));
    setCreateFullName('');
    setCreateEmail('');
    setCreatePassword('');
    setShowCreatePwd(false);
    setCreateRole('admin');
    setCreatePermissions([]);
    setCreateMustChange(false);
    setCreatingModal(true);
  };

  const openEdit = (acc: UserProfile) => {
    setError(null);
    setNotice(null);
    setEditing(acc);
    setEditFullName(acc.fullName);
    setRole(acc.role);
    setPermissions(acc.permissions || []);
    setAccountStatus(acc.accountStatus);
    setNewPassword('');
    setShowEditPwd(false);
    setEditMustChange(Boolean(acc.mustChangePassword));
  };

  const toggleCreatePerm = (perm: string) => {
    setCreatePermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const toggleEditPerm = (perm: string) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const createAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createRole === 'admin' && createPermissions.length === 0) {
      setError('Select at least one admin section for this official to access.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const created = await apiRequest<UserProfile>('/admin/admin-accounts', {
        method: 'POST',
        body: JSON.stringify({
          identifier: createIdentifier.trim().toUpperCase(),
          fullName: createFullName.trim(),
          email: createEmail.trim() || undefined,
          password: createPassword,
          role: createRole,
          permissions: createRole === 'super_admin' ? ALL_PERMISSION_KEYS : createPermissions,
          mustChangePassword: createMustChange,
        }),
      });
      setCreatingModal(false);
      setNotice(
        `Created ${created.identifier} (${created.fullName}). They can now sign in at /login with the password you assigned.`
      );
      await loadAccounts();
    } catch (err) {
      setError((err as Error).message || 'Failed to create admin account.');
    } finally {
      setSaving(false);
    }
  };

  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/admin/admin-accounts/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: editFullName.trim(),
          role,
          permissions: role === 'super_admin' ? ALL_PERMISSION_KEYS : permissions,
          accountStatus,
          newPassword: newPassword.trim() || undefined,
          mustChangePassword: editMustChange,
        }),
      });
      setEditing(null);
      setNotice(
        `Updated access for ${editing.identifier}${newPassword.trim() ? ' and reset password' : ''}.`
      );
      await loadAccounts();
    } catch (err) {
      setError((err as Error).message || 'Failed to update account permissions.');
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async (acc: UserProfile) => {
    if (acc.id === user.uid) return;
    if (
      !window.confirm(
        `Permanently remove admin account ${acc.identifier} (${acc.fullName})?`
      )
    ) {
      return;
    }
    setError(null);
    try {
      await apiRequest(`/admin/admin-accounts/${acc.id}`, { method: 'DELETE' });
      setNotice(`Removed account ${acc.identifier}.`);
      await loadAccounts();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete account.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241] flex items-center gap-2">
            <Shield className="w-6 h-6 text-[#00AEEF]" /> Admin Roles & Section Access (RBAC)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Create executive login accounts (e.g. <span className="font-mono">SUPSA-ADMIN-0002</span>), set their passwords, and choose the exact admin sections they can access or edit at any time.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" /> Create Admin Account
        </button>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-[#16A34A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading accounts...</div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Login ID</th>
                <th className="px-4 py-3 text-left">Official Name</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Allowed Admin Sections</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {accounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0284C7]">
                    {acc.identifier}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0B2241]">{acc.fullName}</p>
                    <p className="text-[11px] text-slate-400">{acc.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-[#F0F9FF] text-[#0284C7]">
                      {acc.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-md">
                    {acc.role === 'super_admin' ? (
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#0B2241] text-white text-[11px] font-medium">
                        All Admin Sections (Super Admin)
                      </span>
                    ) : acc.permissions.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {acc.permissions.map((p) => (
                          <span
                            key={p}
                            className="inline-block px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#0B2241] text-[11px]"
                          >
                            {PERMISSION_LABEL_MAP[p] || p}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400 italic">No admin sections assigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                        acc.accountStatus === 'active'
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : 'bg-red-50 text-[#C81E2B]'
                      }`}
                    >
                      {acc.accountStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(acc)}
                        title="Edit access & password"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF] hover:bg-[#F0F9FF]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {acc.id !== user.uid && (
                        <button
                          onClick={() => deleteAccount(acc)}
                          title="Delete account"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#C81E2B] hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Delegated Admin Modal */}
      {creatingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setCreatingModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                Create Delegated Admin Account
              </h2>
              <button onClick={() => setCreatingModal(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={createAccount} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Admin Login ID *
                  </label>
                  <input
                    required
                    value={createIdentifier}
                    onChange={(e) => setCreateIdentifier(e.target.value.toUpperCase())}
                    placeholder="SUPSA-ADMIN-0002"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono text-[#0B2241]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Name / Position *
                  </label>
                  <input
                    required
                    value={createFullName}
                    onChange={(e) => setCreateFullName(e.target.value)}
                    placeholder="e.g. Minister of Finance"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#0B2241]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Assigned Password * (min 6 chars)
                  </label>
                  <div className="relative">
                    <input
                      required
                      minLength={6}
                      type={showCreatePwd ? 'text' : 'password'}
                      value={createPassword}
                      onChange={(e) => setCreatePassword(e.target.value)}
                      placeholder="Set login password"
                      className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 pr-9 text-sm text-[#0B2241]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePwd((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2241]"
                    >
                      {showCreatePwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    placeholder="official@supsa.org"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#0B2241]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                  <select
                    value={createRole}
                    onChange={(e) => setCreateRole(e.target.value as 'admin' | 'super_admin')}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="admin">Delegated Admin (Selected Sections Only)</option>
                    <option value="super_admin">Super Admin (Full Access)</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600 pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createMustChange}
                    onChange={(e) => setCreateMustChange(e.target.checked)}
                  />
                  Require user to change password on first login
                </label>
              </div>

              {createRole === 'admin' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-slate-600">
                      Allowed Admin Sections ({createPermissions.length} selected)
                    </label>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setCreatePermissions(ALL_PERMISSION_KEYS)}
                        className="text-[#00AEEF] hover:underline font-medium"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreatePermissions([])}
                        className="text-slate-500 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-3 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
                    {ADMIN_SECTIONS.map((sec) => (
                      <label
                        key={sec.key}
                        className="flex items-start gap-2 text-xs text-[#0B2241] cursor-pointer p-1.5 rounded-lg hover:bg-white"
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={createPermissions.includes(sec.key)}
                          onChange={() => toggleCreatePerm(sec.key)}
                        />
                        <span>
                          <span className="font-semibold block">{sec.label}</span>
                          <span className="text-[10px] text-slate-400">{sec.group}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreatingModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] hover:bg-[#0284C7] text-white"
                >
                  {saving ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Existing Account Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-bold text-lg text-[#0B2241]">
                  Manage Access: {editing.identifier}
                </h2>
                <p className="text-xs text-slate-500">
                  Change allowed admin sections, role, status, or reset password at any time.
                </p>
              </div>
              <button onClick={() => setEditing(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveAccount} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#0B2241]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="admin">Delegated Admin</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="lecturer">Lecturer</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Account Status
                  </label>
                  <select
                    value={accountStatus}
                    onChange={(e) =>
                      setAccountStatus(e.target.value as 'active' | 'suspended')
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              {role !== 'super_admin' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-slate-600">
                      Allowed Admin Sections ({permissions.length} selected)
                    </label>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setPermissions(ALL_PERMISSION_KEYS)}
                        className="text-[#00AEEF] hover:underline font-medium"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermissions([])}
                        className="text-slate-500 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
                    {ADMIN_SECTIONS.map((sec) => (
                      <label
                        key={sec.key}
                        className="flex items-start gap-2 text-xs text-[#0B2241] cursor-pointer p-1.5 rounded-lg hover:bg-white"
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={permissions.includes(sec.key)}
                          onChange={() => toggleEditPerm(sec.key)}
                        />
                        <span>
                          <span className="font-semibold block">{sec.label}</span>
                          <span className="text-[10px] text-slate-400">{sec.group}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#0B2241]">
                  <KeyRound className="w-3.5 h-3.5 text-[#00AEEF]" /> Reset Password (Optional)
                </label>
                <div className="relative">
                  <input
                    type={showEditPwd ? 'text' : 'password'}
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Leave blank to keep current password"
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 pr-9 text-sm text-[#0B2241]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2241]"
                  >
                    {showEditPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editMustChange}
                    onChange={(e) => setEditMustChange(e.target.checked)}
                  />
                  Require password change on next login
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] hover:bg-[#0284C7] text-white"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

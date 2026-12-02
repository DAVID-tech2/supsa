import React, { useEffect, useState } from 'react';
import { Shield, Pencil, X, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import type { UserProfile, UserRole } from '../../lib/types';

const ALL_PERMISSIONS = [
  'manage_members',
  'manage_leadership',
  'manage_finance',
  'manage_timetables',
  'manage_library',
  'manage_announcements',
  'manage_events',
  'manage_blog',
  'manage_news',
  'manage_documents',
  'manage_elections',
  'view_election_results',
  'manage_settings',
  'view_audit_logs',
  'manage_pharmify',
];

export default function AccountsPage() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole>('admin');
  const [permissions, setPermissions] = useState<string[]>([]);
  const [accountStatus, setAccountStatus] = useState<'active' | 'suspended'>('active');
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
        Only Super Admins can manage executive roles and permissions.
      </div>
    );
  }

  const openEdit = (acc: UserProfile) => {
    setEditing(acc);
    setRole(acc.role);
    setPermissions(acc.permissions || []);
    setAccountStatus(acc.accountStatus);
  };

  const togglePerm = (perm: string) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await apiRequest(`/admin/admin-accounts/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role, permissions, accountStatus }),
      });
      setEditing(null);
      await loadAccounts();
    } catch (err) {
      setError((err as Error).message || 'Failed to update account RBAC.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-[#0B2241] flex items-center gap-2">
          <Shield className="w-6 h-6 text-[#00AEEF]" /> Executive Roles & RBAC Permissions
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure role assignments and granular permissions for authorized administrators and lecturers.
        </p>
      </div>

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
                <th className="px-4 py-3 text-left">Identifier</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Permissions</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {accounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-mono text-xs text-[#0284C7]">{acc.identifier}</td>
                  <td className="px-4 py-3 font-medium text-[#0B2241]">{acc.fullName}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-[#F0F9FF] text-[#0284C7]">
                      {acc.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500 max-w-md">
                    {acc.role === 'super_admin'
                      ? 'All permissions (Super Admin)'
                      : acc.permissions.join(', ') || 'None'}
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
                    <button
                      onClick={() => openEdit(acc)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                Edit Role: {editing.fullName}
              </h2>
              <button onClick={() => setEditing(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveAccount} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="lecturer">Lecturer</option>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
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

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Granular Permissions
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 border border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label
                      key={perm}
                      className="flex items-center gap-2 text-xs text-[#0B2241] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={permissions.includes(perm)}
                        onChange={() => togglePerm(perm)}
                      />
                      <span className="font-mono text-[11px]">{perm}</span>
                    </label>
                  ))}
                </div>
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
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] text-white"
                >
                  {saving ? 'Saving...' : 'Update Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


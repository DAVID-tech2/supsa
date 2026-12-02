import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, ArrowUp, ArrowDown } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { AvatarInitials } from '../../components/common/AvatarInitials';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type { LeadershipMember } from '../../lib/types';

export default function LeadershipAdminPage() {
  const [members, setMembers] = useState<LeadershipMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LeadershipMember | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    position: '',
    name: '',
    academicYear: '2026',
    order: '1',
    photoUrl: '',
    bio: '',
    description: '',
    isPublished: true,
  });

  const loadLeadership = async () => {
    setLoading(true);
    try {
      const list = await apiRequest<LeadershipMember[]>('/admin/leadership');
      const sorted = (Array.isArray(list) ? list : []).sort(
        (a, b) => a.order - b.order
      );
      setMembers(sorted);
    } catch (err) {
      setError((err as Error).message || 'Failed to load leadership.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeadership();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setError(null);
    setForm({
      position: '',
      name: '',
      academicYear: '2026',
      order: String(members.length + 1),
      photoUrl: '',
      bio: '',
      description: '',
      isPublished: true,
    });
    setModalOpen(true);
  };

  const openEdit = (m: LeadershipMember) => {
    setEditing(m);
    setError(null);
    setForm({
      position: m.position,
      name: m.name,
      academicYear: m.academicYear,
      order: String(m.order),
      photoUrl: m.photoUrl || '',
      bio: m.bio,
      description: m.description,
      isPublished: m.isPublished,
    });
    setModalOpen(true);
  };

  const swapMemberPositions = async (member: LeadershipMember, targetOrder: number) => {
    if (targetOrder === member.order || targetOrder < 1) return;
    setReordering(true);
    setError(null);
    try {
      const occupant = members.find(
        (other) => other.id !== member.id && other.order === targetOrder
      );
      if (occupant) {
        await Promise.all([
          apiRequest(`/admin/leadership/${member.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ order: targetOrder }),
          }),
          apiRequest(`/admin/leadership/${occupant.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ order: member.order }),
          }),
        ]);
      } else {
        await apiRequest(`/admin/leadership/${member.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ order: targetOrder }),
        });
      }
      await loadLeadership();
    } catch (err) {
      setError((err as Error).message || 'Failed to reorder leadership positions.');
    } finally {
      setReordering(false);
    }
  };

  const moveByStep = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= members.length) return;
    const current = members[index];
    const neighbor = members[targetIdx];
    setReordering(true);
    setError(null);
    try {
      const nextCurrentOrder = neighbor.order === current.order ? targetIdx + 1 : neighbor.order;
      const nextNeighborOrder = neighbor.order === current.order ? index + 1 : current.order;
      await Promise.all([
        apiRequest(`/admin/leadership/${current.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ order: nextCurrentOrder }),
        }),
        apiRequest(`/admin/leadership/${neighbor.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ order: nextNeighborOrder }),
        }),
      ]);
      await loadLeadership();
    } catch (err) {
      setError((err as Error).message || 'Failed to move leader.');
    } finally {
      setReordering(false);
    }
  };

  const saveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedOrder = Math.max(1, parseInt(form.order.trim(), 10) || 1);
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        order: parsedOrder,
      };
      if (editing) {
        const occupant =
          parsedOrder !== editing.order
            ? members.find((other) => other.id !== editing.id && other.order === parsedOrder)
            : undefined;

        await apiRequest(`/admin/leadership/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });

        // Automatically swap the leader who previously held the target slot
        if (occupant) {
          await apiRequest(`/admin/leadership/${occupant.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ order: editing.order }),
          });
        }
      } else {
        await apiRequest('/admin/leadership', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadLeadership();
    } catch (err) {
      setError((err as Error).message || 'Failed to save executive member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this leadership entry?')) return;
    try {
      await apiRequest(`/admin/leadership/${id}`, { method: 'DELETE' });
      await loadLeadership();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete entry.');
    }
  };

  const maxSlot = Math.max(members.length, ...members.map((m) => m.order), 1);
  const slotOptions = Array.from({ length: maxSlot }, (_, i) => i + 1);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            Executive Leadership Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage SUPSA cabinet offices, portraits, bios, and swap or rearrange public display positions anytime.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Executive
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading leadership...</div>
        ) : (
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Order / Swap</th>
                <th className="px-4 py-3 text-left">Official</th>
                <th className="px-4 py-3 text-left">Position</th>
                <th className="px-4 py-3 text-left">Year</th>
                <th className="px-4 py-3 text-left">Published</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {members.map((m, idx) => (
                <tr key={m.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Position order for ${m.name}`}
                        disabled={reordering}
                        value={m.order}
                        onChange={(e) => swapMemberPositions(m, Number(e.target.value))}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1 font-mono text-xs font-semibold text-[#0B2241] focus:border-[#00AEEF] focus:outline-none disabled:opacity-50"
                      >
                        {slotOptions.map((n) => (
                          <option key={n} value={n}>
                            #{n}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={reordering || idx === 0}
                        onClick={() => moveByStep(idx, -1)}
                        title="Move up"
                        className="p-1 rounded-md border border-[#E2E8F0] text-slate-500 hover:text-[#00AEEF] hover:border-[#00AEEF] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={reordering || idx === members.length - 1}
                        onClick={() => moveByStep(idx, 1)}
                        title="Move down"
                        className="p-1 rounded-md border border-[#E2E8F0] text-slate-500 hover:text-[#00AEEF] hover:border-[#00AEEF] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <AvatarInitials
                        name={m.name}
                        photoUrl={m.photoUrl}
                        className="w-9 h-9 rounded-full"
                        textClassName="text-xs font-bold"
                      />
                      <span className="font-semibold text-[#0B2241]">{m.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{m.position}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{m.academicYear}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        m.isPublished
                          ? 'bg-emerald-50 text-[#16A34A]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {m.isPublished ? 'Published' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(m)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF]"
                        title="Edit executive"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(m.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#C81E2B]"
                        title="Delete executive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                {editing ? 'Edit Executive Profile' : 'Add Executive Member'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveMember} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Position / Title *
                  </label>
                  <input
                    required
                    value={form.position}
                    onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Display Order (swaps if taken)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    required
                    value={form.order}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                      setForm((f) => ({ ...f, order: digitsOnly }));
                    }}
                    placeholder="e.g. 4"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Academic Year
                  </label>
                  <input
                    value={form.academicYear}
                    onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <MediaUploadInput
                label="Official Portrait (Optional — falls back to initials)"
                value={form.photoUrl}
                onChange={(url) => setForm((f) => ({ ...f, photoUrl: url }))}
                folder="/supsa/leadership"
              />
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Role Description
                </label>
                <input
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Short Bio</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2241] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
                />
                Visible on Public Leadership Page
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] text-white"
                >
                  {saving ? 'Saving...' : 'Save Executive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

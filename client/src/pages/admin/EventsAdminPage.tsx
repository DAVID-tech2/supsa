import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  FolderKanban,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { MediaUploadInput } from '../../components/common/MediaUploadInput';
import type {
  AssociationEvent,
  AssociationProject,
  ProjectStatus,
} from '../../lib/types';

type Tab = 'events' | 'projects';

export default function EventsAdminPage() {
  const [tab, setTab] = useState<Tab>('events');
  const [events, setEvents] = useState<AssociationEvent[]>([]);
  const [projects, setProjects] = useState<AssociationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AssociationEvent | null>(null);
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    time: '09:00',
    venue: 'Seeta University Main Hall',
    imageUrl: '',
    status: 'published' as 'draft' | 'published',
  });

  // Project modal state
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<AssociationProject | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [projectFilter, setProjectFilter] = useState<'all' | ProjectStatus>('all');
  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    category: 'Community & Health Outreach',
    status: 'current' as ProjectStatus,
    committeeInput: '',
    leadName: '',
    startDate: '',
    targetDate: '',
    imageUrl: '',
    isPublished: true,
  });

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [evList, projList] = await Promise.all([
        apiRequest<AssociationEvent[]>('/admin/events'),
        apiRequest<AssociationProject[]>('/admin/projects'),
      ]);
      setEvents(Array.isArray(evList) ? evList : []);
      setProjects(Array.isArray(projList) ? projList : []);
    } catch (err) {
      setError((err as Error).message || 'Failed to load events & projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // --- Events Handlers ---
  const openCreateEvent = () => {
    setEditingEvent(null);
    setEventForm({
      title: '',
      description: '',
      date: new Date().toISOString().slice(0, 10),
      time: '09:00',
      venue: 'Seeta University Main Hall',
      imageUrl: '',
      status: 'published',
    });
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: AssociationEvent) => {
    setEditingEvent(ev);
    setEventForm({
      title: ev.title,
      description: ev.description,
      date: ev.date,
      time: ev.time,
      venue: ev.venue,
      imageUrl: ev.imageUrl || '',
      status: ev.status,
    });
    setEventModalOpen(true);
  };

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    setError(null);
    try {
      if (editingEvent) {
        await apiRequest(`/admin/events/${editingEvent.id}`, {
          method: 'PATCH',
          body: JSON.stringify(eventForm),
        });
      } else {
        await apiRequest('/admin/events', {
          method: 'POST',
          body: JSON.stringify(eventForm),
        });
      }
      setEventModalOpen(false);
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to save event.');
    } finally {
      setSavingEvent(false);
    }
  };

  const deleteEvent = async (id: string) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      await apiRequest(`/admin/events/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete event.');
    }
  };

  // --- Projects Handlers ---
  const openCreateProject = () => {
    setEditingProject(null);
    setProjectForm({
      title: '',
      description: '',
      category: 'Community & Health Outreach',
      status: 'current',
      committeeInput: '',
      leadName: '',
      startDate: new Date().toISOString().slice(0, 10),
      targetDate: '',
      imageUrl: '',
      isPublished: true,
    });
    setProjectModalOpen(true);
  };

  const openEditProject = (p: AssociationProject) => {
    setEditingProject(p);
    setProjectForm({
      title: p.title,
      description: p.description,
      category: p.category,
      status: p.status,
      committeeInput: (p.committeeMembers || []).join(', '),
      leadName: p.leadName || '',
      startDate: p.startDate || '',
      targetDate: p.targetDate || '',
      imageUrl: p.imageUrl || '',
      isPublished: p.isPublished,
    });
    setProjectModalOpen(true);
  };

  const saveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProject(true);
    setError(null);
    const committeeMembers = projectForm.committeeInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      title: projectForm.title,
      description: projectForm.description,
      category: projectForm.category,
      status: projectForm.status,
      committeeMembers,
      leadName: projectForm.leadName,
      startDate: projectForm.startDate,
      targetDate: projectForm.targetDate,
      imageUrl: projectForm.imageUrl,
      isPublished: projectForm.isPublished,
    };

    try {
      if (editingProject) {
        await apiRequest(`/admin/projects/${editingProject.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/admin/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setProjectModalOpen(false);
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to save project.');
    } finally {
      setSavingProject(false);
    }
  };

  const deleteProject = async (id: string) => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await apiRequest(`/admin/projects/${id}`, { method: 'DELETE' });
      await loadAll();
    } catch (err) {
      setError((err as Error).message || 'Failed to delete project.');
    }
  };

  const filteredProjects =
    projectFilter === 'all'
      ? projects
      : projects.filter((p) => p.status === projectFilter);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-[#0B2241]">
            Events & Association Projects
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage scheduled SUPSA events as well as current, completed, and future projects with their committee teams.
          </p>
        </div>

        {tab === 'events' ? (
          <button
            onClick={openCreateEvent}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> New Event
          </button>
        ) : (
          <button
            onClick={openCreateProject}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0284C7] text-white text-xs sm:text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> New Project
          </button>
        )}
      </div>

      {/* Main Section Tabs */}
      <div className="flex gap-1.5 p-1 bg-white border border-[#E2E8F0] rounded-xl w-fit">
        <button
          onClick={() => setTab('events')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
            tab === 'events'
              ? 'bg-[#0B2241] text-white'
              : 'text-slate-600 hover:bg-[#F1F5F9]'
          }`}
        >
          <CalendarDays className="w-4 h-4" /> Events ({events.length})
        </button>
        <button
          onClick={() => setTab('projects')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
            tab === 'projects'
              ? 'bg-[#0B2241] text-white'
              : 'text-slate-600 hover:bg-[#F1F5F9]'
          }`}
        >
          <FolderKanban className="w-4 h-4" /> Projects ({projects.length})
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C81E2B]">
          {error}
        </div>
      )}

      {/* EVENTS TABLE */}
      {tab === 'events' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-400">Loading events...</div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">No events scheduled yet.</div>
          ) : (
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left">Title</th>
                  <th className="px-4 py-3 text-left">Date & Time</th>
                  <th className="px-4 py-3 text-left">Venue</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-medium text-[#0B2241]">{ev.title}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {ev.date} · {ev.time}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{ev.venue}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                          ev.status === 'published'
                            ? 'bg-emerald-50 text-[#16A34A]'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      <button
                        onClick={() => openEditEvent(ev)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteEvent(ev.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#C81E2B]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* PROJECTS TABLE */}
      {tab === 'projects' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'all', label: 'All Projects' },
                { key: 'current', label: 'Current / Ongoing' },
                { key: 'completed', label: 'Completed' },
                { key: 'future', label: 'Future / Planned' },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                onClick={() => setProjectFilter(f.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  projectFilter === f.key
                    ? 'bg-[#00AEEF] text-white'
                    : 'bg-white border border-[#E2E8F0] text-slate-600 hover:bg-[#F1F5F9]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-x-auto">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-400">Loading projects...</div>
            ) : filteredProjects.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No projects created yet. Click &ldquo;New Project&rdquo; to post current, completed, or future projects.
              </div>
            ) : (
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#F1F5F9] text-slate-600 text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 text-left">Project</th>
                    <th className="px-4 py-3 text-left">Phase</th>
                    <th className="px-4 py-3 text-left">Lead & Committee Team</th>
                    <th className="px-4 py-3 text-left">Visibility</th>
                    <th className="px-4 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredProjects.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B2241]">{p.title}</p>
                        <p className="text-xs text-slate-500">{p.category}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                            p.status === 'current'
                              ? 'bg-[#F0F9FF] text-[#0284C7]'
                              : p.status === 'completed'
                              ? 'bg-emerald-50 text-[#16A34A]'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        {p.leadName && (
                          <p className="text-xs font-semibold text-[#0B2241]">Lead: {p.leadName}</p>
                        )}
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Users className="w-3.5 h-3.5 text-[#00AEEF] shrink-0" />
                          <span className="truncate">
                            {p.committeeMembers.length > 0
                              ? p.committeeMembers.join(', ')
                              : 'No members listed'}
                          </span>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            p.isPublished
                              ? 'bg-emerald-50 text-[#16A34A]'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {p.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="px-4 py-3 flex items-center gap-2">
                        <button
                          onClick={() => openEditProject(p)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#00AEEF]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteProject(p.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#C81E2B]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* EVENT MODAL */}
      {eventModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setEventModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                {editingEvent ? 'Edit Event' : 'Create Event'}
              </h2>
              <button onClick={() => setEventModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveEvent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Event Title *
                </label>
                <input
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Date *</label>
                  <input
                    required
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Time *</label>
                  <input
                    required
                    type="time"
                    value={eventForm.time}
                    onChange={(e) => setEventForm((f) => ({ ...f, time: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Venue *</label>
                <input
                  required
                  value={eventForm.venue}
                  onChange={(e) => setEventForm((f) => ({ ...f, venue: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) => setEventForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <MediaUploadInput
                label="Banner Image (Optional)"
                value={eventForm.imageUrl}
                onChange={(url) => setEventForm((f) => ({ ...f, imageUrl: url }))}
                folder="/supsa/events"
              />
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                <select
                  value={eventForm.status}
                  onChange={(e) =>
                    setEventForm((f) => ({
                      ...f,
                      status: e.target.value as 'draft' | 'published',
                    }))
                  }
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] text-white"
                >
                  {savingEvent ? 'Saving...' : 'Save Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROJECT MODAL */}
      {projectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setProjectModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-lg text-[#0B2241]">
                {editingProject ? 'Edit Project' : 'Post New SUPSA Project'}
              </h2>
              <button onClick={() => setProjectModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveProject} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Project Title *
                </label>
                <input
                  required
                  value={projectForm.title}
                  onChange={(e) => setProjectForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Mukono Community Pharmacy Outreach Drive"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Project Phase *
                  </label>
                  <select
                    value={projectForm.status}
                    onChange={(e) =>
                      setProjectForm((f) => ({
                        ...f,
                        status: e.target.value as ProjectStatus,
                      }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="current">Current Project (In Progress)</option>
                    <option value="completed">Completed Project</option>
                    <option value="future">Future / Planned Project</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Category
                  </label>
                  <input
                    value={projectForm.category}
                    onChange={(e) => setProjectForm((f) => ({ ...f, category: e.target.value }))}
                    placeholder="e.g. Public Health, Research, Welfare"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Project Lead / Chairperson (Optional)
                </label>
                <input
                  value={projectForm.leadName}
                  onChange={(e) => setProjectForm((f) => ({ ...f, leadName: e.target.value }))}
                  placeholder="e.g. Hiire Yusuf (Projects Secretary)"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Committee Members Spearheading / Working on Project (comma-separated)
                </label>
                <textarea
                  rows={2}
                  value={projectForm.committeeInput}
                  onChange={(e) =>
                    setProjectForm((f) => ({ ...f, committeeInput: e.target.value }))
                  }
                  placeholder="e.g. Hiire Yusuf, Kasala Joseph, Nakawooya Anitah Desire, Maaka Ashirafu"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Start Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={projectForm.startDate}
                    onChange={(e) =>
                      setProjectForm((f) => ({ ...f, startDate: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Target / Completion Date
                  </label>
                  <input
                    type="date"
                    value={projectForm.targetDate}
                    onChange={(e) =>
                      setProjectForm((f) => ({ ...f, targetDate: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Project Scope & Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={projectForm.description}
                  onChange={(e) =>
                    setProjectForm((f) => ({ ...f, description: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <MediaUploadInput
                label="Project Image (Optional)"
                value={projectForm.imageUrl}
                onChange={(url) => setProjectForm((f) => ({ ...f, imageUrl: url }))}
                folder="/supsa/projects"
              />

              <label className="flex items-center gap-2 text-xs font-semibold text-[#0B2241] cursor-pointer">
                <input
                  type="checkbox"
                  checked={projectForm.isPublished}
                  onChange={(e) =>
                    setProjectForm((f) => ({ ...f, isPublished: e.target.checked }))
                  }
                />
                Publish on Public Events & Projects Page
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProjectModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProject}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#00AEEF] text-white"
                >
                  {savingProject ? 'Saving...' : 'Save Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

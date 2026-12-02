import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Loader2,
  FolderKanban,
  CheckCircle2,
  Compass,
  Users,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { AssociationEvent, AssociationProject, ProjectStatus } from '../../lib/types';

type ActiveTab = 'all' | 'events' | 'current' | 'completed' | 'future';

const STATUS_META: Record<
  ProjectStatus,
  { label: string; badgeClass: string; icon: React.ElementType }
> = {
  current: {
    label: 'Current Project',
    badgeClass: 'bg-[#F0F9FF] text-[#0284C7] border border-[#00AEEF]/30',
    icon: Sparkles,
  },
  completed: {
    label: 'Completed Project',
    badgeClass: 'bg-emerald-50 text-[#16A34A] border border-emerald-200',
    icon: CheckCircle2,
  },
  future: {
    label: 'Future Project',
    badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200',
    icon: Compass,
  },
};

function ProjectCard({ project }: { project: AssociationProject }) {
  const meta = STATUS_META[project.status];
  const StatusIcon = meta.icon;

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm hover:shadow-md transition flex flex-col supsa-card-lift">
      {project.imageUrl && (
        <img
          src={project.imageUrl}
          alt={project.title}
          className="h-48 w-full object-cover"
        />
      )}
      <div className="p-5 flex-1 flex flex-col space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5" />
            {meta.label}
          </span>
          {project.category && (
            <span className="text-[11px] font-medium text-slate-500 bg-[#F1F5F9] px-2.5 py-0.5 rounded-md">
              {project.category}
            </span>
          )}
        </div>

        <h3 className="font-display font-bold text-lg text-[#0B2241]">{project.title}</h3>
        <p className="text-sm text-slate-600 flex-1 leading-relaxed">{project.description}</p>

        {project.leadName && (
          <p className="text-xs text-[#0B2241]">
            <span className="font-semibold">Project Lead:</span> {project.leadName}
          </p>
        )}

        {project.committeeMembers && project.committeeMembers.length > 0 && (
          <div className="pt-2 border-t border-[#F1F5F9] space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#00AEEF]" />
              Committee Members Spearheading
            </p>
            <div className="flex flex-wrap gap-1.5">
              {project.committeeMembers.map((member, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center rounded-md bg-[#F0F9FF] border border-[#E0F2FE] px-2 py-0.5 text-xs font-medium text-[#0B2241]"
                >
                  {member}
                </span>
              ))}
            </div>
          </div>
        )}

        {(project.startDate || project.targetDate) && (
          <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap gap-4 text-[11px] font-mono text-slate-500">
            {project.startDate && <span>Start: {project.startDate}</span>}
            {project.targetDate && (
              <span>
                {project.status === 'completed' ? 'Completed:' : 'Target:'} {project.targetDate}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<AssociationEvent[]>([]);
  const [projects, setProjects] = useState<AssociationProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('all');

  useEffect(() => {
    Promise.all([
      apiRequest<AssociationEvent[]>('/public/events').catch(() => []),
      apiRequest<AssociationProject[]>('/public/projects').catch(() => []),
    ])
      .then(([evList, projList]) => {
        setEvents(Array.isArray(evList) ? evList : []);
        setProjects(Array.isArray(projList) ? projList : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const currentProjects = projects.filter((p) => p.status === 'current');
  const completedProjects = projects.filter((p) => p.status === 'completed');
  const futureProjects = projects.filter((p) => p.status === 'future');

  const tabs: { key: ActiveTab; label: string; count: number }[] = [
    { key: 'all', label: 'All Events & Projects', count: events.length + projects.length },
    { key: 'events', label: 'Events', count: events.length },
    { key: 'current', label: 'Current Projects', count: currentProjects.length },
    { key: 'completed', label: 'Completed Projects', count: completedProjects.length },
    { key: 'future', label: 'Future Projects', count: futureProjects.length },
  ];

  const showEvents = activeTab === 'all' || activeTab === 'events';
  const visibleProjects =
    activeTab === 'all'
      ? projects
      : activeTab === 'current'
      ? currentProjects
      : activeTab === 'completed'
      ? completedProjects
      : activeTab === 'future'
      ? futureProjects
      : [];

  return (
    <div className="pb-16 min-h-screen bg-[#F8FAFC]">
      <section className="bg-[#0B2241] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-widest text-[#00AEEF]">
            Association Calendar & Initiatives
          </span>
          <h1 className="font-display font-bold text-3xl sm:text-4xl mt-2">
            Events & Projects
          </h1>
          <p className="text-sm text-[#E0F2FE]/85 mt-2 max-w-2xl">
            Official SUPSA academic seminars, medical outreaches, ongoing committee projects, completed milestones, and upcoming initiatives.
          </p>
        </div>
      </section>

      {/* Filter Tabs */}
      <section className="sticky top-16 lg:top-20 z-20 bg-white border-b border-[#E2E8F0] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex gap-2 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                activeTab === t.key
                  ? 'bg-[#00AEEF] text-white shadow-sm'
                  : 'text-[#0B2241]/75 hover:bg-[#F1F5F9]'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`text-[11px] font-mono px-1.5 py-0.2 rounded-full ${
                  activeTab === t.key ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-slate-600'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-[#00AEEF]" />
          </div>
        ) : (
          <>
            {/* Events Section */}
            {showEvents && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-2xl text-[#0B2241] flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#00AEEF]" /> Association Events
                  </h2>
                </div>

                {events.length === 0 ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2">
                    <Calendar className="w-8 h-8 text-[#00AEEF] mx-auto" />
                    <h3 className="font-display font-semibold text-base text-[#0B2241]">
                      No Events Scheduled Yet
                    </h3>
                    <p className="text-sm text-slate-500">
                      Upcoming SUPSA events published by Executive Management will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {events.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm flex flex-col"
                      >
                        {ev.imageUrl && (
                          <img
                            src={ev.imageUrl}
                            alt={ev.title}
                            className="h-48 w-full object-cover"
                          />
                        )}
                        <div className="p-5 flex-1 flex flex-col space-y-3">
                          <h3 className="font-display font-bold text-lg text-[#0B2241]">
                            {ev.title}
                          </h3>
                          <p className="text-sm text-slate-600 flex-1">{ev.description}</p>
                          <div className="pt-3 border-t border-[#F1F5F9] space-y-1.5 text-xs text-slate-600">
                            <p className="flex items-center gap-2 font-mono">
                              <Calendar className="w-3.5 h-3.5 text-[#00AEEF]" />
                              {ev.date}
                            </p>
                            <p className="flex items-center gap-2 font-mono">
                              <Clock className="w-3.5 h-3.5 text-[#00AEEF]" />
                              {ev.time}
                            </p>
                            <p className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#C81E2B]" />
                              {ev.venue}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Projects Section */}
            {activeTab !== 'events' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="font-display font-bold text-2xl text-[#0B2241] flex items-center gap-2">
                    <FolderKanban className="w-5 h-5 text-[#00AEEF]" />
                    {activeTab === 'current'
                      ? 'Current / Ongoing Projects'
                      : activeTab === 'completed'
                      ? 'Completed Projects'
                      : activeTab === 'future'
                      ? 'Future & Planned Projects'
                      : 'SUPSA Projects'}
                  </h2>
                </div>

                {visibleProjects.length === 0 ? (
                  <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2">
                    <FolderKanban className="w-8 h-8 text-[#00AEEF] mx-auto" />
                    <h3 className="font-display font-semibold text-base text-[#0B2241]">
                      No Projects Published in This Category Yet
                    </h3>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                      SUPSA Executive Management can publish current, completed, and future projects along with the committee members spearheading them.
                    </p>
                  </div>
                ) : activeTab === 'all' ? (
                  <div className="space-y-10">
                    {currentProjects.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="font-display font-bold text-lg text-[#0B2241] flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-[#00AEEF]" /> Current Projects (In Progress)
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {currentProjects.map((p) => (
                            <ProjectCard key={p.id} project={p} />
                          ))}
                        </div>
                      </div>
                    )}

                    {completedProjects.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="font-display font-bold text-lg text-[#0B2241] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Completed Projects
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {completedProjects.map((p) => (
                            <ProjectCard key={p.id} project={p} />
                          ))}
                        </div>
                      </div>
                    )}

                    {futureProjects.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="font-display font-bold text-lg text-[#0B2241] flex items-center gap-2">
                          <Compass className="w-4 h-4 text-amber-600" /> Future Projects
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {futureProjects.map((p) => (
                            <ProjectCard key={p.id} project={p} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {visibleProjects.map((p) => (
                      <ProjectCard key={p.id} project={p} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
export default EventsPage;

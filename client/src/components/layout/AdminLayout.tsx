import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Newspaper,
  PenSquare,
  CalendarDays,
  Megaphone,
  Users,
  Crown,
  Vote,
  BookOpen,
  Clock,
  FileText,
  DollarSign,
  Settings,
  Bot,
  Activity,
  Shield,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Globe,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { AvatarInitials } from '../common/AvatarInitials';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  superAdminOnly?: boolean;
  permission?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navSections: NavSection[] = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: '/admin', icon: LayoutDashboard }],
  },
  {
    title: 'Membership & Governance',
    items: [
      { label: 'Members & Imports', to: '/admin/members', icon: Users, permission: 'manage_members' },
      { label: 'Executive Leadership', to: '/admin/leadership', icon: Crown, permission: 'manage_leadership' },
      { label: 'Elections & Ballots', to: '/admin/elections', icon: Vote, permission: 'manage_elections' },
    ],
  },
  {
    title: 'Content & Communications',
    items: [
      { label: 'Announcements & Ticker', to: '/admin/announcements', icon: Megaphone, permission: 'manage_announcements' },
      { label: 'News Articles', to: '/admin/news', icon: Newspaper, permission: 'manage_news' },
      { label: 'Blog Articles', to: '/admin/blog', icon: PenSquare, permission: 'manage_blog' },
      { label: 'Events & Projects', to: '/admin/events', icon: CalendarDays, permission: 'manage_events' },
    ],
  },
  {
    title: 'Academic & Documents',
    items: [
      { label: 'Timetables', to: '/admin/timetables', icon: Clock, permission: 'manage_timetables' },
      { label: 'Academic Library', to: '/admin/library', icon: BookOpen, permission: 'manage_library' },
      { label: 'Official Documents', to: '/admin/documents', icon: FileText, permission: 'manage_documents' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Finance Ledger (UGX)', to: '/admin/finance', icon: DollarSign, permission: 'manage_finance' },
    ],
  },
  {
    title: 'Platform & AI',
    items: [
      { label: 'Website Media & Settings', to: '/admin/settings', icon: Settings, permission: 'manage_settings' },
      { label: 'Pharmify Knowledge Base', to: '/admin/pharmify', icon: Bot, permission: 'manage_pharmify' },
      { label: 'Activity Audit Logs', to: '/admin/audit-logs', icon: Activity, permission: 'view_audit_logs' },
      { label: 'Admin Roles & RBAC', to: '/admin/accounts', icon: Shield, superAdminOnly: true },
    ],
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const canSeeItem = (item: NavItem) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    if (item.superAdminOnly) return false;
    if (!item.permission) return true;
    return user.permissions.includes(item.permission);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#081933] text-white">
      <div className="flex items-center justify-between px-5 py-4 border-b border-[#132F57]">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/assets/brand/supsa-logo.jpg"
            alt="SUPSA Official Logo"
            className="h-9 w-9 rounded-md object-contain bg-white p-0.5 shrink-0"
          />
          <div>
            <span className="font-display font-bold text-base leading-tight block text-white">
              SUPSA Exec
            </span>
            <span className="text-[11px] text-[#E0F2FE]/70">Management Console</span>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-slate-400 hover:text-white"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {user && (
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#132F57]">
          <AvatarInitials
            name={user.fullName}
            photoUrl={user.photoUrl}
            className="w-9 h-9 rounded-full"
            textClassName="text-xs font-bold"
          />
          <div className="min-w-0">
            <p className="font-display font-semibold text-sm text-white truncate">
              {user.fullName}
            </p>
            <span
              className={`inline-block text-[10px] font-mono uppercase px-2 py-0.5 rounded-full mt-0.5 ${
                user.role === 'super_admin'
                  ? 'bg-[#C81E2B]/25 text-red-200 border border-[#C81E2B]/50'
                  : 'bg-[#00AEEF]/20 text-[#00AEEF] border border-[#00AEEF]/40'
              }`}
            >
              {user.role.replace('_', ' ')}
            </span>
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-5">
        {navSections.map((section) => {
          const visibleItems = section.items.filter(canSeeItem);
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title}>
              <p className="uppercase tracking-widest text-[10px] text-slate-400 font-display font-semibold px-3 mb-1.5">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/admin'}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs sm:text-sm transition ${
                            isActive
                              ? 'text-white bg-[#00AEEF] font-semibold shadow-sm'
                              : 'text-slate-300 hover:text-white hover:bg-[#132F57]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-white' : 'text-slate-400'
                              }`}
                            />
                            <span className="flex-1 truncate">{item.label}</span>
                            {isActive && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="px-3 py-3 border-t border-[#132F57] space-y-1">
        <Link
          to="/portal"
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-xs text-[#E0F2FE]/85 hover:bg-[#132F57] transition"
        >
          <UserCheck className="w-4 h-4 text-[#00AEEF]" />
          <span>Members Portal</span>
        </Link>
        <Link
          to="/"
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-xs text-[#E0F2FE]/85 hover:bg-[#132F57] transition"
        >
          <Globe className="w-4 h-4 text-slate-400" />
          <span>Public Website</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-xs font-semibold text-red-300 hover:text-white hover:bg-[#C81E2B]/80 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-[#0B2241] overflow-hidden">
      <aside className="hidden lg:flex flex-col w-64 shrink-0">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-64 z-50 lg:hidden transform transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-[#081933] text-white border-b border-[#132F57]">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/brand/supsa-logo.jpg"
              alt="SUPSA"
              className="h-7 w-7 rounded object-contain bg-white p-0.5"
            />
            <span className="font-display font-bold text-sm">SUPSA Executive Console</span>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            className="p-1.5 rounded-md text-slate-300 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

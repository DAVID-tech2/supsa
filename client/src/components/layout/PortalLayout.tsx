import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  BookOpen,
  Vote,
  FileText,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  Shield,
  Globe,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../lib/api';
import { AvatarInitials } from '../common/AvatarInitials';
import { PharmifyWidget } from '../pharmify/PharmifyWidget';
import { MobileBottomNav } from './MobileBottomNav';
import type { NotificationItem } from '../../lib/types';

export default function PortalLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    apiRequest<NotificationItem[]>('/portal/notifications')
      .then((list) => {
        setUnreadCount(list.filter((n) => !n.isRead).length);
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { label: 'Dashboard', to: '/portal', icon: LayoutDashboard, badge: undefined },
    { label: 'Timetables', to: '/portal/timetables', icon: Calendar, badge: undefined },
    { label: 'Academic Library', to: '/portal/library', icon: BookOpen, badge: undefined },
    { label: 'Elections & Voting', to: '/portal/elections', icon: Vote, badge: undefined },
    { label: 'Official Documents', to: '/portal/documents', icon: FileText, badge: undefined },
    {
      label: 'Notifications',
      to: '/portal/notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { label: 'My Profile', to: '/portal/profile', icon: User, badge: undefined },
  ];

  const isExecutive = user?.role === 'admin' || user?.role === 'super_admin';

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B2241] text-white">
      <div className="px-5 py-4 border-b border-[#132F57] flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/assets/brand/supsa-logo.jpg"
            alt="SUPSA Official Logo"
            className="h-9 w-9 rounded-md object-contain bg-white p-0.5"
          />
          <div>
            <span className="font-display font-bold text-base block leading-tight">
              SUPSA Portal
            </span>
            <span className="text-[11px] text-[#E0F2FE]/70">Members Area</span>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="md:hidden text-slate-300 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {user && (
        <div className="px-5 py-4 border-b border-[#132F57] flex items-center gap-3">
          <AvatarInitials
            name={user.fullName}
            photoUrl={user.photoUrl}
            className="w-10 h-10 rounded-full"
            textClassName="text-xs font-bold"
          />
          <div className="min-w-0">
            <p className="text-sm font-display font-semibold text-white truncate">
              {user.fullName}
            </p>
            <p className="text-[11px] font-mono text-[#E0F2FE]/75 truncate">
              {user.identifier}
            </p>
            <span className="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#00AEEF]/20 text-[#00AEEF] border border-[#00AEEF]/40">
              {user.role.replace('_', ' ')}
            </span>
          </div>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/portal'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                  isActive
                    ? 'bg-[#00AEEF] text-white font-semibold shadow-sm'
                    : 'text-[#E0F2FE]/80 hover:bg-[#132F57] hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.badge !== undefined && (
                <span className="bg-[#C81E2B] text-white text-[11px] font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 font-mono">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-[#132F57] space-y-1.5">
        {isExecutive && (
          <Link
            to="/admin"
            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-xs font-semibold bg-[#132F57] text-[#00AEEF] hover:bg-[#00AEEF] hover:text-white transition"
          >
            <Shield className="w-4 h-4" />
            <span>Executive Panel</span>
          </Link>
        )}
        <Link
          to="/"
          className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-xs text-[#E0F2FE]/80 hover:bg-[#132F57] hover:text-white transition"
        >
          <Globe className="w-4 h-4" />
          <span>Public Website</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm text-red-300 hover:text-white hover:bg-[#C81E2B]/80 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-[#0B2241] overflow-hidden">
      <aside className="hidden md:flex flex-col w-64 shrink-0 h-screen">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 md:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent />
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="md:hidden flex items-center justify-between bg-[#0B2241] text-white px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/brand/supsa-logo.jpg"
              alt="SUPSA"
              className="h-8 w-8 rounded object-contain bg-white p-0.5"
            />
            <span className="font-display font-bold text-sm">SUPSA Portal</span>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="text-white hover:text-[#00AEEF]"
          >
            <Menu className="w-6 h-6" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 pb-24 sm:p-6 md:pb-8 lg:p-8">
          <Outlet />
        </main>
      </div>

      <PharmifyWidget />
      <MobileBottomNav />
    </div>
  );
}

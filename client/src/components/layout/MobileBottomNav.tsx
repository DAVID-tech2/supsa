import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, BookOpen, Newspaper, Vote, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export const MobileBottomNav: React.FC = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();

  const items = [
    {
      label: 'Home',
      to: '/',
      icon: Home,
      isActive: pathname === '/',
    },
    {
      label: 'Library',
      to: user ? '/portal/library' : '/resources',
      icon: BookOpen,
      isActive:
        pathname.startsWith('/portal/library') || pathname.startsWith('/resources'),
    },
    {
      label: 'News',
      to: '/news',
      icon: Newspaper,
      isActive: pathname.startsWith('/news'),
    },
    {
      label: 'Elections',
      to: '/portal/elections',
      icon: Vote,
      isActive: pathname.startsWith('/portal/elections'),
    },
    {
      label: 'Account',
      to: user ? '/portal/profile' : '/login',
      icon: User,
      isActive:
        pathname.startsWith('/portal/profile') ||
        pathname.startsWith('/login') ||
        pathname === '/portal',
    },
  ];

  return (
    <nav
      aria-label="Mobile app navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] shadow-[0_-6px_24px_rgba(11,34,65,0.08)]"
    >
      <div className="grid grid-cols-5 h-16 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition ${
                item.isActive
                  ? 'text-[#00AEEF] font-semibold'
                  : 'text-slate-500 hover:text-[#0B2241]'
              }`}
            >
              {item.isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-b-full bg-[#00AEEF]" />
              )}
              <Icon className="w-5 h-5" />
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

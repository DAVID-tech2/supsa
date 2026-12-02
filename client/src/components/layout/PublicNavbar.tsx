import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useSite } from '../../contexts/SiteContext';
import { useAuth } from '../../contexts/AuthContext';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About SUPSA', to: '/about' },
  { label: 'Leadership', to: '/leadership' },
  { label: 'News & Updates', to: '/news' },
  { label: 'Blog', to: '/blog' },
  { label: 'Events & Projects', to: '/events' },
  { label: 'Academic & Professional', to: '/academic' },
  { label: 'Resources', to: '/resources' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact Us', to: '/contact' },
];

export const PublicNavbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { siteData } = useSite();
  const { user } = useAuth();
  const logoUrl = siteData?.homepage?.logoUrl || '/assets/brand/supsa-logo.jpg';

  const portalTarget =
    user && (user.role === 'admin' || user.role === 'super_admin')
      ? '/admin'
      : '/portal';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0] shadow-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 lg:h-20 flex items-center justify-between gap-2 xl:gap-4">
        {/* Left: Official SUPSA Logo + SUPSA wordmark (visible on mobile & desktop); full subtitle on ultra-wide */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="SUPSA Home">
          <img
            src={logoUrl}
            alt="Seeta University Pharmacy Students Association Official Logo"
            className="h-10 w-10 lg:h-11 lg:w-11 rounded-full object-cover bg-[#081933] border border-[#0B2241]/20 shrink-0"
          />
          <div className="leading-tight">
            <span className="font-display font-bold text-base lg:text-lg text-[#0B2241] block tracking-tight">
              SUPSA
            </span>
            <span className="hidden 2xl:block text-[10px] font-medium text-slate-500">
              Seeta University Pharmacy Students Association
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden xl:flex flex-1 min-w-0 items-center justify-center gap-0.5 2xl:gap-1"
          aria-label="Primary Navigation"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-2 2xl:px-2.5 py-1.5 rounded-lg text-[12px] 2xl:text-[13px] font-semibold whitespace-nowrap transition ${
                  isActive
                    ? 'bg-[#E0F2FE] text-[#0B2241]'
                    : 'text-[#0B2241]/80 hover:text-[#00AEEF] hover:bg-[#F0F9FF]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Login / Portal CTA */}
        <div className="hidden xl:flex items-center shrink-0">
          {user ? (
            <Link
              to={portalTarget}
              className="inline-flex items-center justify-center rounded-lg bg-[#0B2241] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132F57] whitespace-nowrap transition"
            >
              {user.role === 'admin' || user.role === 'super_admin'
                ? 'Executive Console'
                : 'Members Portal'}
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-lg bg-[#00AEEF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0284C7] whitespace-nowrap transition shadow-sm"
            >
              Member Login
            </Link>
          )}
        </div>

        {/* Mobile/Tablet Right: ONLY hamburger menu icon */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="xl:hidden inline-flex items-center justify-center p-2 rounded-lg text-[#0B2241] hover:bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#00AEEF] shrink-0"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#E2E8F0] bg-white px-4 py-4 space-y-1 max-h-[80vh] overflow-y-auto shadow-lg">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-2.5 rounded-lg text-sm font-semibold transition ${
                  isActive
                    ? 'bg-[#E0F2FE] text-[#0B2241]'
                    : 'text-[#0B2241]/85 hover:bg-[#F8FAFC]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-[#E2E8F0]">
            <Link
              to={user ? portalTarget : '/login'}
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center rounded-lg bg-[#00AEEF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0284C7]"
            >
              {user ? 'Open Portal' : 'Member Login'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};

import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useSite } from '../../contexts/SiteContext';
import { AnnouncementTicker } from './AnnouncementTicker';
import { PublicNavbar } from './PublicNavbar';
import { PublicFooter } from './PublicFooter';
import { PharmifyWidget } from '../pharmify/PharmifyWidget';
import { BackToTopButton } from '../common/BackToTopButton';
import { MobileBottomNav } from './MobileBottomNav';

interface PublicLayoutProps {
  children?: React.ReactNode;
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  const { siteData } = useSite();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0B2241] pb-16 md:pb-0">
      {/* Section 1: Moving announcement bar */}
      <AnnouncementTicker announcements={siteData?.tickerAnnouncements || []} />
      {/* Section 2: Main navigation */}
      <PublicNavbar />
      <main key={pathname} className="flex-1 supsa-page-enter">
        {children ?? <Outlet />}
      </main>
      {/* Section 11: Footer */}
      <PublicFooter />
      {/* Back to top icon button */}
      <BackToTopButton />
      {/* Bottom-Right Golden Mr Supsa AI Button */}
      <PharmifyWidget />
      {/* Toggleable Mobile App Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
};
export default PublicLayout;

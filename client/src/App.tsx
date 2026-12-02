import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import { PublicLayout } from './components/layout/PublicLayout';

// Public pages (adapt named exports for React.lazy)
const HomePage = lazy(() =>
  import('./pages/public/HomePage').then((m) => ({ default: m.HomePage }))
);
const AboutPage = lazy(() =>
  import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const LeadershipPage = lazy(() =>
  import('./pages/public/LeadershipPage').then((m) => ({ default: m.LeadershipPage }))
);
const NewsListPage = lazy(() =>
  import('./pages/public/NewsListPage').then((m) => ({ default: m.NewsListPage }))
);
const NewsDetailPage = lazy(() =>
  import('./pages/public/NewsDetailPage').then((m) => ({ default: m.NewsDetailPage }))
);
const BlogListPage = lazy(() =>
  import('./pages/public/BlogListPage').then((m) => ({ default: m.BlogListPage }))
);
const BlogDetailPage = lazy(() =>
  import('./pages/public/BlogDetailPage').then((m) => ({ default: m.BlogDetailPage }))
);
const EventsPage = lazy(() =>
  import('./pages/public/EventsPage').then((m) => ({ default: m.EventsPage }))
);
const AcademicPage = lazy(() =>
  import('./pages/public/AcademicPage').then((m) => ({ default: m.AcademicPage }))
);
const ResourcesPage = lazy(() => import('./pages/public/ResourcesPage'));
const GalleryPage = lazy(() => import('./pages/public/GalleryPage'));
const ContactPage = lazy(() => import('./pages/public/ContactPage'));

// Auth pages
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const FirstLoginPage = lazy(() => import('./pages/auth/FirstLoginPage'));

// Portal pages
const PortalLayout = lazy(() => import('./components/layout/PortalLayout'));
const PortalDashboardPage = lazy(() => import('./pages/portal/PortalDashboardPage'));
const TimetablesPage = lazy(() => import('./pages/portal/TimetablesPage'));
const LibraryPage = lazy(() => import('./pages/portal/LibraryPage'));
const NotificationsPage = lazy(() => import('./pages/portal/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/portal/ProfilePage'));
const DocumentsPage = lazy(() => import('./pages/portal/DocumentsPage'));
const ElectionsPage = lazy(() => import('./pages/portal/ElectionsPage'));

// Admin pages
const AdminLayout = lazy(() => import('./components/layout/AdminLayout'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const MembersPage = lazy(() => import('./pages/admin/MembersPage'));
const LeadershipAdminPage = lazy(() => import('./pages/admin/LeadershipAdminPage'));
const FinancePage = lazy(() => import('./pages/admin/FinancePage'));
const TimetablesAdminPage = lazy(() => import('./pages/admin/TimetablesAdminPage'));
const LibraryAdminPage = lazy(() => import('./pages/admin/LibraryAdminPage'));
const AnnouncementsPage = lazy(() => import('./pages/admin/AnnouncementsPage'));
const EventsAdminPage = lazy(() => import('./pages/admin/EventsAdminPage'));
const BlogAdminPage = lazy(() => import('./pages/admin/BlogAdminPage'));
const NewsAdminPage = lazy(() => import('./pages/admin/NewsAdminPage'));
const DocumentsAdminPage = lazy(() => import('./pages/admin/DocumentsAdminPage'));
const ElectionsAdminPage = lazy(() => import('./pages/admin/ElectionsAdminPage'));
const WebsiteSettingsPage = lazy(() => import('./pages/admin/WebsiteSettingsPage'));
const PharmifyAdminPage = lazy(() => import('./pages/admin/PharmifyAdminPage'));
const AuditLogsPage = lazy(() => import('./pages/admin/AuditLogsPage'));
const AccountsPage = lazy(() => import('./pages/admin/AccountsPage'));

function PageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-4 border-[#00AEEF] border-t-transparent animate-spin" />
        <p className="text-sm text-slate-500">Loading...</p>
      </div>
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!['admin', 'super_admin', 'lecturer'].includes(user.role)) {
    return <Navigate to="/portal" replace />;
  }
  return <>{children}</>;
}

function RedirectIfAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (user) {
    return (
      <Navigate
        to={['admin', 'super_admin'].includes(user.role) ? '/admin' : '/portal'}
        replace
      />
    );
  }
  return <>{children}</>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/leadership" element={<LeadershipPage />} />
          <Route path="/news" element={<NewsListPage />} />
          <Route path="/news/:slug" element={<NewsDetailPage />} />
          <Route path="/blog" element={<BlogListPage />} />
          <Route path="/blog/:slug" element={<BlogDetailPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/academic" element={<AcademicPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        <Route
          path="/login"
          element={
            <RedirectIfAuth>
              <LoginPage />
            </RedirectIfAuth>
          }
        />
        <Route path="/first-login" element={<FirstLoginPage />} />

        <Route
          path="/portal"
          element={
            <RequireAuth>
              <PortalLayout />
            </RequireAuth>
          }
        >
          <Route index element={<PortalDashboardPage />} />
          <Route path="timetables" element={<TimetablesPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="elections" element={<ElectionsPage />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="leadership" element={<LeadershipAdminPage />} />
          <Route path="finance" element={<FinancePage />} />
          <Route path="timetables" element={<TimetablesAdminPage />} />
          <Route path="library" element={<LibraryAdminPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="events" element={<EventsAdminPage />} />
          <Route path="blog" element={<BlogAdminPage />} />
          <Route path="news" element={<NewsAdminPage />} />
          <Route path="documents" element={<DocumentsAdminPage />} />
          <Route path="elections" element={<ElectionsAdminPage />} />
          <Route path="settings" element={<WebsiteSettingsPage />} />
          <Route path="pharmify" element={<PharmifyAdminPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
          <Route path="accounts" element={<AccountsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

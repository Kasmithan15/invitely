import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { RequireRole } from './auth.jsx';
import PortalLayout from './components/PortalLayout.jsx';
import { Toaster } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';

// Invitation pages and portals are split into separate bundles so guests only download what they need.
const Invitation = lazy(() => import('./pages/Invitation.jsx'));
const TemplatePreview = lazy(() => import('./pages/TemplatePreview.jsx'));
const TemplatesPage = lazy(() => import('./pages/Templates.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const Customers = lazy(() => import('./pages/admin/Customers.jsx'));
const Events = lazy(() => import('./pages/admin/Events.jsx'));
const EventEditor = lazy(() => import('./pages/admin/EventEditor.jsx'));
const Templates = lazy(() => import('./pages/admin/Templates.jsx'));
const Media = lazy(() => import('./pages/admin/Media.jsx'));
const MyEvents = lazy(() => import('./pages/portal/MyEvents.jsx'));
const EventInsights = lazy(() => import('./pages/EventInsights.jsx'));
const Account = lazy(() => import('./pages/Account.jsx'));
const Updates = lazy(() => import('./pages/portal/Updates.jsx'));
const CustomerEditor = lazy(() => import('./pages/portal/CustomerEditor.jsx'));
const GuestView = lazy(() => import('./pages/portal/GuestView.jsx'));
const AdminGuests = lazy(() => import('./pages/admin/Guests.jsx'));
const AdminActivity = lazy(() => import('./pages/admin/Activity.jsx'));

const adminNav = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/events', label: 'Invitations' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/guests', label: 'Guests' },
  { to: '/admin/activity', label: 'Activity' },
  { to: '/admin/templates', label: 'Designs' },
  { to: '/admin/media', label: 'Media' },
  { to: '/admin/account', label: 'Profile' },
];
const portalNav = [
  { to: '/portal', label: 'My invitations', end: true },
  { to: '/portal/updates', label: 'Updates' },
  { to: '/portal/account', label: 'Profile' },
];

export default function App() {
  return (
    <Suspense fallback={<div className="page-loading">Loading…</div>}>
      <Toaster />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/i/:slug" element={<Invitation />} />
        <Route path="/preview/:key" element={<TemplatePreview />} />
        <Route path="/templates" element={<TemplatesPage />} />

        <Route path="/admin" element={<RequireRole role="admin"><PortalLayout nav={adminNav} title="Admin" /></RequireRole>}>
          <Route index element={<AdminDashboard />} />
          <Route path="events" element={<Events />} />
          <Route path="events/new" element={<EventEditor />} />
          <Route path="events/:id/edit" element={<EventEditor />} />
          <Route path="events/:id" element={<EventInsights scope="admin" />} />
          <Route path="customers" element={<Customers />} />
          <Route path="guests" element={<AdminGuests />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="templates" element={<Templates />} />
          <Route path="media" element={<Media />} />
          <Route path="account" element={<Account />} />
        </Route>

        <Route path="/portal/events/:id/view" element={<RequireRole role="customer"><GuestView /></RequireRole>} />
        <Route path="/portal" element={<RequireRole role="customer"><PortalLayout nav={portalNav} title="My portal" /></RequireRole>}>
          <Route index element={<MyEvents />} />
          <Route path="events/:id" element={<EventInsights scope="me" />} />
          <Route path="events/:id/edit" element={<CustomerEditor />} />
          <Route path="updates" element={<Updates />} />
          <Route path="account" element={<Account />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import SiteLayout from './layouts/SiteLayout';
import { PageLoader } from './components/ui';
import Home from './pages/Home';
import { useAuth } from './context/AuthContext';

const Destinations = lazy(() => import('./pages/Destinations'));
const DestinationDetail = lazy(() => import('./pages/DestinationDetail'));
const Packages = lazy(() => import('./pages/Packages'));
const PackageDetail = lazy(() => import('./pages/PackageDetail'));
const TripPlanner = lazy(() => import('./pages/TripPlanner'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Policy = lazy(() => import('./pages/Policy'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Admin is code-split so visitors never download it.
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminAuth = lazy(() => import('./pages/admin/AuthPages'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Enquiries = lazy(() => import('./pages/admin/Enquiries'));
const EnquiryDetail = lazy(() => import('./pages/admin/EnquiryDetail'));
const PackagesAdmin = lazy(() => import('./pages/admin/PackagesAdmin'));
const PackageForm = lazy(() => import('./pages/admin/PackageForm'));
const DestinationsAdmin = lazy(() => import('./pages/admin/DestinationsAdmin'));
const DestinationForm = lazy(() => import('./pages/admin/DestinationForm'));
const Testimonials = lazy(() => import('./pages/admin/TestimonialsAdmin'));
const Banners = lazy(() => import('./pages/admin/BannersAdmin'));
const SiteSettings = lazy(() => import('./pages/admin/SettingsAdmin'));
const Payments = lazy(() => import('./pages/admin/PaymentsAdmin'));
const Subscribers = lazy(() => import('./pages/admin/SubscribersAdmin'));
const Media = lazy(() => import('./pages/admin/MediaAdmin'));
const Account = lazy(() => import('./pages/admin/AccountAdmin'));

function RequireAdmin({ children }) {
  const { admin, checking } = useAuth();
  if (checking) return <PageLoader />;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="destinations" element={<Destinations />} />
          <Route path="destinations/:slug" element={<DestinationDetail />} />
          <Route path="packages" element={<Packages preset="all" />} />
          <Route path="packages/:slug" element={<PackageDetail />} />
          <Route path="domestic-trips" element={<Packages key="domestic" preset="domestic" />} />
          <Route path="international-trips" element={<Packages key="international" preset="international" />} />
          <Route path="plan-your-trip" element={<TripPlanner />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy-policy" element={<Policy type="privacy" />} />
          <Route path="terms" element={<Policy type="terms" />} />
          <Route path="cancellation-policy" element={<Policy type="cancellation" />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="admin/login" element={<AdminAuth mode="login" />} />
        <Route path="admin/forgot-password" element={<AdminAuth mode="forgot" />} />
        <Route path="admin/reset-password" element={<AdminAuth mode="reset" />} />
        <Route path="admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<Dashboard />} />
          <Route path="enquiries" element={<Enquiries />} />
          <Route path="enquiries/:id" element={<EnquiryDetail />} />
          <Route path="packages" element={<PackagesAdmin />} />
          <Route path="packages/new" element={<PackageForm />} />
          <Route path="packages/:id" element={<PackageForm />} />
          <Route path="destinations" element={<DestinationsAdmin />} />
          <Route path="destinations/new" element={<DestinationForm />} />
          <Route path="destinations/:id" element={<DestinationForm />} />
          <Route path="testimonials" element={<Testimonials />} />
          <Route path="banners" element={<Banners />} />
          <Route path="settings" element={<SiteSettings />} />
          <Route path="payments" element={<Payments />} />
          <Route path="subscribers" element={<Subscribers />} />
          <Route path="media" element={<Media />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { SiteDataProvider, useSiteData } from './context/SiteDataContext';
import { RouteSeoUpdater } from './components/RouteSeoUpdater';
import { ScrollManager } from './components/ScrollManager';
import { MetaPixelTracker } from './components/MetaPixelTracker';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { WhatsAppFloat } from './components/WhatsAppFloat';
import { HomePage } from './pages/HomePage';

const ScratchRewardExperience = lazy(() =>
  import('./components/ScratchRewardExperience').then((m) => ({
    default: m.ScratchRewardExperience,
  }))
);

const PackagesPage = lazy(() =>
  import('./pages/PackagesPage').then((m) => ({ default: m.PackagesPage }))
);
const PackageDetailPage = lazy(() =>
  import('./pages/PackageDetailPage').then((m) => ({ default: m.PackageDetailPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage }))
);
const ReviewsPage = lazy(() =>
  import('./pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage }))
);
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const BookingPage = lazy(() =>
  import('./pages/BookingPage').then((m) => ({ default: m.BookingPage }))
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const SupportPage = lazy(() =>
  import('./pages/SupportPage').then((m) => ({ default: m.SupportPage }))
);
const AdminOffersPage = lazy(() =>
  import('./pages/AdminOffersPage').then((m) => ({ default: m.AdminOffersPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteLoadingFallback() {
  const { t } = useLanguage();
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] items-center justify-center bg-[#FAF7F2] px-6 py-28 text-sm font-medium text-[#5D554B]"
    >
      {t.common.loadingPage}
    </div>
  );
}

function DynamicPackageResolver() {
  const { packageSlug } = useParams();
  const { packages } = useSiteData();
  const matched = packages.find(
    (p) => p.slug === packageSlug || p.routePath === `/${packageSlug}`
  );
  if (matched) {
    return <PackageDetailPage pkg={matched} />;
  }
  return <NotFoundPage />;
}

function AdminLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-6 text-sm font-medium text-[#5D554B]"
    >
      Loading…
    </div>
  );
}

function AppRoutes() {
  const { packages } = useSiteData();
  const { pathname } = useLocation();
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  if (isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#141210]">
        <Suspense fallback={<AdminLoadingFallback />}>
          <Routes>
            <Route path="/admin" element={<AdminOffersPage />} />
            <Route path="/admin/offers" element={<AdminOffersPage />} />
            <Route path="/admin/*" element={<AdminOffersPage />} />
          </Routes>
        </Suspense>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#141210]">
      <Header />
      <main className="flex-1">
        <div key={pathname} className="route-page-enter">
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/index.html" element={<Navigate to="/" replace />} />

            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/pages/packages.html" element={<Navigate to="/packages" replace />} />

            {/* Live Package & Experience Routes */}
            {packages.map((pkg) => (
              <Route
                key={pkg.id}
                path={pkg.routePath}
                element={<PackageDetailPage pkg={pkg} />}
              />
            ))}

            {/* Legacy /pages/*.html aliases redirecting cleanly to canonical SEO URLs */}
            <Route path="/pages/evening-safari.html" element={<Navigate to="/evening-safari" replace />} />
            <Route path="/pages/evening-safari-quad-bike.html" element={<Navigate to="/evening-safari-quad-bike" replace />} />
            <Route path="/pages/vip-evening-safari-quad-bike.html" element={<Navigate to="/vip-evening-safari-quad-bike" replace />} />
            <Route path="/pages/evening-safari-dune-buggy.html" element={<Navigate to="/evening-safari-dune-buggy" replace />} />
            <Route path="/pages/morning-safari.html" element={<Navigate to="/morning-safari" replace />} />
            <Route path="/pages/morning-safari-camel-trekking.html" element={<Navigate to="/morning-safari-camel-trekking" replace />} />
            <Route path="/pages/morning-safari-quad-bike.html" element={<Navigate to="/morning-safari-quad-bike" replace />} />
            <Route path="/pages/overnight-safari.html" element={<Navigate to="/overnight-safari" replace />} />
            <Route path="/pages/vip-safari.html" element={<Navigate to="/vip-safari" replace />} />
            <Route path="/private-safari" element={<Navigate to="/packages?category=private" replace />} />
            <Route path="/pages/private-safari.html" element={<Navigate to="/packages?category=private" replace />} />
            <Route path="/pages/premium-safari.html" element={<Navigate to="/premium-safari" replace />} />
            <Route path="/pages/quad-biking.html" element={<Navigate to="/quad-biking" replace />} />
            <Route path="/pages/dune-buggy.html" element={<Navigate to="/dune-buggy" replace />} />
            <Route path="/2-seater-dune-buggy" element={<Navigate to="/dune-buggy" replace />} />
            <Route path="/pages/camel-riding.html" element={<Navigate to="/camel-riding" replace />} />
            <Route path="/pages/sandboarding.html" element={<Navigate to="/sandboarding" replace />} />

            <Route path="/about" element={<AboutPage />} />
            <Route path="/pages/about.html" element={<Navigate to="/about" replace />} />

            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/pages/gallery.html" element={<Navigate to="/gallery" replace />} />

            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/pages/reviews.html" element={<Navigate to="/reviews" replace />} />

            <Route path="/faq" element={<FaqPage />} />
            <Route path="/pages/faq.html" element={<Navigate to="/faq" replace />} />

            <Route path="/contact" element={<ContactPage />} />
            <Route path="/pages/contact.html" element={<Navigate to="/contact" replace />} />

            <Route path="/support" element={<SupportPage />} />

            <Route path="/booking" element={<BookingPage />} />
            <Route path="/pages/booking.html" element={<Navigate to="/booking" replace />} />

            <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
            <Route path="/pages/privacy-policy.html" element={<Navigate to="/privacy-policy" replace />} />

            <Route path="/terms" element={<LegalPage type="terms" />} />
            <Route path="/pages/terms.html" element={<Navigate to="/terms" replace />} />

            <Route path="/cancellation-policy" element={<LegalPage type="cancellation" />} />
            <Route path="/pages/cancellation-policy.html" element={<Navigate to="/cancellation-policy" replace />} />

            {/* Package Slug Resolver + Safe 404 Fallback */}
            <Route path="/:packageSlug" element={<DynamicPackageResolver />} />
            <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </div>
      </main>
      <Footer />
      <WhatsAppFloat />
      <Suspense fallback={null}>
        <ScratchRewardExperience />
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <SiteDataProvider>
        <BrowserRouter>
          <ScrollManager />
          <RouteSeoUpdater />
          <MetaPixelTracker />
          <AppRoutes />
          <CookieConsentBanner />
        </BrowserRouter>
      </SiteDataProvider>
    </LanguageProvider>
  );
}

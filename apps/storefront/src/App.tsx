import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StudioSpinner } from '@atelier/shared-ui';
import { StudioAuthProvider } from './context/StudioAuthContext';
import { hydrateAndPrefetchStorefrontCatalog } from './hooks/useStudioQueries';
import { StorefrontLayout } from './layouts/StorefrontLayout';
import { HomePage } from './pages/HomePage';

const ExhibitionPage = lazy(() =>
  import('./pages/ExhibitionPage').then((m) => ({ default: m.ExhibitionPage })),
);
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage })),
);
const ArtworkDetailPage = lazy(() =>
  import('./pages/ArtworkDetailPage').then((m) => ({ default: m.ArtworkDetailPage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const CommissionsPage = lazy(() =>
  import('./pages/CommissionsPage').then((m) => ({ default: m.CommissionsPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })),
);
const AuthCallbackPage = lazy(() =>
  import('./pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })),
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

hydrateAndPrefetchStorefrontCatalog(queryClient);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

class StorefrontErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F1E8] text-[#3A281F] flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="font-serif text-3xl">Something went quietly amiss</h1>
          <p className="text-sm text-[#704638] max-w-md">
            Please refresh the page to return to the Atelier Noire Studio exhibition.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.14em] rounded-[2px]"
          >
            Refresh Gallery
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => (
  <StorefrontErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <StudioAuthProvider>
          <ScrollToTop />
          <Suspense
            fallback={
              <div className="min-h-[60vh] flex items-center justify-center bg-[#F7F1E8]">
                <StudioSpinner label="Opening gallery" />
              </div>
            }
          >
            <Routes>
              <Route path="/exhibition" element={<ExhibitionPage />} />
              <Route element={<StorefrontLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/gallery" element={<GalleryPage />} />
                <Route path="/artwork/:slug" element={<ArtworkDetailPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/commissions" element={<CommissionsPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/auth" element={<AuthPage initialMode="signin" />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />
                <Route path="/signin" element={<AuthPage initialMode="signin" />} />
                <Route path="/signup" element={<AuthPage initialMode="signup" />} />
                <Route path="/forgot-password" element={<AuthPage initialMode="forgot" />} />
                <Route path="/reset-password" element={<AuthPage initialMode="reset" />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </Suspense>
        </StudioAuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StorefrontErrorBoundary>
);

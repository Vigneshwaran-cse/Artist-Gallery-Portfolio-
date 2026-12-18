import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StudioSpinner } from '@atelier/shared-ui';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { AdminLayout } from './layouts/AdminLayout';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ArtworkEditorPage } from './pages/ArtworkEditorPage';
import { ArtworksListPage } from './pages/ArtworksListPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { CommissionsPage } from './pages/CommissionsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EnquiriesPage } from './pages/EnquiriesPage';
import { OrderRequestsPage } from './pages/OrderRequestsPage';
import { StudioContentPage } from './pages/StudioContentPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const ProtectedAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthorizedArtist, isLoading } = useAdminAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F7F1E8] flex items-center justify-center">
        <StudioSpinner label="Verifying studio credentials" />
      </div>
    );
  }

  if (!isAuthorizedArtist) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AdminAuthProvider>
        <Routes>
          <Route path="/login" element={<AdminLoginPage />} />
          <Route
            element={
              <ProtectedAdminRoute>
                <AdminLayout />
              </ProtectedAdminRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/artworks" element={<ArtworksListPage />} />
            <Route path="/artworks/new" element={<ArtworkEditorPage />} />
            <Route path="/artworks/:id/edit" element={<ArtworkEditorPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/orders" element={<OrderRequestsPage />} />
            <Route path="/commissions" element={<CommissionsPage />} />
            <Route path="/enquiries" element={<EnquiriesPage />} />
            <Route path="/studio-content" element={<StudioContentPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AdminAuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

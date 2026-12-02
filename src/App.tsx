import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForbiddenPage } from '@/pages/auth/ForbiddenPage';
import { DashboardOverviewPage } from '@/pages/dashboard/DashboardOverviewPage';
import { UsersManagementPage } from '@/pages/users/UsersManagementPage';
import { UserDetailPage } from '@/pages/users/UserDetailPage';
import { ProviderTypesPage } from '@/pages/provider-types/ProviderTypesPage';
import { StocksPage } from '@/pages/stocks/StocksPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forbidden" element={<ForbiddenPage />} />

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/" element={<DashboardOverviewPage />} />
              <Route path="/users" element={<UsersManagementPage />} />
              <Route path="/users/:id" element={<UserDetailPage />} />
              <Route path="/provider-types" element={<ProviderTypesPage />} />
              <Route path="/stocks" element={<StocksPage />} />
              <Route path="/settings" element={<SettingsPage />} />

              {/* Redirect legacy routes whose backend admin endpoints do not exist yet (§11) */}
              <Route path="/verifications" element={<Navigate to="/users" replace />} />
              <Route path="/providers" element={<Navigate to="/users" replace />} />
              <Route path="/consumers" element={<Navigate to="/users" replace />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;

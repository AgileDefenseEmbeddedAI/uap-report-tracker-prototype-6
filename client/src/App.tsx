import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NavBar } from './components/NavBar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/Login';
import { MFAVerifyPage } from './pages/MFAVerify';
import { DashboardPage } from './pages/Dashboard';
import { ReportListPage } from './pages/ReportList';
import { ReportDetailPage } from './pages/ReportDetail';
import { NewReportPage } from './pages/NewReport';
import { AuditLogPage } from './pages/AuditLog';
import { NotFoundPage } from './pages/NotFound';
import { ForbiddenPage } from './pages/Forbidden';

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <div className="app-shell">
          <Routes>
            {/* Public routes (no navbar) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/mfa" element={<MFAVerifyPage />} />

            {/* Protected routes (with navbar) */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <>
                    <NavBar />
                    <Routes>
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<DashboardPage />} />
                      <Route path="/reports" element={<ReportListPage />} />
                      <Route path="/reports/new" element={<NewReportPage />} />
                      <Route path="/reports/:id" element={<ReportDetailPage />} />
                      <Route
                        path="/audit"
                        element={
                          <ProtectedRoute requiredRole="Administrator">
                            <AuditLogPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="/forbidden" element={<ForbiddenPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </>
                </ProtectedRoute>
              }
            />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

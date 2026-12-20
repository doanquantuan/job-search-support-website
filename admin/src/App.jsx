import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { AdminLoginPage } from "@/pages/AdminLoginPage";

const DashboardPage = lazy(() => import("@/pages/DashboardPage").then(module => ({ default: module.DashboardPage })));

const UsersManagementPage = lazy(() => import("@/pages/UsersManagementPage").then(module => ({ default: module.UsersManagementPage })));

const CompanyApprovalPage = lazy(() => import("@/pages/CompanyApprovalPage").then(module => ({ default: module.CompanyApprovalPage })));

const JobsManagementPage = lazy(() => import("@/pages/JobsManagementPage").then(module => ({ default: module.JobsManagementPage })));

const ReportsManagementPage = lazy(() => import("@/pages/ReportsManagementPage").then(module => ({ default: module.ReportsManagementPage })));

const OccupationsPage = lazy(() => import("@/pages/OccupationsPage").then(module => ({ default: module.OccupationsPage })));

const SettingsPage = lazy(() => import("@/pages/SettingsPage").then(module => ({ default: module.SettingsPage })));

const ApplicationsManagementPage = lazy(() => import("@/pages/ApplicationsManagementPage").then(module => ({ default: module.ApplicationsManagementPage })));

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p role="status" className="p-4 text-sm">Đang tải trang…</p>}>
        <Routes>
          {/* Public Route: Admin Login */}
          <Route path="/login" element={<AdminLoginPage />} />

          {/* Protected Admin Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/users" element={<UsersManagementPage />} />
              <Route path="/companies" element={<CompanyApprovalPage />} />
              <Route path="/jobs" element={<JobsManagementPage />} />
              <Route path="/applications" element={<ApplicationsManagementPage />} />
              <Route path="/occupations" element={<OccupationsPage />} />
              <Route path="/reports" element={<ReportsManagementPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Fallback redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;


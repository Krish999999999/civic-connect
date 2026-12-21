import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LoadingSpinner } from './components/UI';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Public & Auth pages
import LandingPage from './pages/public/LandingPage';
import BusinessDirectoryPage from './pages/public/BusinessDirectoryPage';
import BusinessDetailsPage from './pages/public/BusinessDetailsPage';
import SettingsPage from './pages/public/SettingsPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Citizen pages
import CitizenDashboardPage from './pages/citizen/CitizenDashboardPage';
import SubmitComplaintPage from './pages/citizen/SubmitComplaintPage';
import MyComplaintsPage from './pages/citizen/MyComplaintsPage';
import ComplaintDetailPage from './pages/citizen/ComplaintDetailPage';

// Business Owner pages
import BusinessDashboardPage from './pages/business/BusinessDashboardPage';
import ManageBusinessProfilePage from './pages/business/ManageBusinessProfilePage';
import ManageProductsPage from './pages/business/ManageProductsPage';

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';
import AdminComplaintDetailPage from './pages/admin/AdminComplaintDetailPage';
import DepartmentsPage from './pages/admin/DepartmentsPage';
import UsersManagementPage from './pages/admin/UsersManagementPage';
import AnalyticsReportsPage from './pages/admin/AnalyticsReportsPage';

function ProtectedRoute({ roles, children }) {
  const { isAuthenticated, user, loading, getHomePathForRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <LoadingSpinner label="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}

function BusinessLayoutRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? (
    <DashboardLayout>{children}</DashboardLayout>
  ) : (
    <PublicLayout>{children}</PublicLayout>
  );
}

function AppRoutes() {
  return (
    <Routes>
      {/* 1. Landing */}
      <Route path="/" element={<PublicLayout><LandingPage /></PublicLayout>} />
      {/* 2 & 3. Auth */}
      <Route path="/register" element={<PublicLayout><RegisterPage /></PublicLayout>} />
      <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />

      {/* 8 & 9. Public Business Directory */}
      <Route path="/businesses" element={<BusinessLayoutRoute><BusinessDirectoryPage /></BusinessLayoutRoute>} />
      <Route path="/businesses/:id" element={<BusinessLayoutRoute><BusinessDetailsPage /></BusinessLayoutRoute>} />

      {/* 4, 5, 6, 7. Citizen Portal */}
      <Route path="/citizen/dashboard" element={<ProtectedRoute roles={['citizen']}><CitizenDashboardPage /></ProtectedRoute>} />
      <Route path="/citizen/submit" element={<ProtectedRoute roles={['citizen', 'admin']}><SubmitComplaintPage /></ProtectedRoute>} />
      <Route path="/citizen/complaints" element={<ProtectedRoute roles={['citizen']}><MyComplaintsPage /></ProtectedRoute>} />
      <Route path="/complaints/:id" element={<ProtectedRoute roles={['citizen', 'admin']}><ComplaintDetailPage /></ProtectedRoute>} />

      {/* 10, 11, 12. Business Owner Portal */}
      <Route path="/business/dashboard" element={<ProtectedRoute roles={['business_owner']}><BusinessDashboardPage /></ProtectedRoute>} />
      <Route path="/business/profile" element={<ProtectedRoute roles={['business_owner']}><ManageBusinessProfilePage /></ProtectedRoute>} />
      <Route path="/business/products" element={<ProtectedRoute roles={['business_owner']}><ManageProductsPage /></ProtectedRoute>} />

      {/* 13, 14, 15, 16, 17, 18. Municipal Admin Portal */}
      <Route path="/admin/dashboard" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
      <Route path="/admin/complaints" element={<ProtectedRoute roles={['admin']}><AdminComplaintsPage /></ProtectedRoute>} />
      <Route path="/admin/complaints/:id" element={<ProtectedRoute roles={['admin']}><AdminComplaintDetailPage /></ProtectedRoute>} />
      <Route path="/admin/departments" element={<ProtectedRoute roles={['admin']}><DepartmentsPage /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><UsersManagementPage /></ProtectedRoute>} />
      <Route path="/admin/analytics" element={<ProtectedRoute roles={['admin']}><AnalyticsReportsPage /></ProtectedRoute>} />

      {/* 19. Profile and Settings */}
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

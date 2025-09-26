// App.js - Backend APIs walata match karala update karala
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';

// Public Pages
import HomePage from './pages/user/HomePage';
import RoomsPage from './pages/user/RoomsPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import EmailVerificationPage from './pages/auth/EmailVerificationPage';

// User Pages
import BookingPage from './pages/user/BookingPage';
import ProfilePage from './pages/user/ProfilePage';
import BookingHistoryPage from './pages/user/BookingHistoryPage';
import PaymentPage from './pages/user/PaymentPage';
import PaymentSuccessPage from './pages/user/PaymentSuccessPage';

// Admin Pages
import AdminDashboard from './components/admin/AdminDashboard';
import UserManagement from './components/admin/UserManagement';
import RoomManagement from './components/admin/RoomManagement';
import BookingManagement from './components/admin/BookingManagement';
import PaymentManagement from './components/admin/PaymentManagement';

// Role-Based Dashboards
import RoleBasedDashboard from './components/dashboards/RoleBasedDashboard';

// Components
import Header from './components/common/Header';
import Footer from './components/common/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

// Role-based Protected Route Component
const RoleProtectedRoute = ({ children, allowedRoles, requireExact = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const hasAccess = requireExact 
    ? allowedRoles.includes(user.role)
    : allowedRoles.some(role => {
        if (user.role === 'ADMIN') return true;
        if (user.role === 'MANAGER' && ['MANAGER', 'CASHIER', 'USER'].includes(role)) return true;
        if (user.role === 'CASHIER' && ['CASHIER', 'USER'].includes(role)) return true;
        return user.role === role;
      });

  if (!hasAccess) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

// Admin Layout Component
const AdminLayout = ({ children }) => (
  <div className="min-h-screen bg-gray-50">
    <div className="flex">
      <AdminSidebar />
      <div className="flex-1">
        <AdminHeader />
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  </div>
);

// Admin Sidebar Component
const AdminSidebar = () => {
  const { user } = useAuth();
  
  const menuItems = [
    {
      name: 'Dashboard',
      href: '/admin/dashboard',
      icon: '📊',
      roles: ['ADMIN', 'MANAGER', 'CASHIER']
    },
    {
      name: 'Bookings',
      href: '/admin/bookings',
      icon: '📅',
      roles: ['ADMIN', 'MANAGER']
    },
    {
      name: 'Rooms',
      href: '/admin/rooms',
      icon: '🏨',
      roles: ['ADMIN']
    },
    {
      name: 'Users',
      href: '/admin/users',
      icon: '👥',
      roles: ['ADMIN']
    },
    {
      name: 'Payments',
      href: '/admin/payments',
      icon: '💳',
      roles: ['ADMIN', 'MANAGER', 'CASHIER']
    }
  ];

  const filteredMenuItems = menuItems.filter(item => 
    item.roles.includes(user?.role)
  );

  return (
    <div className="w-64 bg-white shadow-lg min-h-screen">
      <div className="p-6">
        <h2 className="text-xl font-bold text-gray-900">
          {user?.role === 'ADMIN' ? 'Admin Panel' : 
           user?.role === 'MANAGER' ? 'Manager Panel' : 'Cashier Panel'}
        </h2>
        <p className="text-sm text-gray-600">{user?.firstName} {user?.lastName}</p>
      </div>
      <nav className="mt-6">
        {filteredMenuItems.map((item) => (
          <div key={item.name} className="px-6 py-2">
            <a
              href={item.href}
              className="flex items-center px-4 py-2 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <span className="mr-3 text-lg">{item.icon}</span>
              {item.name}
            </a>
          </div>
        ))}
      </nav>
    </div>
  );
};

// Admin Header Component
const AdminHeader = () => {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="flex justify-between items-center px-6 py-4">
        <h1 className="text-lg font-semibold text-gray-900">
          Hotel Management System
        </h1>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            Welcome, {user?.firstName}
          </span>
          <button
            onClick={logout}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
};

// Unauthorized Access Page
const UnauthorizedPage = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="text-6xl mb-4">🚫</div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
      <p className="text-gray-600 mb-6">You don't have permission to access this page.</p>
      <a 
        href="/" 
        className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
      >
        Go Home
      </a>
    </div>
  </div>
);

function App() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={
          <>
            <Header />
            <main className="flex-grow">
              <HomePage />
            </main>
            <Footer />
          </>
        } />
        
        <Route path="/rooms" element={
          <>
            <Header />
            <main className="flex-grow">
              <RoomsPage />
            </main>
            <Footer />
          </>
        } />
        
        {/* Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<EmailVerificationPage />} />
        
        {/* User Protected Routes */}
        <Route path="/profile" element={
          <ProtectedRoute>
            <Header />
            <main className="flex-grow">
              <ProfilePage />
            </main>
            <Footer />
          </ProtectedRoute>
        } />
        
        <Route path="/booking" element={
          <ProtectedRoute>
            <Header />
            <main className="flex-grow">
              <BookingPage />
            </main>
            <Footer />
          </ProtectedRoute>
        } />
        
        <Route path="/booking-history" element={
          <ProtectedRoute>
            <Header />
            <main className="flex-grow">
              <BookingHistoryPage />
            </main>
            <Footer />
          </ProtectedRoute>
        } />

        <Route path="/payment/:bookingId" element={
          <ProtectedRoute>
            <Header />
            <main className="flex-grow">
              <PaymentPage />
            </main>
            <Footer />
          </ProtectedRoute>
        } />

        <Route path="/payment-success" element={
          <ProtectedRoute>
            <Header />
            <main className="flex-grow">
              <PaymentSuccessPage />
            </main>
            <Footer />
          </ProtectedRoute>
        } />

        {/* Role-based Dashboard Routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <RoleBasedDashboard />
          </ProtectedRoute>
        } />

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={
          <RoleProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'CASHIER']}>
            <AdminLayout>
              <AdminDashboard />
            </AdminLayout>
          </RoleProtectedRoute>
        } />
        
        <Route path="/admin/bookings" element={
          <RoleProtectedRoute allowedRoles={['ADMIN', 'MANAGER']}>
            <AdminLayout>
              <BookingManagement />
            </AdminLayout>
          </RoleProtectedRoute>
        } />
        
        <Route path="/admin/rooms" element={
          <RoleProtectedRoute allowedRoles={['ADMIN']} requireExact>
            <AdminLayout>
              <RoomManagement />
            </AdminLayout>
          </RoleProtectedRoute>
        } />
        
        <Route path="/admin/users" element={
          <RoleProtectedRoute allowedRoles={['ADMIN']} requireExact>
            <AdminLayout>
              <UserManagement />
            </AdminLayout>
          </RoleProtectedRoute>
        } />
        
        <Route path="/admin/payments" element={
          <RoleProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'CASHIER']}>
            <AdminLayout>
              <PaymentManagement />
            </AdminLayout>
          </RoleProtectedRoute>
        } />

        {/* Utility Routes */}
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        
        {/* 404 Page */}
        <Route path="*" element={
          <div className="flex items-center justify-center min-h-screen">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-gray-500">404</h1>
              <p className="text-xl text-gray-600 mt-4">Page Not Found</p>
              <a 
                href="/" 
                className="mt-6 inline-block bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
              >
                Go Home
              </a>
            </div>
          </div>
        } />
      </Routes>
      
      <Toaster 
        position="top-right" 
        toastOptions={{
          duration: 4000,
          style: {
            background: '#363636',
            color: '#fff',
          },
          success: {
            duration: 3000,
            theme: {
              primary: '#4ade80',
              secondary: '#000',
            },
          },
          error: {
            duration: 5000,
            theme: {
              primary: '#ef4444',
              secondary: '#000',
            },
          },
        }}
      />
    </div>
  );
}

export default App;
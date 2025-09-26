// context/AuthContext.js - Updated with Backend Role Permission System
import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, handleAPIError, handleAPISuccess } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Backend permissions mapping (from RolePermissionService)
const PERMISSIONS = {
  // User Management
  VIEW_ALL_USERS: 'VIEW_ALL_USERS',
  CREATE_USER: 'CREATE_USER',
  UPDATE_USER: 'UPDATE_USER',
  DELETE_USER: 'DELETE_USER',
  VIEW_USER_PROFILE: 'VIEW_USER_PROFILE',
  UPDATE_USER_PROFILE: 'UPDATE_USER_PROFILE',
  CHANGE_PASSWORD: 'CHANGE_PASSWORD',
  RESET_USER_PASSWORD: 'RESET_USER_PASSWORD',

  // Room Management
  VIEW_ALL_ROOMS: 'VIEW_ALL_ROOMS',
  CREATE_ROOM: 'CREATE_ROOM',
  UPDATE_ROOM: 'UPDATE_ROOM',
  DELETE_ROOM: 'DELETE_ROOM',
  UPLOAD_ROOM_IMAGE: 'UPLOAD_ROOM_IMAGE',
  DELETE_ROOM_IMAGE: 'DELETE_ROOM_IMAGE',
  VIEW_ROOM_AVAILABILITY: 'VIEW_ROOM_AVAILABILITY',
  SEARCH_ROOMS: 'SEARCH_ROOMS',

  // Booking Management
  VIEW_ALL_BOOKINGS: 'VIEW_ALL_BOOKINGS',
  VIEW_OWN_BOOKINGS: 'VIEW_OWN_BOOKINGS',
  CREATE_BOOKING: 'CREATE_BOOKING',
  UPDATE_BOOKING: 'UPDATE_BOOKING',
  DELETE_BOOKING: 'DELETE_BOOKING',
  CONFIRM_BOOKING: 'CONFIRM_BOOKING',
  CANCEL_BOOKING: 'CANCEL_BOOKING',
  COMPLETE_BOOKING: 'COMPLETE_BOOKING',
  SEARCH_BOOKINGS: 'SEARCH_BOOKINGS',

  // Payment Management
  VIEW_ALL_PAYMENTS: 'VIEW_ALL_PAYMENTS',
  VIEW_OWN_PAYMENTS: 'VIEW_OWN_PAYMENTS',
  PROCESS_ONLINE_PAYMENTS: 'PROCESS_ONLINE_PAYMENTS',
  PROCESS_CASH_PAYMENTS: 'PROCESS_CASH_PAYMENTS',
  PROCESS_CARD_PAYMENTS: 'PROCESS_CARD_PAYMENTS',
  PROCESS_BANK_TRANSFERS: 'PROCESS_BANK_TRANSFERS',
  PROCESS_MOBILE_PAYMENTS: 'PROCESS_MOBILE_PAYMENTS',
  REFUND_PAYMENTS: 'REFUND_PAYMENTS',
  UPDATE_PAYMENT_STATUS: 'UPDATE_PAYMENT_STATUS',
  GENERATE_RECEIPTS: 'GENERATE_RECEIPTS',
  VIEW_PAYMENT_STATISTICS: 'VIEW_PAYMENT_STATISTICS',

  // System Management
  MANAGE_SYSTEM: 'MANAGE_SYSTEM',
  VIEW_SYSTEM_LOGS: 'VIEW_SYSTEM_LOGS',
  BACKUP_RESTORE: 'BACKUP_RESTORE',
  MANAGE_SETTINGS: 'MANAGE_SETTINGS',

  // Reports and Analytics
  VIEW_REPORTS: 'VIEW_REPORTS',
  GENERATE_REPORTS: 'GENERATE_REPORTS',
  VIEW_ANALYTICS: 'VIEW_ANALYTICS',
  EXPORT_DATA: 'EXPORT_DATA',

  // Staff Management
  MANAGE_STAFF: 'MANAGE_STAFF',
  ASSIGN_ROLES: 'ASSIGN_ROLES',
  VIEW_STAFF_PERFORMANCE: 'VIEW_STAFF_PERFORMANCE',

  // Customer Service
  HANDLE_CUSTOMER_QUERIES: 'HANDLE_CUSTOMER_QUERIES',
  PROCESS_COMPLAINTS: 'PROCESS_COMPLAINTS',
  SEND_NOTIFICATIONS: 'SEND_NOTIFICATIONS'
};

// Role permission mappings based on backend RolePermissionService
const ROLE_PERMISSIONS = {
  ADMIN: [
    // All permissions - Full system access
    ...Object.values(PERMISSIONS)
  ],
  
  MANAGER: [
    // User Management - Limited
    PERMISSIONS.VIEW_ALL_USERS,
    PERMISSIONS.VIEW_USER_PROFILE,
    PERMISSIONS.UPDATE_USER_PROFILE,
    PERMISSIONS.CHANGE_PASSWORD,

    // Room Management - View and Update only
    PERMISSIONS.VIEW_ALL_ROOMS,
    PERMISSIONS.UPDATE_ROOM,
    PERMISSIONS.VIEW_ROOM_AVAILABILITY,
    PERMISSIONS.SEARCH_ROOMS,

    // Booking Management - Full operational access
    PERMISSIONS.VIEW_ALL_BOOKINGS,
    PERMISSIONS.VIEW_OWN_BOOKINGS,
    PERMISSIONS.CREATE_BOOKING,
    PERMISSIONS.UPDATE_BOOKING,
    PERMISSIONS.CONFIRM_BOOKING,
    PERMISSIONS.CANCEL_BOOKING,
    PERMISSIONS.COMPLETE_BOOKING,
    PERMISSIONS.SEARCH_BOOKINGS,

    // Payment Management - Process and refund
    PERMISSIONS.VIEW_ALL_PAYMENTS,
    PERMISSIONS.VIEW_OWN_PAYMENTS,
    PERMISSIONS.PROCESS_ONLINE_PAYMENTS,
    PERMISSIONS.PROCESS_CASH_PAYMENTS,
    PERMISSIONS.PROCESS_CARD_PAYMENTS,
    PERMISSIONS.PROCESS_BANK_TRANSFERS,
    PERMISSIONS.PROCESS_MOBILE_PAYMENTS,
    PERMISSIONS.REFUND_PAYMENTS,
    PERMISSIONS.GENERATE_RECEIPTS,
    PERMISSIONS.VIEW_PAYMENT_STATISTICS,

    // Reports and Analytics
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.GENERATE_REPORTS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.EXPORT_DATA,

    // Staff Management - Limited
    PERMISSIONS.MANAGE_STAFF,
    PERMISSIONS.VIEW_STAFF_PERFORMANCE,

    // Customer Service
    PERMISSIONS.HANDLE_CUSTOMER_QUERIES,
    PERMISSIONS.PROCESS_COMPLAINTS,
    PERMISSIONS.SEND_NOTIFICATIONS
  ],

  CASHIER: [
    // User Management - Very limited
    PERMISSIONS.VIEW_USER_PROFILE,
    PERMISSIONS.UPDATE_USER_PROFILE,
    PERMISSIONS.CHANGE_PASSWORD,

    // Room Management - View only
    PERMISSIONS.VIEW_ALL_ROOMS,
    PERMISSIONS.VIEW_ROOM_AVAILABILITY,
    PERMISSIONS.SEARCH_ROOMS,

    // Booking Management - Limited
    PERMISSIONS.VIEW_ALL_BOOKINGS,
    PERMISSIONS.SEARCH_BOOKINGS,

    // Payment Management - Core cashier functions
    PERMISSIONS.VIEW_ALL_PAYMENTS,
    PERMISSIONS.PROCESS_CASH_PAYMENTS,
    PERMISSIONS.PROCESS_CARD_PAYMENTS,
    PERMISSIONS.PROCESS_MOBILE_PAYMENTS,
    PERMISSIONS.GENERATE_RECEIPTS,
    PERMISSIONS.VIEW_PAYMENT_STATISTICS,

    // Customer Service
    PERMISSIONS.HANDLE_CUSTOMER_QUERIES,
    PERMISSIONS.GENERATE_RECEIPTS
  ],

  USER: [
    // User Management - Own profile only
    PERMISSIONS.VIEW_USER_PROFILE,
    PERMISSIONS.UPDATE_USER_PROFILE,
    PERMISSIONS.CHANGE_PASSWORD,

    // Room Management - Browse and search
    PERMISSIONS.VIEW_ALL_ROOMS,
    PERMISSIONS.VIEW_ROOM_AVAILABILITY,
    PERMISSIONS.SEARCH_ROOMS,

    // Booking Management - Own bookings
    PERMISSIONS.VIEW_OWN_BOOKINGS,
    PERMISSIONS.CREATE_BOOKING,

    // Payment Management - Own payments
    PERMISSIONS.VIEW_OWN_PAYMENTS,
    PERMISSIONS.PROCESS_ONLINE_PAYMENTS,
    PERMISSIONS.PROCESS_CARD_PAYMENTS,
    PERMISSIONS.PROCESS_BANK_TRANSFERS,
    PERMISSIONS.PROCESS_MOBILE_PAYMENTS
  ]
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    initializeAuth();
    initializeGoogleAuth();
  }, []);

  const initializeAuth = () => {
    try {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      if (token && userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
      localStorage.clear();
    } finally {
      setLoading(false);
    }
  };

  const initializeGoogleAuth = () => {
    if (window.gapi) {
      window.gapi.load('auth2', () => {
        window.gapi.auth2.init({
          client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID || 'your-google-client-id'
        });
      });
    }
  };

  const login = async (email, password) => {
    try {
      setLoading(true);
      const response = await authAPI.login({ email, password });
      const { accessToken, refreshToken, tokenType, user: userData } = response.data;
      
      if (!accessToken || !userData) {
        throw new Error('Invalid response from server');
      }
      
      localStorage.setItem('token', accessToken);
      localStorage.setItem('refreshToken', refreshToken || '');
      localStorage.setItem('tokenType', tokenType || 'Bearer');
      localStorage.setItem('user', JSON.stringify(userData));
      
      setUser(userData);
      setIsAuthenticated(true);
      
      handleAPISuccess('Login successful!');
      return { success: true, user: userData };
      
    } catch (error) {
      const message = handleAPIError(error, 'Login failed. Please check your credentials.');
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      
      if (!window.gapi || !window.gapi.auth2) {
        throw new Error('Google API not loaded');
      }

      const authInstance = window.gapi.auth2.getAuthInstance();
      const googleUser = await authInstance.signIn();
      const profile = googleUser.getBasicProfile();
      
      const email = profile.getEmail();
      const name = profile.getName();
      
      const response = await authAPI.oauth2Login(email, name);
      const { accessToken, refreshToken, tokenType, user: userData } = response.data;
      
      localStorage.setItem('token', accessToken);
      localStorage.setItem('refreshToken', refreshToken || '');
      localStorage.setItem('tokenType', tokenType || 'Bearer');
      localStorage.setItem('user', JSON.stringify(userData));
      
      setUser(userData);
      setIsAuthenticated(true);
      
      handleAPISuccess('Google login successful!');
      return { success: true, user: userData };
      
    } catch (error) {
      const message = handleAPIError(error, 'Google login failed');
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      const registerData = {
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        password: userData.password,
        phone: userData.phone || '',
        address: userData.address || '',
        roles: userData.roles || ['USER']
      };
      
      await authAPI.register(registerData);
      handleAPISuccess('Registration successful! Please check your email for verification.');
      return { success: true };
      
    } catch (error) {
      let message = 'Registration failed';
      if (error.response?.status === 400) {
        message = 'Invalid registration data. Please check all fields.';
      } else if (error.response?.status === 409) {
        message = 'Email already exists. Please use a different email.';
      }
      handleAPIError(error, message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (window.gapi && window.gapi.auth2) {
        const authInstance = window.gapi.auth2.getAuthInstance();
        if (authInstance.isSignedIn.get()) {
          await authInstance.signOut();
        }
      }
      
      localStorage.clear();
      setUser(null);
      setIsAuthenticated(false);
      
      handleAPISuccess('Logged out successfully');
      return { success: true };
      
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false };
    }
  };

  const forgotPassword = async (email) => {
    try {
      setLoading(true);
      await authAPI.forgotPassword(email);
      handleAPISuccess('Password reset instructions sent to your email.');
      return { success: true };
    } catch (error) {
      const message = handleAPIError(error, 'Failed to send reset instructions');
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (token, newPassword) => {
    try {
      setLoading(true);
      await authAPI.resetPassword(token, newPassword);
      handleAPISuccess('Password reset successfully. Please login with your new password.');
      return { success: true };
    } catch (error) {
      const message = handleAPIError(error, 'Failed to reset password');
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const verifyEmail = async (token) => {
    try {
      setLoading(true);
      const response = await authAPI.verifyEmail(token);
      handleAPISuccess('Email verified successfully!');
      return { success: true, message: response.data };
    } catch (error) {
      const message = handleAPIError(error, 'Email verification failed');
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  // Permission checking functions
  const hasPermission = (permission) => {
    if (!user || !user.role) return false;
    const rolePermissions = ROLE_PERMISSIONS[user.role] || [];
    return rolePermissions.includes(permission);
  };

  const hasAnyPermission = (...permissions) => {
    if (!user || !user.role) return false;
    return permissions.some(permission => hasPermission(permission));
  };

  const hasAllPermissions = (...permissions) => {
    if (!user || !user.role) return false;
    return permissions.every(permission => hasPermission(permission));
  };

  // Role checking functions
  const hasRole = (role) => user?.role === role;
  const isAdmin = () => user?.role === 'ADMIN';
  const isManager = () => user?.role === 'MANAGER' || isAdmin();
  const isCashier = () => user?.role === 'CASHIER' || isManager();
  const isStaff = () => ['STAFF', 'CASHIER', 'MANAGER', 'ADMIN'].includes(user?.role);
  const isUser = () => user?.role === 'USER';

  // Permission-based access control
  const canManageUsers = () => hasPermission(PERMISSIONS.VIEW_ALL_USERS);
  const canManageRooms = () => hasPermission(PERMISSIONS.CREATE_ROOM);
  const canManageBookings = () => hasPermission(PERMISSIONS.VIEW_ALL_BOOKINGS);
  const canProcessPayments = () => hasAnyPermission(
    PERMISSIONS.PROCESS_CASH_PAYMENTS, 
    PERMISSIONS.PROCESS_ONLINE_PAYMENTS
  );
  const canViewReports = () => hasPermission(PERMISSIONS.VIEW_REPORTS);
  const canManageSystem = () => hasPermission(PERMISSIONS.MANAGE_SYSTEM);

  // Access control for specific resources
  const canAccessUserResource = (userId) => {
    if (hasPermission(PERMISSIONS.VIEW_ALL_USERS)) return true;
    return user?.id === userId;
  };

  const canAccessBooking = (bookingUserId) => {
    if (hasPermission(PERMISSIONS.VIEW_ALL_BOOKINGS)) return true;
    return user?.id === bookingUserId;
  };

  const canAccessPayment = (paymentUserId) => {
    if (hasPermission(PERMISSIONS.VIEW_ALL_PAYMENTS)) return true;
    return user?.id === paymentUserId;
  };

  // UI Helper functions
  const getUserDisplayName = () => {
    if (!user) return 'Guest';
    return `${user.firstName} ${user.lastName}`.trim() || user.email;
  };

  const getRoleDisplayName = () => {
    const roleNames = {
      'ADMIN': 'Administrator',
      'MANAGER': 'Manager',
      'CASHIER': 'Cashier',
      'STAFF': 'Staff Member',
      'USER': 'Customer'
    };
    return roleNames[user?.role] || 'User';
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    
    switch (user.role) {
      case 'ADMIN':
        return '/admin/dashboard';
      case 'MANAGER':
        return '/manager/dashboard';
      case 'CASHIER':
        return '/cashier/dashboard';
      case 'USER':
      default:
        return '/dashboard';
    }
  };

  const value = {
    // State
    user,
    loading,
    isAuthenticated,
    
    // Actions
    login,
    loginWithGoogle,
    register,
    logout,
    forgotPassword,
    resetPassword,
    verifyEmail,
    
    // Permissions - Export constants for components
    PERMISSIONS,
    
    // Permission checking
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    
    // Role checking
    hasRole,
    isAdmin,
    isManager,
    isCashier,
    isStaff,
    isUser,
    
    // Access control
    canManageUsers,
    canManageRooms,
    canManageBookings,
    canProcessPayments,
    canViewReports,
    canManageSystem,
    canAccessUserResource,
    canAccessBooking,
    canAccessPayment,
    
    // Utility functions
    getUserDisplayName,
    getRoleDisplayName,
    getDashboardPath
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
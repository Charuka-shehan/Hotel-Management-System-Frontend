// services/api.js - Fixed API Service matching Backend Endpoints exactly
import axios from 'axios';
import toast from 'react-hot-toast';

// Create axios instance with proper configuration
export const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // Increased timeout
  withCredentials: false, // Important for CORS
});

// Request interceptor - Token attach karanna
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Debug logging for development
    if (process.env.NODE_ENV === 'development') {
      console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`, {
        headers: config.headers,
        data: config.data,
        params: config.params
      });
    }
    
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - Enhanced error handling
api.interceptors.response.use(
  (response) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`, response.data);
    }
    return response;
  },
  (error) => {
    console.error('API Error:', {
      message: error.message,
      response: error.response,
      config: error.config
    });
    
    if (error.response?.status === 401) {
      // Unauthorized - clear auth and redirect
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      
      // Only redirect if not already on auth pages
      if (!window.location.pathname.includes('/login') && 
          !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);

// Authentication APIs - Backend endpoints eka match karanna
export const authAPI = {
  // POST /api/auth/signin
  login: (data) => api.post('/auth/signin', data),
  
  // POST /api/auth/signup  
  register: (data) => api.post('/auth/signup', data),
  
  // POST /api/auth/forgot-password?email=
  forgotPassword: (email) => api.post('/auth/forgot-password', null, { 
    params: { email } 
  }),
  
  // POST /api/auth/reset-password?token=&newPassword=
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', null, { 
    params: { token, newPassword } 
  }),
  
  // GET /api/auth/verify?token=
  verifyEmail: (token) => api.get('/auth/verify', { params: { token } }),
  
  // POST /api/auth/oauth2/callback?email=&name=
  oauth2Login: (email, name) => api.post('/auth/oauth2/callback', null, { 
    params: { email, name } 
  }),
  
  // POST /api/auth/refresh-token?refreshToken=
  refreshToken: (refreshToken) => api.post('/auth/refresh-token', null, { 
    params: { refreshToken } 
  }),
};

// Room APIs - Backend structure exact match
export const roomAPI = {
  // GET /api/rooms
  getAllRooms: () => api.get('/rooms'),

  // GET /api/rooms/available  
  getAvailableRooms: () => api.get('/rooms/available'),

  // GET /api/rooms/search?checkInDate=&checkOutDate=&type=&minPrice=&maxPrice=
  searchRooms: (params) => api.get('/rooms/search', { params }),

  // POST /api/rooms (Admin only)
  createRoom: (data) => api.post('/rooms', data),

  // PUT /api/rooms/{id} (Admin only)
  updateRoom: (id, data) => api.put(`/rooms/${id}`, data),

  // DELETE /api/rooms/{id} (Admin only)
  deleteRoom: (id) => api.delete(`/rooms/${id}`),

  // POST /api/rooms/{id}/image (Admin only)
  uploadRoomImage: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/rooms/${id}/image`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // DELETE /api/rooms/{roomId}/image/{imageId} (Admin only)
  deleteRoomImage: (roomId, imageId) => api.delete(`/rooms/${roomId}/image/${imageId}`),
};

// User APIs - Backend structure exact match
export const userAPI = {
  // GET /api/users (Admin only)
  getAllUsers: () => api.get('/users'),
  
  // GET /api/users/{id}
  getUserById: (id) => api.get(`/users/${id}`),
  
  // GET /api/users/email/{email} (Admin only)
  getUserByEmail: (email) => api.get(`/users/email/${encodeURIComponent(email)}`),
  
  // POST /api/users (Admin only)
  createUser: (data) => api.post('/users', data),
  
  // PUT /api/users/{id}
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  
  // DELETE /api/users/{id} (Admin only)
  deleteUser: (id) => api.delete(`/users/${id}`),
  
  // POST /api/users/change-password
  changePassword: (data) => api.post('/users/change-password', data),
};

// Booking APIs - Backend structure exact match
export const bookingAPI = {
  // GET /api/bookings?page=&size= (Admin/Manager only)
  getAllBookings: (page = 0, size = 10) => api.get('/bookings', { 
    params: { page, size } 
  }),
  
  // GET /api/bookings/user/{userId}
  getUserBookings: (userId) => api.get(`/bookings/user/${userId}`),
  
  // GET /api/bookings/{id}
  getBookingById: (id) => api.get(`/bookings/${id}`),
  
  // POST /api/bookings
  createBooking: (data) => {
    // Ensure proper date format and data structure
    const bookingData = {
      checkInDate: data.checkInDate,
      checkOutDate: data.checkOutDate,
      numberOfGuests: parseInt(data.numberOfGuests) || 1,
      specialRequests: data.specialRequests || '',
      userId: data.userId,
      roomId: data.roomId,
      // Calculate total price if not provided
      totalPrice: data.totalPrice || 0
    };
    return api.post('/bookings', bookingData);
  },
  
  // PUT /api/bookings/{id}
  updateBooking: (id, data) => api.put(`/bookings/${id}`, data),
  
  // PUT /api/bookings/{id}/cancel
  cancelBooking: (id) => api.put(`/bookings/${id}/cancel`),
  
  // PUT /api/bookings/{id}/confirm (Admin/Manager only)
  confirmBooking: (id) => api.put(`/bookings/${id}/confirm`),
  
  // PUT /api/bookings/{id}/complete (Admin/Manager only)
  completeBooking: (id) => api.put(`/bookings/${id}/complete`),
  
  // DELETE /api/bookings/{id} (Admin only)
  deleteBooking: (id) => api.delete(`/bookings/${id}`),
  
  // GET /api/bookings/availability?checkInDate=&checkOutDate=&guests=
  checkAvailability: (checkInDate, checkOutDate, guests) => 
    api.get('/bookings/availability', { 
      params: { checkInDate, checkOutDate, guests } 
    }),

  // GET /api/bookings/search?startDate=&endDate=&status= (Admin/Manager only)
  searchBookings: (startDate, endDate, status) => 
    api.get('/bookings/search', {
      params: { startDate, endDate, status }
    }),
};

// Payment APIs - Backend structure exact match
export const paymentAPI = {
  // GET /api/payments (Admin only)
  getAllPayments: () => api.get('/payments'),
  
  // GET /api/payments/{id}
  getPaymentById: (id) => api.get(`/payments/${id}`),
  
  // Filter payments by booking ID (client-side filter)
  getPaymentsByBooking: (bookingId) => {
    return api.get('/payments').then(response => {
      const allPayments = response.data || [];
      const bookingPayments = allPayments.filter(payment => 
        payment.booking?.id === parseInt(bookingId) || payment.bookingId === parseInt(bookingId)
      );
      return { ...response, data: bookingPayments };
    });
  },
  
  // POST /api/payments/online
  processPayment: (data) => api.post('/payments/online', data),
  
  // POST /api/payments/cash (Admin/Cashier only)
  processCashPayment: (data) => api.post('/payments/cash', data),
  
  // POST /api/payments/card
  processCardPayment: (data) => api.post('/payments/card', data),
  
  // POST /api/payments/bank-transfer
  processBankTransfer: (data) => api.post('/payments/bank-transfer', data),
  
  // POST /api/payments/mobile
  processMobilePayment: (data) => api.post('/payments/mobile', data),
  
  // POST /api/payments/online (for Stripe/Online payments)
  createPaymentIntent: (data) => api.post('/payments/online', {
    ...data,
    paymentMethod: 'STRIPE'
  }),
  
  // PUT /api/payments/{id}/status?status= (Admin only)
  updatePaymentStatus: (id, status) => api.put(`/payments/${id}/status`, null, { 
    params: { status } 
  }),
  
  // POST /api/payments/{id}/refund?reason= (Admin/Manager only)
  refundPayment: (id, reason) => api.post(`/payments/${id}/refund`, null, { 
    params: { reason } 
  }),
  
  // GET /api/payments/{id}/receipt
  generateReceipt: (id) => api.get(`/payments/${id}/receipt`),
  
  // GET /api/payments/statistics (Admin/Manager only)
  getPaymentStatistics: () => api.get('/payments/statistics'),
  
  // Utility methods
  getPaymentConfig: () => Promise.resolve({ data: {
    supportedMethods: ['CREDIT_CARD', 'DEBIT_CARD', 'CASH', 'MOBILE_PAYMENT', 'BANK_TRANSFER'],
    currency: 'USD',
    processingFee: 0.029
  }}),
  
  getAvailablePaymentMethods: () => Promise.resolve({ 
    data: ['CREDIT_CARD', 'DEBIT_CARD', 'CASH', 'MOBILE_PAYMENT', 'BANK_TRANSFER', 'STRIPE'] 
  }),
};

// Role Permission APIs - Backend structure exact match
export const rolePermissionAPI = {
  // GET /api/roles-permissions/permissions (Admin only)
  getAllPermissions: () => api.get('/roles-permissions/permissions'),
  
  // GET /api/roles-permissions/permissions/{role}
  getPermissionsByRole: (role) => api.get(`/roles-permissions/permissions/${role}`),
  
  // GET /api/roles-permissions/permissions/{role}/categorized
  getCategorizedPermissions: (role) => api.get(`/roles-permissions/permissions/${role}/categorized`),
  
  // GET /api/roles-permissions/summary/{role}
  getPermissionSummary: (role) => api.get(`/roles-permissions/summary/${role}`),
  
  // GET /api/roles-permissions/check/{role}/{permission}
  checkPermission: (role, permission) => api.get(`/roles-permissions/check/${role}/${permission}`),
  
  // GET /api/roles-permissions/roles
  getAllRoles: () => api.get('/roles-permissions/roles'),
  
  // GET /api/roles-permissions/compare/{role1}/{role2}
  compareRoles: (role1, role2) => api.get(`/roles-permissions/compare/${role1}/${role2}`),
  
  // GET /api/roles-permissions/assignable/{role}
  getAssignableRoles: (role) => api.get(`/roles-permissions/assignable/${role}`),
  
  // POST /api/roles-permissions/validate?userRole=&permission=&targetRole=
  validateUserAction: (userRole, permission, targetRole) => api.post('/roles-permissions/validate', null, {
    params: { userRole, permission, targetRole }
  }),
  
  // GET /api/roles-permissions/matrix (Admin only)
  getPermissionMatrix: () => api.get('/roles-permissions/matrix'),
  
  // GET /api/roles-permissions/categories
  getPermissionCategories: () => api.get('/roles-permissions/categories'),
  
  // GET /api/roles-permissions/my-permissions
  getCurrentUserPermissions: () => api.get('/roles-permissions/my-permissions'),
};

// Dashboard/Statistics APIs - Aggregate data from multiple endpoints
export const dashboardAPI = {
  getStats: async () => {
    try {
      const [usersRes, roomsRes, bookingsRes, paymentsRes] = await Promise.all([
        userAPI.getAllUsers().catch(() => ({ data: [] })),
        roomAPI.getAllRooms().catch(() => ({ data: [] })),
        bookingAPI.getAllBookings(0, 100).catch(() => ({ data: [] })),
        paymentAPI.getAllPayments().catch(() => ({ data: [] }))
      ]);

      const usersData = usersRes.data || [];
      const roomsData = roomsRes.data || [];
      const bookingsData = Array.isArray(bookingsRes.data) ? 
        bookingsRes.data : bookingsRes.data?.content || [];
      const paymentsData = paymentsRes.data || [];
      
      return {
        data: {
          totalUsers: usersData.length,
          totalRooms: roomsData.length,
          availableRooms: roomsData.filter(r => r.available).length,
          totalBookings: bookingsData.length,
          confirmedBookings: bookingsData.filter(b => b.status === 'CONFIRMED').length,
          pendingBookings: bookingsData.filter(b => b.status === 'PENDING').length,
          completedBookings: bookingsData.filter(b => b.status === 'COMPLETED').length,
          cancelledBookings: bookingsData.filter(b => b.status === 'CANCELLED').length,
          totalRevenue: paymentsData
            .filter(p => p.status === 'COMPLETED')
            .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0),
          occupancyRate: roomsData.length > 0 ? 
            Math.round(((roomsData.length - roomsData.filter(r => r.available).length) / roomsData.length) * 100) : 0,
          recentBookings: bookingsData.slice(0, 10),
          recentPayments: paymentsData
            .filter(p => p.status === 'COMPLETED')
            .sort((a, b) => new Date(b.paymentDate || 0) - new Date(a.paymentDate || 0))
            .slice(0, 5)
        }
      };
    } catch (error) {
      console.error('Dashboard API Error:', error);
      return {
        data: {
          totalUsers: 0, totalRooms: 0, availableRooms: 0, totalBookings: 0,
          confirmedBookings: 0, pendingBookings: 0, completedBookings: 0,
          cancelledBookings: 0, totalRevenue: 0, occupancyRate: 0,
          recentBookings: [], recentPayments: []
        }
      };
    }
  }
};

// Enhanced Error handling helper
export const handleAPIError = (error, defaultMessage = 'An error occurred') => {
  let message = defaultMessage;
  
  console.error('API Error Details:', {
    message: error?.message,
    response: error?.response,
    status: error?.response?.status,
    data: error?.response?.data,
    config: error?.config
  });
  
  if (!navigator.onLine) {
    message = 'No internet connection. Please check your network.';
  } else if (error?.code === 'NETWORK_ERROR' || error?.message?.includes('Network Error')) {
    message = 'Network connection failed. Please check if the server is running.';
  } else if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
    message = 'Request timed out. Please try again.';
  } else if (error?.response?.data) {
    const responseData = error.response.data;
    
    if (typeof responseData === 'string') {
      message = responseData;
    } else if (responseData.message) {
      message = responseData.message;
    } else if (responseData.error) {
      message = responseData.error;
    } else if (responseData.validationErrors) {
      const errors = Object.values(responseData.validationErrors);
      message = errors.join(', ');
    } else if (Array.isArray(responseData.details)) {
      message = responseData.details.join(', ');
    }
  } else if (error?.response?.status) {
    switch (error.response.status) {
      case 400:
        message = 'Bad request. Please check your input.';
        break;
      case 401:
        message = 'Please log in to access this feature.';
        break;
      case 403:
        message = 'Access forbidden. You do not have permission for this action.';
        break;
      case 404:
        message = 'Resource not found. Please refresh and try again.';
        break;
      case 409:
        message = 'Conflict. This resource already exists.';
        break;
      case 422:
        message = 'Validation failed. Please check your input.';
        break;
      case 500:
        message = 'Server error. Please contact support if this continues.';
        break;
      case 503:
        message = 'Service unavailable. Please try again later.';
        break;
      default:
        message = `Server error (${error.response.status}). Please try again.`;
    }
  }
  
  toast.error(message);
  return message;
};

// Success handling helper
export const handleAPISuccess = (message) => {
  toast.success(message);
  return message;
};

// Utility functions
export const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith('http')) return imagePath;
  return `${process.env.REACT_APP_API_BASE_URL?.replace('/api', '') || 'http://localhost:8080'}${imagePath}`;
};

export const calculateTotalPrice = (room, checkInDate, checkOutDate) => {
  if (!room?.price || !checkInDate || !checkOutDate) return 0;
  
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);
  const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  
  return nights > 0 ? nights * parseFloat(room.price) : 0;
};

export const formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount || 0);
};

export const formatDate = (date, options = {}) => {
  if (!date) return '';
  
  const defaultOptions = {
    year: 'numeric',
    month: 'short', 
    day: 'numeric'
  };
  
  return new Date(date).toLocaleDateString('en-US', { ...defaultOptions, ...options });
};

// Debug helper for development
export const debugAPI = (endpoint, response) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`API Debug [${endpoint}]:`, response);
  }
};

export default api;
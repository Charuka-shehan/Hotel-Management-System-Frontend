// API Configuration
export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api';

// Room Types
export const ROOM_TYPES = [
  { value: 'SINGLE', label: 'Single Room' },
  { value: 'DOUBLE', label: 'Double Room' },
  { value: 'SUITE', label: 'Suite' },
  { value: 'DELUXE', label: 'Deluxe Room' },
  { value: 'FAMILY', label: 'Family Room' },
  { value: 'EXECUTIVE', label: 'Executive Room' },
  { value: 'PRESIDENTIAL', label: 'Presidential Suite' }
];

// Booking Statuses
export const BOOKING_STATUSES = [
  { value: 'PENDING', label: 'Pending', color: 'yellow' },
  { value: 'CONFIRMED', label: 'Confirmed', color: 'green' },
  { value: 'CANCELLED', label: 'Cancelled', color: 'red' },
  { value: 'COMPLETED', label: 'Completed', color: 'blue' },
  { value: 'NO_SHOW', label: 'No Show', color: 'gray' }
];

// Payment Statuses
export const PAYMENT_STATUSES = [
  { value: 'PENDING', label: 'Pending', color: 'yellow' },
  { value: 'COMPLETED', label: 'Completed', color: 'green' },
  { value: 'FAILED', label: 'Failed', color: 'red' },
  { value: 'REFUNDED', label: 'Refunded', color: 'blue' }
];

// Payment Methods
export const PAYMENT_METHODS = [
  { value: 'CREDIT_CARD', label: 'Credit Card' },
  { value: 'DEBIT_CARD', label: 'Debit Card' },
  { value: 'PAYPAL', label: 'PayPal' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' }
];

// User Roles
export const USER_ROLES = [
  { value: 'USER', label: 'Customer' },
  { value: 'ADMIN', label: 'Administrator' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'STAFF', label: 'Staff' }
];

// Room Amenities
export const AMENITIES = [
  { value: 'WIFI', label: 'WiFi', icon: '📶' },
  { value: 'AC', label: 'Air Conditioning', icon: '❄️' },
  { value: 'TV', label: 'Television', icon: '📺' },
  { value: 'MINIBAR', label: 'Mini Bar', icon: '🍷' },
  { value: 'ROOM_SERVICE', label: 'Room Service', icon: '🛎️' },
  { value: 'BALCONY', label: 'Balcony', icon: '🏡' },
  { value: 'SEA_VIEW', label: 'Sea View', icon: '🌊' },
  { value: 'CITY_VIEW', label: 'City View', icon: '🏙️' },
  { value: 'PARKING', label: 'Parking', icon: '🚗' },
  { value: 'GYM', label: 'Gym Access', icon: '💪' },
  { value: 'POOL', label: 'Pool Access', icon: '🏊' },
  { value: 'SPA', label: 'Spa Access', icon: '💆' },
  { value: 'BREAKFAST', label: 'Breakfast Included', icon: '🍳' },
  { value: 'BUSINESS_CENTER', label: 'Business Center', icon: '💼' },
  { value: 'PET_FRIENDLY', label: 'Pet Friendly', icon: '🐕' }
];

// Countries (for address selection)
export const COUNTRIES = [
  { value: 'LK', label: 'Sri Lanka' },
  { value: 'US', label: 'United States' },
  { value: 'UK', label: 'United Kingdom' },
  { value: 'IN', label: 'India' },
  { value: 'AU', label: 'Australia' },
  { value: 'CA', label: 'Canada' },
  { value: 'DE', label: 'Germany' },
  { value: 'FR', label: 'France' },
  { value: 'JP', label: 'Japan' },
  { value: 'SG', label: 'Singapore' }
];

// Date Formats
export const DATE_FORMATS = {
  DISPLAY: 'MMM dd, yyyy',
  INPUT: 'yyyy-MM-dd',
  FULL: 'MMMM dd, yyyy',
  SHORT: 'MM/dd/yyyy'
};

// Pagination
export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: [5, 10, 20, 50, 100]
};

// Validation Rules
export const VALIDATION = {
  PASSWORD_MIN_LENGTH: 6,
  ROOM_NUMBER_MAX_LENGTH: 10,
  PHONE_PATTERN: /^[+]?[1-9][\d\s\-\(\)]{7,15}$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
};

// File Upload
export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  ACCEPTED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp']
};

// Currency
export const CURRENCY = {
  SYMBOL: '$'  // Assumed USD based on context; complete if needed
};
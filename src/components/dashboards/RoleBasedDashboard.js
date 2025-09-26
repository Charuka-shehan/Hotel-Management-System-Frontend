// components/dashboards/RoleBasedDashboard.js - Role-specific dashboards
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import AdminDashboard from '../admin/AdminDashboard';
import { Shield, Activity, Users, Calendar, DollarSign, TrendingUp, Star } from 'lucide-react';

// Role-specific dashboard component
const RoleBasedDashboard = () => {
  const { user, getRoleDisplayName } = useAuth();

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Shield size={48} className="mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">Please log in to access the dashboard.</p>
        </div>
      </div>
    );
  }

  // Render dashboard based on user role
  switch (user.role) {
    case 'ADMIN':
      return <AdminDashboard />;
    case 'MANAGER':
      return <ManagerDashboard />;
    case 'CASHIER':
      return <CashierDashboard />;
    case 'USER':
      return <UserDashboard />;
    default:
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Shield size={48} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Invalid Role</h2>
            <p className="text-gray-600">
              Your account role ({getRoleDisplayName && getRoleDisplayName(user.role)}) is not recognized.
            </p>
          </div>
        </div>
      );
  }
};

// Manager Dashboard Component
export const ManagerDashboard = () => {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-2xl font-bold text-gray-900">Manager Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.firstName}!</p>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Manager Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Today's Bookings</h3>
            <p className="text-3xl font-bold text-blue-600">12</p>
            <p className="text-sm text-gray-600 mt-1">3 pending confirmation</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Revenue Today</h3>
            <p className="text-3xl font-bold text-green-600">$2,450</p>
            <p className="text-sm text-gray-600 mt-1">+15% from yesterday</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Occupancy Rate</h3>
            <p className="text-3xl font-bold text-purple-600">78%</p>
            <p className="text-sm text-gray-600 mt-1">85 of 109 rooms occupied</p>
          </div>
        </div>

        {/* Manager Actions */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Manager Functions</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-2xl mb-2">📊</div>
                  <h3 className="font-medium text-gray-900">View Reports</h3>
                  <p className="text-sm text-gray-600">Daily, weekly, monthly reports</p>
                </div>
              </button>
              <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-2xl mb-2">✅</div>
                  <h3 className="font-medium text-gray-900">Confirm Bookings</h3>
                  <p className="text-sm text-gray-600">Review and approve bookings</p>
                </div>
              </button>
              <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-2xl mb-2">💰</div>
                  <h3 className="font-medium text-gray-900">Process Refunds</h3>
                  <p className="text-sm text-gray-600">Handle refund requests</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Cashier Dashboard Component
export const CashierDashboard = () => {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-2xl font-bold text-gray-900">Cashier Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.firstName}!</p>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Cashier Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Cash Payments Today</h3>
            <p className="text-3xl font-bold text-green-600">$890</p>
            <p className="text-sm text-gray-600 mt-1">6 transactions</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Card Payments</h3>
            <p className="text-3xl font-bold text-blue-600">$1,560</p>
            <p className="text-sm text-gray-600 mt-1">12 transactions</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Pending Payments</h3>
            <p className="text-3xl font-bold text-yellow-600">3</p>
            <p className="text-sm text-gray-600 mt-1">Require processing</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Today</h3>
            <p className="text-3xl font-bold text-purple-600">$2,450</p>
            <p className="text-sm text-gray-600 mt-1">18 transactions</p>
          </div>
        </div>

        {/* Cashier Functions */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Payment Processing</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-4xl mb-4">💵</div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Process Cash Payment</h3>
                  <p className="text-sm text-gray-600 mb-4">Handle in-person cash transactions</p>
                  <button className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">
                    New Cash Payment
                  </button>
                </div>
              </div>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-4xl mb-4">💳</div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Process Card Payment</h3>
                  <p className="text-sm text-gray-600 mb-4">Handle card transactions at counter</p>
                  <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                    New Card Payment
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Transactions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Guest
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    10:30 AM
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    John Smith
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    $250.00
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    Cash
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                      Completed
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// User Dashboard Component
export const UserDashboard = () => {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.firstName}!</p>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* User Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Total Bookings</h3>
            <p className="text-3xl font-bold text-blue-600">5</p>
            <p className="text-sm text-gray-600 mt-1">Since joining</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Current Booking</h3>
            <p className="text-3xl font-bold text-green-600">1</p>
            <p className="text-sm text-gray-600 mt-1">Check-in today</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Loyalty Points</h3>
            <p className="text-3xl font-bold text-purple-600">1,250</p>
            <p className="text-sm text-gray-600 mt-1">Earn more with bookings</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-2xl mb-2">🏨</div>
                  <h3 className="font-medium text-gray-900">Book a Room</h3>
                  <p className="text-sm text-gray-600">Find and book your stay</p>
                </div>
              </button>
              <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-2xl mb-2">📋</div>
                  <h3 className="font-medium text-gray-900">My Bookings</h3>
                  <p className="text-sm text-gray-600">View booking history</p>
                </div>
              </button>
              <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
                <div className="text-center">
                  <div className="text-2xl mb-2">👤</div>
                  <h3 className="font-medium text-gray-900">Update Profile</h3>
                  <p className="text-sm text-gray-600">Edit your information</p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Bookings</h2>
          </div>
          <div className="divide-y divide-gray-200">
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Deluxe Ocean View</h3>
                  <p className="text-sm text-gray-600">Dec 25, 2024 - Dec 27, 2024</p>
                  <p className="text-sm text-gray-500">Room 302 • 2 nights • 2 guests</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gray-900">$599.98</p>
                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                    Confirmed
                  </span>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Standard Room</h3>
                  <p className="text-sm text-gray-600">Nov 15, 2024 - Nov 17, 2024</p>
                  <p className="text-sm text-gray-500">Room 105 • 2 nights • 1 guest</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gray-900">$199.98</p>
                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                    Completed
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleBasedDashboard;
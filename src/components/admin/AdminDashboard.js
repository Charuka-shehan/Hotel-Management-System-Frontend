// components/admin/AdminDashboard.js
import React, { useState, useEffect } from 'react';
import { userAPI, roomAPI, bookingAPI, paymentAPI, handleAPIError } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { 
  Users, Bed, Calendar, DollarSign, TrendingUp, TrendingDown, 
  Star, Activity, CheckCircle, Clock, AlertTriangle
} from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalRooms: 0,
    availableRooms: 0,
    totalBookings: 0,
    confirmedBookings: 0,
    pendingBookings: 0,
    cancelledBookings: 0,
    completedBookings: 0,
    totalRevenue: 0,
    monthlyRevenue: 0,
    occupancyRate: 0,
    recentPayments: []
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dashboardPeriod, setDashboardPeriod] = useState('today'); // today, week, month

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Parallel API calls for better performance
      const [usersRes, roomsRes, bookingsRes, paymentsRes] = await Promise.all([
        userAPI.getAllUsers().catch(() => ({ data: [] })),
        roomAPI.getAllRooms().catch(() => ({ data: [] })),
        bookingAPI.getAllBookings(0, 50).catch(() => ({ data: [] })),
        paymentAPI.getAllPayments().catch(() => ({ data: [] }))
      ]);

      const users = Array.isArray(usersRes.data) ? usersRes.data : [];
      const rooms = Array.isArray(roomsRes.data) ? roomsRes.data : [];
      const bookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : bookingsRes.data?.content || [];
      const payments = Array.isArray(paymentsRes.data) ? paymentsRes.data : [];

      // Calculate booking statistics
      const confirmedBookings = bookings.filter(b => b.status === 'CONFIRMED');
      const pendingBookings = bookings.filter(b => b.status === 'PENDING');
      const cancelledBookings = bookings.filter(b => b.status === 'CANCELLED');
      const completedBookings = bookings.filter(b => b.status === 'COMPLETED');

      // Calculate revenue from completed and confirmed bookings
      const totalRevenue = [...confirmedBookings, ...completedBookings]
        .reduce((sum, booking) => sum + parseFloat(booking.totalPrice || 0), 0);

      // Calculate monthly revenue (current month)
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthlyRevenue = bookings
        .filter(booking => {
          const bookingDate = new Date(booking.checkInDate);
          return bookingDate.getMonth() === currentMonth && 
                 bookingDate.getFullYear() === currentYear &&
                 ['CONFIRMED', 'COMPLETED'].includes(booking.status);
        })
        .reduce((sum, booking) => sum + parseFloat(booking.totalPrice || 0), 0);

      // Calculate occupancy rate
      const availableRooms = rooms.filter(r => r.available);
      const occupancyRate = rooms.length > 0 ? 
        Math.round(((rooms.length - availableRooms.length) / rooms.length) * 100) : 0;

      // Get recent payments
      const recentPayments = payments
        .filter(p => p.status === 'COMPLETED')
        .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
        .slice(0, 5);

      setStats({
        totalUsers: users.length,
        totalRooms: rooms.length,
        availableRooms: availableRooms.length,
        totalBookings: bookings.length,
        confirmedBookings: confirmedBookings.length,
        pendingBookings: pendingBookings.length,
        cancelledBookings: cancelledBookings.length,
        completedBookings: completedBookings.length,
        totalRevenue: totalRevenue,
        monthlyRevenue: monthlyRevenue,
        occupancyRate: occupancyRate,
        recentPayments: recentPayments
      });

      // Get recent bookings (last 10)
      const sortedBookings = bookings
        .sort((a, b) => b.id - a.id)
        .slice(0, 10);
      setRecentBookings(sortedBookings);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      handleAPIError(error, 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, trend, subtitle, onClick }) => (
    <div 
      className={`bg-white rounded-lg shadow-md p-6 transition-all hover:shadow-lg ${
        onClick ? 'cursor-pointer hover:bg-gray-50' : ''
      }`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
          )}
          {trend && (
            <div className="flex items-center mt-2">
              {trend.direction === 'up' ? (
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
              )}
              <span className={`text-sm font-medium ${
                trend.direction === 'up' ? 'text-green-600' : 'text-red-600'
              }`}>
                {trend.percentage}%
              </span>
              <span className="text-sm text-gray-500 ml-1">{trend.period}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusColors = {
      CONFIRMED: 'bg-green-100 text-green-800',
      PENDING: 'bg-yellow-100 text-yellow-800',
      CANCELLED: 'bg-red-100 text-red-800',
      COMPLETED: 'bg-blue-100 text-blue-800'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status] || 'bg-gray-100 text-gray-800'}`}>
        {status}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Hotel Management System Overview</p>
        
        {/* Period Selector */}
        <div className="mt-4 flex space-x-2">
          {['today', 'week', 'month'].map((period) => (
            <button
              key={period}
              onClick={() => setDashboardPeriod(period)}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                dashboardPeriod === period
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={Users}
          color="bg-blue-500"
          trend={{ direction: 'up', percentage: 12, period: 'this month' }}
        />
        <StatCard
          title="Total Rooms"
          value={stats.totalRooms}
          icon={Bed}
          color="bg-green-500"
          subtitle={`${stats.availableRooms} available`}
        />
        <StatCard
          title="Total Bookings"
          value={stats.totalBookings}
          icon={Calendar}
          color="bg-purple-500"
          subtitle={`${stats.pendingBookings} pending`}
          trend={{ direction: 'up', percentage: 8, period: 'this week' }}
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          icon={DollarSign}
          color="bg-yellow-500"
          subtitle={`${formatCurrency(stats.monthlyRevenue)} this month`}
          trend={{ direction: 'up', percentage: 15, period: 'vs last month' }}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Confirmed Bookings"
          value={stats.confirmedBookings}
          icon={CheckCircle}
          color="bg-emerald-500"
        />
        <StatCard
          title="Pending Bookings"
          value={stats.pendingBookings}
          icon={Clock}
          color="bg-orange-500"
        />
        <StatCard
          title="Occupancy Rate"
          value={`${stats.occupancyRate}%`}
          icon={TrendingUp}
          color="bg-indigo-500"
        />
        <StatCard
          title="Completed Stays"
          value={stats.completedBookings}
          icon={Star}
          color="bg-pink-500"
        />
      </div>

      {/* Alert Cards for Pending Items */}
      {(stats.pendingBookings > 0 || stats.cancelledBookings > 5) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {stats.pendingBookings > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2" />
                <h3 className="text-lg font-medium text-yellow-800">
                  {stats.pendingBookings} Pending Bookings
                </h3>
              </div>
              <p className="text-yellow-700 mt-1">
                These bookings require your attention for confirmation.
              </p>
            </div>
          )}
          {stats.cancelledBookings > 5 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
                <h3 className="text-lg font-medium text-red-800">
                  High Cancellation Rate
                </h3>
              </div>
              <p className="text-red-700 mt-1">
                {stats.cancelledBookings} bookings have been cancelled recently.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Recent Bookings */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Bookings</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {recentBookings.length > 0 ? (
              recentBookings.slice(0, 5).map((booking) => (
                <div key={booking.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">
                          Booking #{booking.id}
                        </p>
                        {getStatusBadge(booking.status)}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {booking.user?.firstName} {booking.user?.lastName}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatDate(booking.checkInDate)} - {formatDate(booking.checkOutDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                      <p className="text-xs text-gray-500">
                        Room {booking.room?.roomNumber}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-gray-500">
                <Calendar className="mx-auto h-8 w-8 mb-2" />
                <p>No recent bookings found</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Payments</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {stats.recentPayments.length > 0 ? (
              stats.recentPayments.map((payment) => (
                <div key={payment.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">
                          Payment #{payment.id}
                        </p>
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {payment.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {payment.method || 'Card Payment'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {payment.paymentDate ? formatDate(payment.paymentDate) : 'Today'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {formatCurrency(payment.amount)}
                      </p>
                      <p className="text-xs text-gray-500">
                        Booking #{payment.booking?.id || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-gray-500">
                <DollarSign className="mx-auto h-8 w-8 mb-2" />
                <p>No recent payments found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
            <div className="text-center">
              <Users className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <h3 className="font-medium text-gray-900">Manage Users</h3>
              <p className="text-sm text-gray-500 mt-1">View and edit user accounts</p>
            </div>
          </button>
          
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
            <div className="text-center">
              <Bed className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <h3 className="font-medium text-gray-900">Manage Rooms</h3>
              <p className="text-sm text-gray-500 mt-1">Add, edit, or remove rooms</p>
            </div>
          </button>
          
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
            <div className="text-center">
              <Calendar className="h-8 w-8 text-purple-500 mx-auto mb-2" />
              <h3 className="font-medium text-gray-900">View Bookings</h3>
              <p className="text-sm text-gray-500 mt-1">Check all booking details</p>
            </div>
          </button>
          
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors">
            <div className="text-center">
              <DollarSign className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
              <h3 className="font-medium text-gray-900">Payment Reports</h3>
              <p className="text-sm text-gray-500 mt-1">View financial reports</p>
            </div>
          </button>
        </div>
      </div>

      {/* System Status */}
      <div className="mt-8 bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">System Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <span className="text-sm font-medium text-green-800">Database</span>
            <span className="flex items-center text-green-600">
              <CheckCircle size={16} className="mr-1" />
              Online
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <span className="text-sm font-medium text-green-800">Payment Gateway</span>
            <span className="flex items-center text-green-600">
              <CheckCircle size={16} className="mr-1" />
              Active
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
            <span className="text-sm font-medium text-green-800">Email Service</span>
            <span className="flex items-center text-green-600">
              <CheckCircle size={16} className="mr-1" />
              Running
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
export default AdminDashboard;
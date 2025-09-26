import React, { useState, useEffect } from 'react';
import { userAPI, roomAPI, bookingAPI, paymentAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import { Users, Bed, Calendar, DollarSign, TrendingUp, TrendingDown, Star, Activity } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalRooms: 0,
    totalBookings: 0,
    confirmedBookings: 0,
    pendingBookings: 0,
    cancelledBookings: 0,
    completedBookings: 0,
    totalRevenue: 0,
    monthlyRevenue: 0,
    occupancyRate: 0,
    availableRooms: 0
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [usersRes, roomsRes, bookingsRes, paymentsRes] = await Promise.all([
        userAPI.getAllUsers(),
        roomAPI.getAllRooms(),
        bookingAPI.getAllBookings(0, 100),
        paymentAPI.getAllPayments().catch(() => ({ data: [] })) // Handle if payments API fails
      ]);

      // Calculate booking statistics
      const allBookings = bookingsRes.data;
      const confirmedBookings = allBookings.filter(b => b.status === 'CONFIRMED');
      const pendingBookings = allBookings.filter(b => b.status === 'PENDING');
      const cancelledBookings = allBookings.filter(b => b.status === 'CANCELLED');
      const completedBookings = allBookings.filter(b => b.status === 'COMPLETED');

      // Calculate revenue
      const totalRevenue = confirmedBookings.concat(completedBookings)
        .reduce((sum, booking) => sum + parseFloat(booking.totalPrice || 0), 0);

      // Calculate monthly revenue (current month)
      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();
      const monthlyRevenue = confirmedBookings
        .filter(booking => {
          const bookingDate = new Date(booking.checkInDate);
          return bookingDate.getMonth() === currentMonth && bookingDate.getFullYear() === currentYear;
        })
        .reduce((sum, booking) => sum + parseFloat(booking.totalPrice || 0), 0);

      // Calculate occupancy rate
      const allRooms = roomsRes.data;
      const availableRooms = allRooms.filter(r => r.available);
      const occupancyRate = allRooms.length > 0 ? 
        Math.round(((allRooms.length - availableRooms.length) / allRooms.length) * 100) : 0;

      setStats({
        totalUsers: usersRes.data.length,
        totalRooms: allRooms.length,
        totalBookings: allBookings.length,
        confirmedBookings: confirmedBookings.length,
        pendingBookings: pendingBookings.length,
        cancelledBookings: cancelledBookings.length,
        completedBookings: completedBookings.length,
        totalRevenue: totalRevenue,
        monthlyRevenue: monthlyRevenue,
        occupancyRate: occupancyRate,
        availableRooms: availableRooms.length
      });

      // Get recent bookings (last 5)
      const sortedBookings = allBookings.sort((a, b) => b.id - a.id);
      setRecentBookings(sortedBookings.slice(0, 5));

      // Get recent payments (if available)
      if (paymentsRes.data && paymentsRes.data.length > 0) {
        const sortedPayments = paymentsRes.data.sort((a, b) => 
          new Date(b.paymentDate) - new Date(a.paymentDate)
        );
        setRecentPayments(sortedPayments.slice(0, 5));
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, trend, subtitle }) => (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center">
          {trend.direction === 'up' ? (
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
          ) : (
            <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
          )}
          <span className={`text-sm font-medium ${
            trend.direction === 'up' ? 'text-green-600' : 'text-red-600'
          }`}>
            {trend.percentage}% {trend.direction === 'up' ? 'increase' : 'decrease'}
          </span>
          <span className="text-sm text-gray-500 ml-1">from last month</span>
        </div>
      )}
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
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Overview of your hotel management system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={Users}
          color="bg-blue-500"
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
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(stats.totalRevenue)}
          icon={DollarSign}
          color="bg-yellow-500"
          subtitle={`${formatCurrency(stats.monthlyRevenue)} this month`}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Confirmed Bookings"
          value={stats.confirmedBookings}
          icon={Activity}
          color="bg-emerald-500"
        />
        <StatCard
          title="Completed Bookings"
          value={stats.completedBookings}
          icon={Star}
          color="bg-indigo-500"
        />
        <StatCard
          title="Occupancy Rate"
          value={`${stats.occupancyRate}%`}
          icon={TrendingUp}
          color="bg-orange-500"
        />
        <StatCard
          title="Cancelled Bookings"
          value={stats.cancelledBookings}
          icon={TrendingDown}
          color="bg-red-500"
        />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Bookings */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Bookings</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {recentBookings.length > 0 ? (
              recentBookings.map((booking) => (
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
                No recent bookings found
              </div>
            )}
          </div>
        </div>

        {/* Recent Payments */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Payments</h2>
          </div>
          <div className="divide-y divide-gray-200">
            {recentPayments.length > 0 ? (
              recentPayments.map((payment) => (
                <div key={payment.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">
                          Payment #{payment.id}
                        </p>
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {payment.paymentStatus || 'COMPLETED'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {payment.paymentMethod}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatDate(payment.paymentDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {formatCurrency(payment.amount)}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-gray-500">
                No recent payments found
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 text-left">
            <div className="flex items-center space-x-3">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <p className="font-medium text-gray-900">Manage Users</p>
                <p className="text-sm text-gray-500">View and edit user accounts</p>
              </div>
            </div>
          </button>
          <button className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 text-left">
            <div className="flex items-center space-x-3">
              <Bed className="h-8 w-8 text-green-500" />
              <div>
                <p className="font-medium text-gray-900">Manage Rooms</p>
                <p className="text-sm text-gray-500">Add, edit, or remove rooms</p>
              </div>
            </div>
          </button>
          <button className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 text-left">
            <div className="flex items-center space-x-3">
              <Calendar className="h-8 w-8 text-purple-500" />
              <div>
                <p className="font-medium text-gray-900">View Bookings</p>
                <p className="text-sm text-gray-500">Check all booking details</p>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
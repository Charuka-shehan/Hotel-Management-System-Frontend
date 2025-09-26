// components/admin/BookingManagement.js - Fixed with proper API handling
import React, { useState, useEffect } from 'react';
import { bookingAPI, handleAPIError, handleAPISuccess } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import { 
  Search, Calendar, Filter, Eye, CheckCircle, XCircle, Clock, 
  FileText, Mail, Phone, User, Bed, Users, DollarSign, MapPin,
  Edit, Trash2, RefreshCw, Download, X
} from 'lucide-react';

const BookingManagement = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    fetchBookings();
  }, [currentPage, pageSize]);

  useEffect(() => {
    filterBookings();
  }, [bookings, searchTerm, statusFilter, dateFilter, sortBy]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      // Backend: GET /bookings?page=&size= (Admin only)
      const response = await bookingAPI.getAllBookings(currentPage, pageSize);
      
      if (Array.isArray(response.data)) {
        // If response is array (simple pagination)
        setBookings(response.data);
        setTotalPages(Math.ceil(response.data.length / pageSize));
      } else if (response.data.content) {
        // If response has pagination structure
        setBookings(response.data.content);
        setTotalPages(response.data.totalPages || 0);
      } else {
        setBookings([]);
        setTotalPages(0);
      }
      
    } catch (error) {
      handleAPIError(error, 'Failed to fetch bookings');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const filterBookings = () => {
    let filtered = [...bookings];

    // Search filter
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(booking =>
        booking.id.toString().includes(searchTerm) ||
        booking.user?.firstName?.toLowerCase().includes(searchLower) ||
        booking.user?.lastName?.toLowerCase().includes(searchLower) ||
        booking.user?.email?.toLowerCase().includes(searchLower) ||
        booking.room?.roomNumber?.toLowerCase().includes(searchLower) ||
        booking.room?.type?.toLowerCase().includes(searchLower)
      );
    }

    // Status filter
    if (statusFilter) {
      filtered = filtered.filter(booking => booking.status === statusFilter);
    }

    // Date filter
    if (dateFilter) {
      const filterDate = new Date(dateFilter);
      filtered = filtered.filter(booking => {
        const checkIn = new Date(booking.checkInDate);
        const checkOut = new Date(booking.checkOutDate);
        return filterDate >= checkIn && filterDate <= checkOut;
      });
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b.id - a.id;
        case 'oldest':
          return a.id - b.id;
        case 'checkIn':
          return new Date(a.checkInDate) - new Date(b.checkInDate);
        case 'amount':
          return b.totalPrice - a.totalPrice;
        default:
          return 0;
      }
    });

    setFilteredBookings(filtered);
  };

  const getStatusColor = (status) => {
    const colors = {
      PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      CONFIRMED: 'bg-green-100 text-green-800 border-green-200',
      CANCELLED: 'bg-red-100 text-red-800 border-red-200',
      COMPLETED: 'bg-blue-100 text-blue-800 border-blue-200',
      NO_SHOW: 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PENDING':
        return <Clock size={14} />;
      case 'CONFIRMED':
        return <CheckCircle size={14} />;
      case 'CANCELLED':
        return <XCircle size={14} />;
      case 'COMPLETED':
        return <FileText size={14} />;
      default:
        return <Clock size={14} />;
    }
  };

  const handleStatusChange = async (bookingId, newStatus, bookingDetails) => {
    const statusLabels = {
      'CONFIRMED': 'confirm',
      'CANCELLED': 'cancel',
      'COMPLETED': 'complete'
    };

    const action = statusLabels[newStatus];
    if (!action) {
      handleAPIError(null, 'Invalid status change');
      return;
    }

    const confirmMessage = `Are you sure you want to ${action} booking #${bookingId} for ${bookingDetails.user?.firstName} ${bookingDetails.user?.lastName}?`;
    
    if (window.confirm(confirmMessage)) {
      try {
        setOperationLoading(true);
        
        let response;
        switch (newStatus) {
          case 'CONFIRMED':
            response = await bookingAPI.confirmBooking(bookingId);
            break;
          case 'CANCELLED':
            response = await bookingAPI.cancelBooking(bookingId);
            break;
          case 'COMPLETED':
            response = await bookingAPI.completeBooking(bookingId);
            break;
          default:
            throw new Error('Invalid status');
        }
        
        handleAPISuccess(`Booking ${action}ed successfully`);
        fetchBookings();
      } catch (error) {
        handleAPIError(error, `Failed to ${action} booking`);
      } finally {
        setOperationLoading(false);
      }
    }
  };

  const handleDeleteBooking = async (bookingId, bookingDetails) => {
    const confirmMessage = `Are you sure you want to DELETE booking #${bookingId} for ${bookingDetails.user?.firstName} ${bookingDetails.user?.lastName}? This action cannot be undone.`;
    
    if (window.confirm(confirmMessage)) {
      try {
        setOperationLoading(true);
        await bookingAPI.deleteBooking(bookingId);
        handleAPISuccess('Booking deleted successfully');
        fetchBookings();
      } catch (error) {
        handleAPIError(error, 'Failed to delete booking');
      } finally {
        setOperationLoading(false);
      }
    }
  };

  const handleViewDetails = (booking) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const calculateNights = (checkIn, checkOut) => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getBookingStats = () => {
    return {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'PENDING').length,
      confirmed: bookings.filter(b => b.status === 'CONFIRMED').length,
      cancelled: bookings.filter(b => b.status === 'CANCELLED').length,
      completed: bookings.filter(b => b.status === 'COMPLETED').length,
      totalRevenue: bookings
        .filter(b => ['CONFIRMED', 'COMPLETED'].includes(b.status))
        .reduce((sum, b) => sum + (parseFloat(b.totalPrice) || 0), 0)
    };
  };

  const stats = getBookingStats();

  const exportBookings = () => {
    try {
      const csvContent = [
        ['ID', 'Guest', 'Email', 'Room', 'Check-in', 'Check-out', 'Guests', 'Status', 'Amount'].join(','),
        ...filteredBookings.map(booking => [
          booking.id,
          `"${booking.user?.firstName} ${booking.user?.lastName}"`,
          booking.user?.email,
          `"Room ${booking.room?.roomNumber} (${booking.room?.type})"`,
          booking.checkInDate,
          booking.checkOutDate,
          booking.numberOfGuests,
          booking.status,
          booking.totalPrice
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `bookings_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      handleAPISuccess('Bookings exported successfully');
    } catch (error) {
      handleAPIError(null, 'Failed to export bookings');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Booking Management</h2>
          <p className="text-gray-600">Manage all hotel bookings and reservations</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => fetchBookings()}
            disabled={operationLoading}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 flex items-center disabled:opacity-50"
          >
            <RefreshCw size={16} className="mr-2" />
            Refresh
          </button>
          <button
            onClick={exportBookings}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center"
          >
            <Download size={16} className="mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Status Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-gray-600">Total</h3>
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-yellow-600">Pending</h3>
          <p className="text-2xl font-bold text-yellow-900">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-green-600">Confirmed</h3>
          <p className="text-2xl font-bold text-green-900">{stats.confirmed}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-blue-600">Completed</h3>
          <p className="text-2xl font-bold text-blue-900">{stats.completed}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-red-600">Cancelled</h3>
          <p className="text-2xl font-bold text-red-900">{stats.cancelled}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-sm font-medium text-purple-600">Revenue</h3>
          <p className="text-lg font-bold text-purple-900">{formatCurrency(stats.totalRevenue)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search bookings..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <div className="relative">
            <Calendar className="absolute left-3 top-3 text-gray-400" size={16} />
            <input
              type="date"
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>

          <select
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="checkIn">Check-in Date</option>
            <option value="amount">Amount (High to Low)</option>
          </select>

          <div className="flex items-center">
            <p className="text-sm text-gray-600">
              {filteredBookings.length} of {bookings.length} bookings
            </p>
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Booking
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Guest
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Room
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Stay Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredBookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        #{booking.id}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(booking.checkInDate).toLocaleDateString()}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-8 w-8">
                        <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center">
                          <User className="text-primary-600" size={16} />
                        </div>
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {booking.user?.firstName} {booking.user?.lastName}
                        </div>
                        <div className="text-sm text-gray-500 flex items-center">
                          <Mail size={12} className="mr-1" />
                          {booking.user?.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 flex items-center">
                        <Bed size={14} className="mr-1" />
                        Room {booking.room?.roomNumber}
                      </div>
                      <div className="text-sm text-gray-500">
                        {booking.room?.type}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm text-gray-900">
                        {new Date(booking.checkInDate).toLocaleDateString()} - {new Date(booking.checkOutDate).toLocaleDateString()}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center">
                        <Users size={12} className="mr-1" />
                        {booking.numberOfGuests} guest{booking.numberOfGuests > 1 ? 's' : ''} • {calculateNights(booking.checkInDate, booking.checkOutDate)} night{calculateNights(booking.checkInDate, booking.checkOutDate) > 1 ? 's' : ''}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(booking.status)}`}>
                      {getStatusIcon(booking.status)}
                      <span className="ml-1">{booking.status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {formatCurrency(booking.totalPrice)}
                    </div>
                    <div className="text-sm text-gray-500">
                      {formatCurrency(booking.room?.price || 0)}/night
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      {booking.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(booking.id, 'CONFIRMED', booking)}
                            disabled={operationLoading}
                            className="text-green-600 hover:text-green-900 disabled:opacity-50"
                            title="Confirm Booking"
                          >
                            <CheckCircle size={16} />
                          </button>
                          <button
                            onClick={() => handleStatusChange(booking.id, 'CANCELLED', booking)}
                            disabled={operationLoading}
                            className="text-red-600 hover:text-red-900 disabled:opacity-50"
                            title="Cancel Booking"
                          >
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                      {booking.status === 'CONFIRMED' && (
                        <button
                          onClick={() => handleStatusChange(booking.id, 'COMPLETED', booking)}
                          disabled={operationLoading}
                          className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                          title="Mark as Completed"
                        >
                          <Clock size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => handleViewDetails(booking)}
                        className="text-indigo-600 hover:text-indigo-900"
                        title="View Details"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteBooking(booking.id, booking)}
                        disabled={operationLoading}
                        className="text-red-600 hover:text-red-900 disabled:opacity-50"
                        title="Delete Booking"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredBookings.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No bookings found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || statusFilter || dateFilter 
                ? 'No bookings match your search criteria.' 
                : 'No bookings have been made yet.'}
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white rounded-lg shadow-md p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing page {currentPage + 1} of {totalPages}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                disabled={currentPage === 0 || operationLoading}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                disabled={currentPage >= totalPages - 1 || operationLoading}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {showDetailsModal && selectedBooking && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">
                Booking Details #{selectedBooking.id}
              </h3>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Guest Information */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <User size={20} className="mr-2" />
                    Guest Information
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Name:</span>
                      <span className="text-gray-900">{selectedBooking.user?.firstName} {selectedBooking.user?.lastName}</span>
                    </div>
                    <div className="flex items-center">
                      <Mail size={14} className="mr-2 text-gray-400" />
                      <span className="font-medium text-gray-700 w-20">Email:</span>
                      <span className="text-gray-900">{selectedBooking.user?.email}</span>
                    </div>
                    {selectedBooking.user?.phone && (
                      <div className="flex items-center">
                        <Phone size={14} className="mr-2 text-gray-400" />
                        <span className="font-medium text-gray-700 w-20">Phone:</span>
                        <span className="text-gray-900">{selectedBooking.user?.phone}</span>
                      </div>
                    )}
                    {selectedBooking.user?.address && (
                      <div className="flex items-start">
                        <MapPin size={14} className="mr-2 text-gray-400 mt-1" />
                        <span className="font-medium text-gray-700 w-20">Address:</span>
                        <span className="text-gray-900">{selectedBooking.user?.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Room Information */}
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Bed size={20} className="mr-2" />
                    Room Information
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Room:</span>
                      <span className="text-gray-900">{selectedBooking.room?.roomNumber}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Type:</span>
                      <span className="text-gray-900">{selectedBooking.room?.type}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Price/night:</span>
                      <span className="text-gray-900">{formatCurrency(selectedBooking.room?.price || 0)}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Max Guests:</span>
                      <span className="text-gray-900">{selectedBooking.room?.maxOccupancy}</span>
                    </div>
                    {selectedBooking.room?.description && (
                      <div>
                        <span className="font-medium text-gray-700">Description:</span>
                        <p className="text-gray-900 mt-1">{selectedBooking.room?.description}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Booking Information */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Calendar size={20} className="mr-2" />
                    Booking Details
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Check-in:</span>
                      <span className="text-gray-900">{new Date(selectedBooking.checkInDate).toLocaleDateString('en-US', { 
                        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
                      })}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Check-out:</span>
                      <span className="text-gray-900">{new Date(selectedBooking.checkOutDate).toLocaleDateString('en-US', { 
                        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
                      })}</span>
                    </div>
                    <div className="flex items-center">
                      <Users size={14} className="mr-2 text-gray-400" />
                      <span className="font-medium text-gray-700 w-20">Guests:</span>
                      <span className="text-gray-900">{selectedBooking.numberOfGuests}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Nights:</span>
                      <span className="text-gray-900">{calculateNights(selectedBooking.checkInDate, selectedBooking.checkOutDate)}</span>
                    </div>
                    <div className="flex items-center">
                      <span className="font-medium text-gray-700 w-24">Status:</span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(selectedBooking.status)}`}>
                        {getStatusIcon(selectedBooking.status)}
                        <span className="ml-1">{selectedBooking.status}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Payment Information */}
                <div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <DollarSign size={20} className="mr-2" />
                    Payment Details
                  </h4>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-700">Room Rate:</span>
                      <span className="text-gray-900">{formatCurrency(selectedBooking.room?.price || 0)} × {calculateNights(selectedBooking.checkInDate, selectedBooking.checkOutDate)} nights</span>
                    </div>
                    <div className="border-t pt-2">
                      <div className="flex justify-between text-lg font-semibold">
                        <span className="text-gray-900">Total Amount:</span>
                        <span className="text-primary-600">{formatCurrency(selectedBooking.totalPrice)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Special Requests */}
                {selectedBooking.specialRequests && (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <FileText size={20} className="mr-2" />
                      Special Requests
                    </h4>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-gray-900">{selectedBooking.specialRequests}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between pt-6 mt-6 border-t">
              <div className="flex space-x-3">
                {selectedBooking.status === 'PENDING' && (
                  <>
                    <button
                      onClick={() => {
                        handleStatusChange(selectedBooking.id, 'CONFIRMED', selectedBooking);
                        setShowDetailsModal(false);
                      }}
                      disabled={operationLoading}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                    >
                      Confirm Booking
                    </button>
                    <button
                      onClick={() => {
                        handleStatusChange(selectedBooking.id, 'CANCELLED', selectedBooking);
                        setShowDetailsModal(false);
                      }}
                      disabled={operationLoading}
                      className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                    >
                      Cancel Booking
                    </button>
                  </>
                )}
                {selectedBooking.status === 'CONFIRMED' && (
                  <button
                    onClick={() => {
                      handleStatusChange(selectedBooking.id, 'COMPLETED', selectedBooking);
                      setShowDetailsModal(false);
                    }}
                    disabled={operationLoading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    Mark as Completed
                  </button>
                )}
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default BookingManagement
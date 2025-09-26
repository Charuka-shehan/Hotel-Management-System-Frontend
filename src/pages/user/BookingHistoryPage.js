import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';
import { Calendar, MapPin, Users, DollarSign, CreditCard, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const BookingHistoryPage = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    if (user) {
      fetchBookings();
    }
  }, [user]);

  const fetchBookings = async () => {
    try {
      const response = await bookingAPI.getUserBookings(user.id);
      // Enhance bookings with payment status
      const bookingsWithPaymentStatus = await Promise.all(
        response.data.map(async (booking) => {
          try {
            const bookingWithPayment = await bookingAPI.getBookingWithPaymentStatus(booking.id);
            return bookingWithPayment;
          } catch (error) {
            return { ...booking, paymentStatus: 'UNKNOWN' };
          }
        })
      );
      setBookings(bookingsWithPaymentStatus);
    } catch (error) {
      toast.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      setActionLoading(bookingId);
      try {
        await bookingAPI.cancelBooking(bookingId);
        toast.success('Booking cancelled successfully');
        fetchBookings();
      } catch (error) {
        toast.error('Failed to cancel booking');
      } finally {
        setActionLoading(null);
      }
    }
  };

  const handleConfirmBooking = async (bookingId) => {
    setActionLoading(bookingId);
    try {
      await bookingAPI.confirmBooking(bookingId);
      toast.success('Booking confirmed successfully');
      fetchBookings();
    } catch (error) {
      toast.error('Failed to confirm booking');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      CONFIRMED: 'bg-green-100 text-green-800',
      CANCELLED: 'bg-red-100 text-red-800',
      COMPLETED: 'bg-blue-100 text-blue-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getPaymentStatusColor = (paymentStatus) => {
    const colors = {
      PAID: 'bg-green-100 text-green-800',
      PENDING: 'bg-yellow-100 text-yellow-800',
      FAILED: 'bg-red-100 text-red-800',
      UNKNOWN: 'bg-gray-100 text-gray-800',
    };
    return colors[paymentStatus] || 'bg-gray-100 text-gray-800';
  };

  const canCancelBooking = (booking) => {
    return booking.status === 'PENDING' || booking.status === 'CONFIRMED';
  };

  const canMakePayment = (booking) => {
    return booking.paymentStatus === 'PENDING' && booking.status !== 'CANCELLED';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Bookings</h1>
          <p className="text-gray-600 mt-2">View and manage your hotel reservations</p>
        </div>

        {bookings.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-white rounded-lg shadow-md p-8">
              <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings found</h3>
              <p className="text-gray-600 mb-4">You haven't made any bookings yet.</p>
              <Link
                to="/rooms"
                className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
              >
                Browse Rooms
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <div key={booking.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {booking.room?.type || 'Room'}
                      </h3>
                      <p className="text-gray-600">Booking #{booking.id}</p>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}>
                        {booking.status}
                      </span>
                      <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${getPaymentStatusColor(booking.paymentStatus)}`}>
                        Payment: {booking.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <div className="flex items-center">
                      <Calendar className="text-gray-400 mr-2" size={16} />
                      <div>
                        <p className="text-sm text-gray-600">Check-in</p>
                        <p className="font-medium">{new Date(booking.checkInDate).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex items-center">
                      <Calendar className="text-gray-400 mr-2" size={16} />
                      <div>
                        <p className="text-sm text-gray-600">Check-out</p>
                        <p className="font-medium">{new Date(booking.checkOutDate).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex items-center">
                      <Users className="text-gray-400 mr-2" size={16} />
                      <div>
                        <p className="text-sm text-gray-600">Guests</p>
                        <p className="font-medium">{booking.numberOfGuests}</p>
                      </div>
                    </div>

                    <div className="flex items-center">
                      <DollarSign className="text-gray-400 mr-2" size={16} />
                      <div>
                        <p className="text-sm text-gray-600">Total</p>
                        <p className="font-medium">${booking.totalPrice}</p>
                      </div>
                    </div>
                  </div>

                  {booking.specialRequests && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-1">Special Requests:</p>
                      <p className="text-gray-900 bg-gray-50 p-3 rounded-md">{booking.specialRequests}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {/* Payment Action */}
                    {canMakePayment(booking) && (
                      <Link
                        to={`/payment/${booking.id}`}
                        className="flex items-center bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                      >
                        <CreditCard size={16} className="mr-2" />
                        Complete Payment
                      </Link>
                    )}

                    {/* Cancel Action */}
                    {canCancelBooking(booking) && (
                      <button
                        onClick={() => handleCancelBooking(booking.id)}
                        disabled={actionLoading === booking.id}
                        className="flex items-center bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50"
                      >
                        {actionLoading === booking.id ? (
                          <LoadingSpinner size="small" />
                        ) : (
                          <>
                            <AlertCircle size={16} className="mr-2" />
                            Cancel Booking
                          </>
                        )}
                      </button>
                    )}

                    {/* View Details */}
                    <button className="flex items-center border border-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-50">
                      <Calendar size={16} className="mr-2" />
                      View Details
                    </button>

                    {/* Download Invoice */}
                    {booking.paymentStatus === 'PAID' && (
                      <button className="flex items-center border border-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-50">
                        <CheckCircle size={16} className="mr-2" />
                        Download Invoice
                      </button>
                    )}
                  </div>

                  {/* Payment reminder for pending payments */}
                  {booking.paymentStatus === 'PENDING' && booking.status === 'CONFIRMED' && (
                    <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-md p-3">
                      <div className="flex items-center">
                        <Clock className="text-yellow-600 mr-2" size={16} />
                        <p className="text-yellow-800 text-sm">
                          Please complete your payment before {new Date(booking.checkInDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingHistoryPage;
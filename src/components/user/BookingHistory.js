import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import toast from 'react-hot-toast';
import { Calendar, Users, DollarSign, MapPin } from 'lucide-react';

const BookingHistory = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchBookings();
    }
  }, [user]);

  const fetchBookings = async () => {
    try {
      const response = await bookingAPI.getUserBookings(user.id);
      setBookings(response.data);
    } catch (error) {
      toast.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      try {
        await bookingAPI.cancelBooking(bookingId);
        toast.success('Booking cancelled successfully');
        fetchBookings();
      } catch (error) {
        toast.error('Failed to cancel booking');
      }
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

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings found</h3>
        <p className="text-gray-600">You haven't made any bookings yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Your Booking History</h2>
      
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
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}>
                {booking.status}
              </span>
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
                <p className="text-gray-900">{booking.specialRequests}</p>
              </div>
            )}

            <div className="flex space-x-2">
              {booking.status === 'PENDING' && (
                <button
                  onClick={() => handleCancelBooking(booking.id)}
                  className="px-4 py-2 border border-red-600 text-red-600 rounded-md hover:bg-red-50"
                >
                  Cancel Booking
                </button>
              )}
              <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">
                View Details
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default BookingHistory;
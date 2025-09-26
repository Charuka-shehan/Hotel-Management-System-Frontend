import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI } from '../../services/api';
import { useForm } from 'react-hook-form';
import LoadingSpinner from '../common/LoadingSpinner';
import toast from 'react-hot-toast';
import { Calendar, Users, MessageSquare } from 'lucide-react';

const BookingForm = ({ room, onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors }, watch } = useForm();

  const checkInDate = watch('checkInDate');
  const checkOutDate = watch('checkOutDate');
  const numberOfGuests = watch('numberOfGuests', 1);

  const calculateTotalPrice = () => {
    if (!checkInDate || !checkOutDate || !room) return 0;
    
    const startDate = new Date(checkInDate);
    const endDate = new Date(checkOutDate);
    const nights = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    
    return nights > 0 ? nights * room.price : 0;
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const bookingData = {
        userId: user.id,
        roomId: room.id,
        checkInDate: data.checkInDate,
        checkOutDate: data.checkOutDate,
        numberOfGuests: parseInt(data.numberOfGuests),
        specialRequests: data.specialRequests || '',
      };

      await bookingAPI.createBooking(bookingData);
      toast.success('Booking created successfully!');
      if (onSuccess) onSuccess();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  const totalPrice = calculateTotalPrice();
  const nights = checkInDate && checkOutDate ? 
    Math.ceil((new Date(checkOutDate) - new Date(checkInDate)) / (1000 * 60 * 60 * 24)) : 0;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Book This Room</h3>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline mr-1" size={16} />
              Check-in Date
            </label>
            <input
              {...register('checkInDate', { required: 'Check-in date is required' })}
              type="date"
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            />
            {errors.checkInDate && (
              <p className="mt-1 text-sm text-red-600">{errors.checkInDate.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline mr-1" size={16} />
              Check-out Date
            </label>
            <input
              {...register('checkOutDate', { 
                required: 'Check-out date is required',
                validate: value => {
                  if (checkInDate && new Date(value) <= new Date(checkInDate)) {
                    return 'Check-out date must be after check-in date';
                  }
                  return true;
                }
              })}
              type="date"
              min={checkInDate || new Date().toISOString().split('T')[0]}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            />
            {errors.checkOutDate && (
              <p className="mt-1 text-sm text-red-600">{errors.checkOutDate.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Users className="inline mr-1" size={16} />
            Number of Guests
          </label>
          <select
            {...register('numberOfGuests', { required: 'Number of guests is required' })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
          >
            {Array.from({ length: room.maxOccupancy }, (_, i) => i + 1).map(num => (
              <option key={num} value={num}>{num} Guest{num > 1 ? 's' : ''}</option>
            ))}
          </select>
          {errors.numberOfGuests && (
            <p className="mt-1 text-sm text-red-600">{errors.numberOfGuests.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <MessageSquare className="inline mr-1" size={16} />
            Special Requests (Optional)
          </label>
          <textarea
            {...register('specialRequests')}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            placeholder="Any special requirements or requests..."
          />
        </div>

        {/* Price Summary */}
        {nights > 0 && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-900 mb-2">Price Summary</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">${room.price} × {nights} night{nights > 1 ? 's' : ''}</span>
                <span className="text-gray-900">${totalPrice}</span>
              </div>
              <div className="border-t pt-2">
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span className="text-primary-600">${totalPrice}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !checkInDate || !checkOutDate}
          className="w-full bg-primary-600 text-white py-3 px-4 rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? <LoadingSpinner size="small" /> : `Book Now - ${totalPrice}`}
        </button>
      </form>
    </div>
  );
};

export default BookingForm;
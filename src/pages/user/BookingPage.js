// pages/user/BookingPage.js - Complete booking page with role-based access control
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { roomAPI, bookingAPI, handleAPIError, handleAPISuccess, calculateTotalPrice } from '../../services/api';
import { useForm } from 'react-hook-form';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { 
  ArrowLeft, Calendar, Users, MessageSquare, DollarSign, 
  CheckCircle, AlertCircle, Bed, Star, Wifi, Car, Clock,
  User, Mail, Phone, MapPin
} from 'lucide-react';
import toast from 'react-hot-toast';

const BookingPage = () => {
  const { user, hasPermission, PERMISSIONS } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  
  // States
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Select Room, 2: Booking Details, 3: Confirmation
  
  // Form handling
  const { register, handleSubmit, formState: { errors }, watch, setValue, reset } = useForm({
    defaultValues: {
      checkInDate: '',
      checkOutDate: '',
      numberOfGuests: 1,
      specialRequests: ''
    }
  });

  const watchedValues = watch();
  const { checkInDate, checkOutDate, numberOfGuests } = watchedValues;

  useEffect(() => {
    // Check if user has permission to create bookings
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (!hasPermission(PERMISSIONS.CREATE_BOOKING)) {
      toast.error('You do not have permission to create bookings');
      navigate('/');
      return;
    }

    initializeBooking();
  }, [user, hasPermission]);

  const initializeBooking = async () => {
    try {
      setLoading(true);
      
      // Get room ID from URL params
      const roomId = searchParams.get('roomId');
      
      // Pre-fill dates from URL params if available
      const urlCheckIn = searchParams.get('checkInDate');
      const urlCheckOut = searchParams.get('checkOutDate');
      const urlGuests = searchParams.get('guests');
      
      if (urlCheckIn) setValue('checkInDate', urlCheckIn);
      if (urlCheckOut) setValue('checkOutDate', urlCheckOut);
      if (urlGuests) setValue('numberOfGuests', parseInt(urlGuests));

      // Fetch available rooms
      const roomsResponse = await roomAPI.getAvailableRooms();
      setAvailableRooms(roomsResponse.data);

      // If specific room requested, select it
      if (roomId) {
        const requestedRoom = roomsResponse.data.find(room => room.id === parseInt(roomId));
        if (requestedRoom) {
          setSelectedRoom(requestedRoom);
          setStep(2); // Skip to booking details
        }
      }

    } catch (error) {
      handleAPIError(error, 'Failed to load booking page');
      navigate('/rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleRoomSelect = (room) => {
    setSelectedRoom(room);
    setStep(2);
  };

  const calculateStayDetails = () => {
    if (!checkInDate || !checkOutDate || !selectedRoom) return null;
    
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const totalPrice = nights > 0 ? nights * selectedRoom.price : 0;
    
    return { nights, totalPrice, checkIn, checkOut };
  };

  const onSubmit = async (data) => {
    if (!selectedRoom) {
      toast.error('Please select a room first');
      return;
    }

    const stayDetails = calculateStayDetails();
    if (!stayDetails || stayDetails.nights <= 0) {
      toast.error('Invalid date selection');
      return;
    }

    setBookingLoading(true);
    
    try {
      // Check availability before booking
      const availabilityCheck = await bookingAPI.checkAvailability(
        data.checkInDate,
        data.checkOutDate,
        data.numberOfGuests
      );

      const isRoomAvailable = availabilityCheck.data.some(room => room.id === selectedRoom.id);
      if (!isRoomAvailable) {
        throw new Error('Selected room is no longer available for these dates');
      }

      // Create booking data
      const bookingData = {
        userId: user.id,
        roomId: selectedRoom.id,
        checkInDate: data.checkInDate,
        checkOutDate: data.checkOutDate,
        numberOfGuests: parseInt(data.numberOfGuests),
        specialRequests: data.specialRequests || '',
        totalPrice: stayDetails.totalPrice
      };

      const response = await bookingAPI.createBooking(bookingData);
      const bookingId = response.data.id;
      
      handleAPISuccess('Booking created successfully! Redirecting to payment...');
      
      // Redirect to payment page
      setTimeout(() => {
        navigate(`/payment/${bookingId}`, { replace: true });
      }, 1500);

    } catch (error) {
      handleAPIError(error, 'Failed to create booking');
    } finally {
      setBookingLoading(false);
    }
  };

  const validateDates = () => {
    if (!checkInDate || !checkOutDate) return true;
    
    const today = new Date();
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    
    today.setHours(0, 0, 0, 0);
    checkIn.setHours(0, 0, 0, 0);
    checkOut.setHours(0, 0, 0, 0);

    if (checkIn < today) {
      return 'Check-in date cannot be in the past';
    }
    
    if (checkOut <= checkIn) {
      return 'Check-out date must be after check-in date';
    }
    
    return true;
  };

  const getAmenityIcon = (amenity) => {
    const icons = {
      'WIFI': Wifi,
      'PARKING': Car,
      'AC': '❄️',
      'TV': '📺',
      'ROOM_SERVICE': Star,
    };
    return icons[amenity.toUpperCase()] || Star;
  };

  const stayDetails = calculateStayDetails();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => {
              if (step > 1) {
                setStep(step - 1);
              } else {
                navigate(-1);
              }
            }}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={20} className="mr-2" />
            {step > 1 ? 'Back' : 'Back to Rooms'}
          </button>
          
          <h1 className="text-3xl font-bold text-gray-900">Book Your Stay</h1>
          <p className="text-gray-600 mt-2">
            {step === 1 && 'Choose your perfect room'}
            {step === 2 && 'Enter your booking details'}
            {step === 3 && 'Confirm your reservation'}
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center">
            <div className={`flex items-center ${step >= 1 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step >= 1 ? 'bg-primary-600 text-white' : 'bg-gray-300 text-gray-600'
              }`}>
                1
              </div>
              <span className="ml-2 font-medium">Select Room</span>
            </div>
            
            <div className={`w-16 h-1 mx-4 ${step >= 2 ? 'bg-primary-600' : 'bg-gray-300'}`}></div>
            
            <div className={`flex items-center ${step >= 2 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step >= 2 ? 'bg-primary-600 text-white' : 'bg-gray-300 text-gray-600'
              }`}>
                2
              </div>
              <span className="ml-2 font-medium">Booking Details</span>
            </div>
            
            <div className={`w-16 h-1 mx-4 ${step >= 3 ? 'bg-primary-600' : 'bg-gray-300'}`}></div>
            
            <div className={`flex items-center ${step >= 3 ? 'text-primary-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step >= 3 ? 'bg-primary-600 text-white' : 'bg-gray-300 text-gray-600'
              }`}>
                3
              </div>
              <span className="ml-2 font-medium">Payment</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Step 1: Room Selection */}
            {step === 1 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-semibold text-gray-900">Available Rooms</h2>
                
                {availableRooms.length === 0 ? (
                  <div className="text-center py-12">
                    <Bed className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900">No rooms available</h3>
                    <p className="mt-2 text-gray-500">Please try different dates or contact us directly.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {availableRooms.map((room) => (
                      <div 
                        key={room.id} 
                        className={`bg-white rounded-lg shadow-md overflow-hidden cursor-pointer transition-all hover:shadow-lg ${
                          selectedRoom?.id === room.id ? 'ring-2 ring-primary-500' : ''
                        }`}
                        onClick={() => handleRoomSelect(room)}
                      >
                        <div className="h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                          <Bed className="text-gray-400" size={48} />
                        </div>
                        
                        <div className="p-6">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="text-xl font-semibold text-gray-900">
                                Room {room.roomNumber}
                              </h3>
                              <p className="text-gray-600">{room.type}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-primary-600">${room.price}</p>
                              <p className="text-sm text-gray-500">per night</p>
                            </div>
                          </div>
                          
                          <p className="text-gray-600 mb-4 line-clamp-2">
                            {room.description || 'Comfortable and well-appointed room'}
                          </p>
                          
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center text-gray-600">
                              <Users size={16} className="mr-2" />
                              <span className="text-sm">Max {room.maxOccupancy} guests</span>
                            </div>
                          </div>

                          {room.amenities && room.amenities.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-4">
                              {room.amenities.slice(0, 4).map((amenity, index) => {
                                const IconComponent = getAmenityIcon(amenity);
                                return (
                                  <span 
                                    key={index}
                                    className="flex items-center bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-600"
                                  >
                                    {typeof IconComponent === 'string' ? IconComponent : <IconComponent size={12} className="mr-1" />}
                                    {amenity}
                                  </span>
                                );
                              })}
                              {room.amenities.length > 4 && (
                                <span className="bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-600">
                                  +{room.amenities.length - 4} more
                                </span>
                              )}
                            </div>
                          )}
                          
                          <button className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 transition-colors">
                            Select This Room
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Booking Details Form */}
            {step === 2 && selectedRoom && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-2xl font-semibold text-gray-900 mb-6">Booking Details</h2>
                
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  {/* Guest Information */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Guest Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <User size={16} className="mr-2 text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                          <p className="text-sm text-gray-600">Primary Guest</p>
                        </div>
                      </div>
                      <div className="flex items-center">
                        <Mail size={16} className="mr-2 text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900">{user.email}</p>
                          <p className="text-sm text-gray-600">Email</p>
                        </div>
                      </div>
                      {user.phone && (
                        <div className="flex items-center">
                          <Phone size={16} className="mr-2 text-gray-400" />
                          <div>
                            <p className="font-medium text-gray-900">{user.phone}</p>
                            <p className="text-sm text-gray-600">Phone</p>
                          </div>
                        </div>
                      )}
                      {user.address && (
                        <div className="flex items-start">
                          <MapPin size={16} className="mr-2 text-gray-400 mt-1" />
                          <div>
                            <p className="font-medium text-gray-900">{user.address}</p>
                            <p className="text-sm text-gray-600">Address</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stay Details */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Stay Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <Calendar className="inline mr-1" size={16} />
                          Check-in Date *
                        </label>
                        <input
                          {...register('checkInDate', { 
                            required: 'Check-in date is required',
                            validate: validateDates
                          })}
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
                          Check-out Date *
                        </label>
                        <input
                          {...register('checkOutDate', { 
                            required: 'Check-out date is required',
                            validate: validateDates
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
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Users className="inline mr-1" size={16} />
                      Number of Guests *
                    </label>
                    <select
                      {...register('numberOfGuests', { 
                        required: 'Number of guests is required',
                        validate: (value) => {
                          const num = parseInt(value);
                          if (num > selectedRoom.maxOccupancy) {
                            return `Maximum ${selectedRoom.maxOccupancy} guests allowed for this room`;
                          }
                          return true;
                        }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    >
                      {Array.from({ length: selectedRoom.maxOccupancy }, (_, i) => i + 1).map(num => (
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
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Any special requirements, preferences, or requests..."
                    />
                  </div>

                  {/* Form Actions */}
                  <div className="flex space-x-4 pt-6">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                    >
                      Change Room
                    </button>
                    <button
                      type="submit"
                      disabled={bookingLoading || !stayDetails}
                      className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center"
                    >
                      {bookingLoading ? (
                        <>
                          <LoadingSpinner size="small" className="mr-2" />
                          Creating Booking...
                        </>
                      ) : (
                        <>
                          <CheckCircle size={18} className="mr-2" />
                          Confirm Booking
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Sidebar - Booking Summary */}
          {selectedRoom && (
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Booking Summary</h3>
                
                {/* Selected Room */}
                <div className="border-b pb-4 mb-4">
                  <h4 className="font-medium text-gray-900">Room {selectedRoom.roomNumber}</h4>
                  <p className="text-gray-600">{selectedRoom.type}</p>
                  <p className="text-sm text-gray-500 mt-1">{selectedRoom.description}</p>
                  <div className="flex items-center mt-2">
                    <Users size={14} className="mr-1 text-gray-400" />
                    <span className="text-sm text-gray-600">Max {selectedRoom.maxOccupancy} guests</span>
                  </div>
                </div>

                {/* Stay Details */}
                {stayDetails && (
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Check-in:</span>
                      <span className="font-medium">{stayDetails.checkIn.toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Check-out:</span>
                      <span className="font-medium">{stayDetails.checkOut.toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Guests:</span>
                      <span className="font-medium">{numberOfGuests}</span>
                    </div>
                    <div className="flex justify-between text-sm border-t pt-3">
                      <span className="text-gray-600">
                        ${selectedRoom.price} × {stayDetails.nights} night{stayDetails.nights > 1 ? 's' : ''}
                      </span>
                      <span className="font-medium">${stayDetails.totalPrice}</span>
                    </div>
                  </div>
                )}

                {/* Price Display */}
                <div className="border-t mt-4 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-gray-900">Total</span>
                    <span className="text-2xl font-bold text-primary-600">
                      {stayDetails ? `$${stayDetails.totalPrice}` : `$${selectedRoom.price}/night`}
                    </span>
                  </div>
                  {!stayDetails && (
                    <p className="text-sm text-gray-500 mt-1">
                      Select dates to see total price
                    </p>
                  )}
                </div>

                {/* Important Information */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                  <div className="flex items-start">
                    <AlertCircle className="text-blue-600 mr-2 mt-0.5" size={16} />
                    <div className="text-sm text-blue-800">
                      <p className="font-medium mb-1">Important Notes:</p>
                      <ul className="space-y-1">
                        <li>• Check-in: 3:00 PM</li>
                        <li>• Check-out: 11:00 AM</li>
                        <li>• Free cancellation 24h before check-in</li>
                        <li>• Payment required to confirm booking</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="mt-4 text-sm text-gray-600">
                  <p className="font-medium mb-1">Need help?</p>
                  <p>Call us: +1 (555) 123-4567</p>
                  <p>Email: support@hotelms.com</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingPage;
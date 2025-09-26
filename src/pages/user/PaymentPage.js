import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI, paymentAPI, handleAPIError, handleAPISuccess } from '../../services/api';
import { useForm } from 'react-hook-form';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { 
  ArrowLeft, CheckCircle, CreditCard, DollarSign, Smartphone, 
  Building2, Receipt, AlertCircle, Clock, User, Calendar, Bed
} from 'lucide-react';
import toast from 'react-hot-toast';

const PaymentPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user, canAccess } = useAuth();
  
  // States
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState('CREDIT_CARD');
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [availableMethods, setAvailableMethods] = useState([]);

  // Form handling
  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm();
  const cashReceived = watch('cashReceived');

  useEffect(() => {
    if (bookingId) {
      initializePayment();
    }
  }, [bookingId]);

  const initializePayment = async () => {
    try {
      setLoading(true);
      
      // Backend APIs වලින් data load කරන්න
      const [bookingRes, configRes, methodsRes] = await Promise.all([
        bookingAPI.getBookingById(bookingId),
        paymentAPI.getPaymentConfig().catch(() => ({ data: {} })),
        paymentAPI.getAvailablePaymentMethods().catch(() => ({ data: ['CREDIT_CARD', 'DEBIT_CARD'] }))
      ]);
      
      setBooking(bookingRes.data);
      setPaymentConfig(configRes.data);
      setAvailableMethods(methodsRes.data);
      
      // Check කරන්න payment කලින් complete වෙලා තියේද කියලා
      try {
        const paymentsRes = await paymentAPI.getPaymentsByBooking(bookingId);
        const completedPayment = paymentsRes.data?.find(p => p.status === 'COMPLETED');
        if (completedPayment) {
          setPaymentComplete(true);
          setPaymentData(completedPayment);
        }
      } catch (error) {
        // No payments found - එක normal
      }
      
    } catch (error) {
      handleAPIError(error, 'Failed to load booking details');
      navigate('/booking-history');
    } finally {
      setLoading(false);
    }
  };

  // Payment method definitions - backend එකේ methods වලට match කරන්න
  const paymentMethods = [
    {
      id: 'CREDIT_CARD',
      name: 'Credit Card',
      icon: CreditCard,
      description: 'Visa, Mastercard, Amex',
      available: true
    },
    {
      id: 'DEBIT_CARD', 
      name: 'Debit Card',
      icon: CreditCard,
      description: 'Pay with debit card',
      available: true
    },
    {
      id: 'STRIPE',
      name: 'Stripe Payment',
      icon: CreditCard,
      description: 'Secure online payment',
      available: true
    },
    {
      id: 'CASH',
      name: 'Cash Payment',
      icon: DollarSign,
      description: 'Pay at reception',
      available: canAccess && (user?.role === 'CASHIER' || user?.role === 'ADMIN'),
      requiresAuth: true
    },
    {
      id: 'MOBILE_PAYMENT',
      name: 'Mobile Payment', 
      icon: Smartphone,
      description: 'bKash, Nagad, etc.',
      available: true
    },
    {
      id: 'BANK_TRANSFER',
      name: 'Bank Transfer',
      icon: Building2, 
      description: 'Direct bank transfer',
      available: true
    },
    {
      id: 'PAYPAL',
      name: 'PayPal',
      icon: CreditCard,
      description: 'Pay with PayPal',
      available: true
    }
  ];

  const calculateChange = () => {
    if (selectedMethod === 'CASH' && cashReceived && booking) {
      const change = parseFloat(cashReceived) - booking.totalPrice;
      return change > 0 ? change.toFixed(2) : '0.00';
    }
    return '0.00';
  };

  const onSubmit = async (data) => {
    setPaymentLoading(true);
    try {
      // Backend PaymentRequestDto structure අනුව data prepare කරන්න
      const paymentData = {
        bookingId: parseInt(bookingId),
        amount: booking.totalPrice,
        currency: 'USD',
        paymentMethod: selectedMethod,
        receiptEmail: user.email,
        ...data // form data include කරන්න
      };

      let response;
      // Add this function to handle payment success and booking confirmation
const handlePaymentSuccess = async (paymentResponse) => {
  try {
    // Update booking status to confirmed
    await bookingAPI.confirmBooking(bookingId, {
      paymentId: paymentResponse.id,
      paymentMethod: selectedMethod,
      transactionId: paymentResponse.transactionId
    });
    
    // Refresh booking data
    const updatedBooking = await bookingAPI.getBookingWithPaymentStatus(bookingId);
    setBooking(updatedBooking);
    
    setPaymentComplete(true);
    setPaymentData(paymentResponse);
    
    handleAPISuccess(`Payment processed successfully and booking confirmed!`);
    
  } catch (error) {
    console.error('Error confirming booking after payment:', error);
    // Payment was successful but booking confirmation failed
    handleAPISuccess('Payment successful! However, there was an issue confirming your booking. Please contact support.');
  }
};

// Update the onSubmit function to use handlePaymentSuccess
const onSubmit = async (data) => {
  setPaymentLoading(true);
  try {
    const paymentData = {
      bookingId: parseInt(bookingId),
      amount: booking.totalPrice,
      currency: 'USD',
      paymentMethod: selectedMethod,
      receiptEmail: user.email,
      ...data
    };

    let response;
    
    switch (selectedMethod) {
      case 'CASH':
        response = await paymentAPI.processCashPayment(paymentData);
        break;
      case 'STRIPE':
        response = await paymentAPI.createPaymentIntent(paymentData);
        break;
      // ... other payment methods
      default:
        response = await paymentAPI.processPayment(paymentData);
    }

    await handlePaymentSuccess(response.data);
    
  } catch (error) {
    handleAPIError(error, 'Payment processing failed');
  } finally {
    setPaymentLoading(false);
  }
};
      
      // Backend API endpoints වලට match කරන්න
      switch (selectedMethod) {
        case 'CASH':
          response = await paymentAPI.processCashPayment(paymentData);
          break;
        case 'STRIPE':
          response = await paymentAPI.createPaymentIntent(paymentData);
          // Stripe payment intent created - frontend එකේ confirm කරන්න පුළුවන්
          break;
        case 'MOBILE_PAYMENT':
          response = await paymentAPI.processMobilePayment(paymentData);
          break;
        case 'BANK_TRANSFER':
          response = await paymentAPI.processBankTransfer(paymentData);
          break;
        case 'CREDIT_CARD':
        case 'DEBIT_CARD':
          response = await paymentAPI.processCardPayment(paymentData);
          break;
        default:
          response = await paymentAPI.processPayment(paymentData);
      }

      // Payment success
      setPaymentData(response.data);
      setPaymentComplete(true);
      handleAPISuccess(`Payment processed successfully with ${selectedMethod}`);
      
    } catch (error) {
      handleAPIError(error, 'Payment processing failed');
    } finally {
      setPaymentLoading(false);
    }
  };

  const renderPaymentForm = () => {
    switch (selectedMethod) {
      case 'CASH':
        return (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertCircle className="text-blue-600 mr-2" size={20} />
                <p className="text-blue-800 font-medium">Cash Payment at Reception</p>
              </div>
              <p className="text-blue-700 text-sm mt-2">
                Amount Due: <strong>${booking?.totalPrice}</strong>
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cash Received *
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-3 text-gray-400" size={16} />
                <input
                  {...register('cashReceived', {
                    required: 'Cash received amount is required',
                    min: { value: booking?.totalPrice, message: `Amount must be at least $${booking?.totalPrice}` }
                  })}
                  type="number"
                  step="0.01"
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  placeholder={booking?.totalPrice?.toString()}
                />
              </div>
              {errors.cashReceived && (
                <p className="mt-1 text-sm text-red-600">{errors.cashReceived.message}</p>
              )}
            </div>

            {cashReceived && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-green-800 font-medium">
                  Change to return: <strong>${calculateChange()}</strong>
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Cashier Name *
              </label>
              <input
                {...register('cashierName', { required: 'Cashier name is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                defaultValue={`${user.firstName} ${user.lastName}`}
              />
              {errors.cashierName && (
                <p className="mt-1 text-sm text-red-600">{errors.cashierName.message}</p>
              )}
            </div>
          </div>
        );

      case 'CREDIT_CARD':
      case 'DEBIT_CARD':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Card Holder Name *
              </label>
              <input
                {...register('cardHolderName', { required: 'Card holder name is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder="John Doe"
              />
              {errors.cardHolderName && (
                <p className="mt-1 text-sm text-red-600">{errors.cardHolderName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last 4 Digits *
                </label>
                <input
                  {...register('cardLastFourDigits', { 
                    required: 'Last 4 digits required',
                    pattern: { value: /^\d{4}$/, message: 'Must be 4 digits' }
                  })}
                  type="text"
                  maxLength="4"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  placeholder="1234"
                />
                {errors.cardLastFourDigits && (
                  <p className="mt-1 text-sm text-red-600">{errors.cardLastFourDigits.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Card Type *
                </label>
                <select
                  {...register('cardType', { required: 'Card type is required' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="">Select type</option>
                  <option value="VISA">Visa</option>
                  <option value="MASTERCARD">Mastercard</option>
                  <option value="AMEX">American Express</option>
                </select>
                {errors.cardType && (
                  <p className="mt-1 text-sm text-red-600">{errors.cardType.message}</p>
                )}
              </div>
            </div>
          </div>
        );

      case 'MOBILE_PAYMENT':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mobile Number *
              </label>
              <input
                {...register('mobileNumber', { required: 'Mobile number is required' })}
                type="tel"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder="+94 71 123 4567"
              />
              {errors.mobileNumber && (
                <p className="mt-1 text-sm text-red-600">{errors.mobileNumber.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Provider *
              </label>
              <select
                {...register('mobilePaymentProvider', { required: 'Provider is required' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              >
                <option value="">Select provider</option>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Rocket">Rocket</option>
                <option value="Dialog eZ Cash">Dialog eZ Cash</option>
                <option value="Mobitel mCash">Mobitel mCash</option>
              </select>
              {errors.mobilePaymentProvider && (
                <p className="mt-1 text-sm text-red-600">{errors.mobilePaymentProvider.message}</p>
              )}
            </div>
          </div>
        );

      case 'BANK_TRANSFER':
        return (
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center">
                <Clock className="text-yellow-600 mr-2" size={20} />
                <p className="text-yellow-800 font-medium">Bank Transfer Details</p>
              </div>
              <p className="text-yellow-700 text-sm mt-2">
                Transfer will be marked as "Awaiting Confirmation" until verified.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bank Name *
              </label>
              <input
                {...register('bankName', { required: 'Bank name is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder="Bank of Ceylon"
              />
              {errors.bankName && (
                <p className="mt-1 text-sm text-red-600">{errors.bankName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Account Number *
              </label>
              <input
                {...register('accountNumber', { required: 'Account number is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder="1234567890"
              />
              {errors.accountNumber && (
                <p className="mt-1 text-sm text-red-600">{errors.accountNumber.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reference Number (Optional)
              </label>
              <input
                {...register('referenceNumber')}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder="Transaction reference"
              />
            </div>
          </div>
        );

      case 'STRIPE':
        return (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center">
              <CreditCard className="text-blue-600 mr-2" size={20} />
              <p className="text-blue-800 font-medium">Secure Online Payment</p>
            </div>
            <p className="text-blue-700 text-sm mt-2">
              You will be redirected to complete payment securely with Stripe.
            </p>
          </div>
        );

      case 'PAYPAL':
        return (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center">
              <CreditCard className="text-blue-600 mr-2" size={20} />
              <p className="text-blue-800 font-medium">PayPal Payment</p>
            </div>
            <p className="text-blue-700 text-sm mt-2">
              You will be redirected to PayPal to complete payment.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  // Payment success view
  if (paymentComplete && paymentData) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-6">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              Payment Successful!
            </h1>
            
            <p className="text-gray-600 mb-6">
              Your payment has been processed successfully. 
              You will receive a confirmation email shortly.
            </p>

            {/* Payment Summary */}
            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <div className="grid grid-cols-1 gap-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Payment ID:</span>
                  <span className="font-medium">#{paymentData.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Amount Paid:</span>
                  <span className="font-bold text-green-600">
                    ${paymentData.amount}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Payment Method:</span>
                  <span className="font-medium">{paymentData.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    {paymentData.status}
                  </span>
                </div>
                {paymentData.transactionId && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transaction ID:</span>
                    <span className="font-medium">{paymentData.transactionId}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Booking Summary */}
            <div className="border-t pt-6 mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Booking Summary</h3>
              <div className="grid grid-cols-1 gap-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Booking ID:</span>
                  <span className="font-medium">#{booking?.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Room:</span>
                  <span className="font-medium">
                    {booking?.room?.roomNumber} ({booking?.room?.type})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Dates:</span>
                  <span className="font-medium">
                    {new Date(booking?.checkInDate).toLocaleDateString()} - {new Date(booking?.checkOutDate).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Guests:</span>
                  <span className="font-medium">{booking?.numberOfGuests}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => navigate('/booking-history')}
                className="flex-1 bg-primary-600 text-white py-3 px-6 rounded-md hover:bg-primary-700"
              >
                View My Bookings
              </button>
              <button
                onClick={() => navigate('/rooms')}
                className="flex-1 border border-gray-300 text-gray-700 py-3 px-6 rounded-md hover:bg-gray-50"
              >
                Book Another Stay
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Booking Not Found</h2>
          <button
            onClick={() => navigate('/booking-history')}
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700"
          >
            Back to Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={20} className="mr-2" />
            Back
          </button>
          
          <h1 className="text-3xl font-bold text-gray-900">Complete Payment</h1>
          <p className="text-gray-600 mt-2">
            Secure payment for your hotel reservation
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Booking Summary Card */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <Bed className="mr-2" size={20} />
              Booking Summary
            </h2>
            
            {/* Room Details */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {booking.room?.type || 'Room'}
                  </h3>
                  <p className="text-gray-600">Room {booking.room?.roomNumber}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-primary-600">
                    ${booking.room?.price}/night
                  </p>
                </div>
              </div>
              
              {booking.room?.description && (
                <p className="text-sm text-gray-600 mb-4">
                  {booking.room.description}
                </p>
              )}

              {booking.room?.amenities && booking.room.amenities.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {booking.room.amenities.map((amenity, index) => (
                    <span
                      key={index}
                      className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Stay Details */}
            <div className="border-t pt-6 mb-6">
              <h4 className="font-medium text-gray-900 mb-4 flex items-center">
                <Calendar className="mr-2" size={16} />
                Stay Details
              </h4>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Check-in:</span>
                  <span className="font-medium">
                    {new Date(booking.checkInDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Check-out:</span>
                  <span className="font-medium">
                    {new Date(booking.checkOutDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Guests:</span>
                  <span className="font-medium">{booking.numberOfGuests}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Nights:</span>
                  <span className="font-medium">
                    {Math.ceil((new Date(booking.checkOutDate) - new Date(booking.checkInDate)) / (1000 * 60 * 60 * 24))}
                  </span>
                </div>
              </div>
            </div>

            {/* Special Requests */}
            {booking.specialRequests && (
              <div className="border-t pt-6 mb-6">
                <h4 className="font-medium text-gray-900 mb-2">Special Requests</h4>
                <p className="text-gray-600 text-sm bg-gray-50 p-3 rounded-md">
                  {booking.specialRequests}
                </p>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="border-t pt-6">
              <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
                <DollarSign className="mr-2" size={16} />
                Price Breakdown
              </h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    ${booking.room?.price} × {Math.ceil((new Date(booking.checkOutDate) - new Date(booking.checkInDate)) / (1000 * 60 * 60 * 24))} nights
                  </span>
                  <span className="text-gray-900">${booking.totalPrice}</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between font-bold text-lg">
                    <span className="text-gray-900">Total Amount</span>
                    <span className="text-primary-600">${booking.totalPrice}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Form Card */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
                <Receipt className="mr-2" size={20} />
                Payment Details
              </h3>
              <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="text-primary-700 font-medium">Amount to Pay:</span>
                  <span className="text-xl font-bold text-primary-600">
                    ${booking.totalPrice}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method Selection */}
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-900 mb-4">Select Payment Method</h4>
              <div className="grid grid-cols-1 gap-3">
                {paymentMethods
                  .filter(method => method.available && availableMethods.includes(method.id))
                  .map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethod(method.id)}
                      className={`p-4 border rounded-lg text-left transition-all ${
                        selectedMethod === method.id
                          ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                          : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <method.icon className="text-primary-600 mr-3" size={24} />
                          <div>
                            <h5 className="font-medium text-gray-900">{method.name}</h5>
                            <p className="text-sm text-gray-500">{method.description}</p>
                          </div>
                        </div>
                        {selectedMethod === method.id && (
                          <CheckCircle className="text-primary-600" size={20} />
                        )}
                      </div>
                    </button>
                  ))}
              </div>
            </div>

            {/* Payment Form */}
            <form onSubmit={handleSubmit(onSubmit)}>
              {renderPaymentForm()}

              <div className="mt-8">
                <button
                  type="submit"
                  disabled={paymentLoading}
                  className="w-full bg-primary-600 text-white py-3 px-6 rounded-md hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center"
                >
                  {paymentLoading ? (
                    <>
                      <LoadingSpinner size="small" className="mr-2" />
                      Processing Payment...
                    </>
                  ) : (
                    <>
                      <DollarSign size={18} className="mr-2" />
                      Pay Now ${booking.totalPrice}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
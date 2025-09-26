// pages/user/PaymentSuccessPage.js - Complete Payment Success Page
import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { bookingAPI, paymentAPI, handleAPIError, handleAPISuccess } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { 
  CheckCircle, Download, Mail, Phone, Calendar, 
  Bed, Users, DollarSign, Home, FileText, Star,
  MapPin, Clock, CreditCard, Eye, AlertCircle,
  Printer, Share2, Copy, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';

const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [receiptDownloading, setReceiptDownloading] = useState(false);

  const bookingId = searchParams.get('bookingId');
  const paymentId = searchParams.get('paymentId');
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (bookingId || paymentId || sessionId) {
      fetchPaymentDetails();
    } else {
      setError('Invalid payment confirmation link');
      setLoading(false);
    }
  }, [bookingId, paymentId, sessionId]);

  const fetchPaymentDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let bookingData = null;
      let paymentData = null;

      if (bookingId && paymentId) {
        // Direct booking and payment IDs
        const [bookingRes, paymentRes] = await Promise.all([
          bookingAPI.getBookingById(bookingId),
          paymentAPI.getPaymentById(paymentId)
        ]);
        
        bookingData = bookingRes.data;
        paymentData = paymentRes.data;
      } else if (sessionId) {
        // Stripe session ID - get payment details from backend
        const sessionRes = await paymentAPI.getPaymentBySessionId(sessionId);
        paymentData = sessionRes.data;
        
        if (paymentData?.bookingId) {
          const bookingRes = await bookingAPI.getBookingById(paymentData.bookingId);
          bookingData = bookingRes.data;
        }
      } else if (paymentId) {
        // Only payment ID available
        const paymentRes = await paymentAPI.getPaymentById(paymentId);
        paymentData = paymentRes.data;
        
        if (paymentData?.bookingId) {
          const bookingRes = await bookingAPI.getBookingById(paymentData.bookingId);
          bookingData = bookingRes.data;
        }
      }
      
      if (!paymentData) {
        throw new Error('Payment details not found');
      }
      
      setBooking(bookingData);
      setPayment(paymentData);
      
      // Mark payment as successful if it's still processing
      if (paymentData.status === 'PROCESSING') {
        try {
          await paymentAPI.confirmPayment(paymentData.id);
          paymentData.status = 'COMPLETED';
          setPayment(paymentData);
        } catch (confirmError) {
          console.warn('Could not confirm payment status:', confirmError);
        }
      }
      
    } catch (error) {
      console.error('Error fetching payment details:', error);
      setError(error.message || 'Failed to load payment details');
      handleAPIError(error, 'Failed to load payment confirmation');
    } finally {
      setLoading(false);
    }
  };

  const downloadReceipt = async () => {
    if (!payment?.id) return;
    
    try {
      setReceiptDownloading(true);
      const response = await paymentAPI.generateReceipt(payment.id);
      
      // Create blob and download
      const blob = new Blob([response.data], { 
        type: response.headers['content-type'] || 'application/pdf' 
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt_${payment.id}_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Receipt downloaded successfully');
    } catch (error) {
      handleAPIError(error, 'Failed to download receipt');
    } finally {
      setReceiptDownloading(false);
    }
  };

  const printReceipt = () => {
    window.print();
  };

  const shareReceipt = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Hotel Booking Confirmation',
          text: `Booking confirmation #HMS-${booking?.id}`,
          url: window.location.href
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          fallbackShare();
        }
      }
    } else {
      fallbackShare();
    }
  };

  const fallbackShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      toast.success('Confirmation link copied to clipboard');
    }).catch(() => {
      toast.error('Failed to copy link');
    });
  };

  const calculateNights = (checkIn, checkOut) => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPaymentStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED':
      case 'SUCCESSFUL':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'PENDING':
      case 'PROCESSING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'FAILED':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPaymentMethodIcon = (method) => {
    switch (method?.toUpperCase()) {
      case 'CREDIT_CARD':
      case 'DEBIT_CARD':
      case 'STRIPE':
        return <CreditCard size={16} />;
      case 'CASH':
        return <DollarSign size={16} />;
      default:
        return <CreditCard size={16} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-lg text-gray-600">Loading payment confirmation...</p>
          <p className="mt-2 text-sm text-gray-500">Please wait while we verify your payment</p>
        </div>
      </div>
    );
  }

  if (error || !payment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center p-6">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-6">
            <AlertCircle className="h-8 w-8 text-red-600" />
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Payment Confirmation Error
          </h1>
          <p className="text-gray-600 mb-6">
            {error || 'Unable to find payment details. Please check your confirmation email or contact support.'}
          </p>
          
          <div className="space-y-3">
            <button
              onClick={() => fetchPaymentDetails()}
              className="w-full bg-primary-600 text-white px-6 py-3 rounded-md hover:bg-primary-700 flex items-center justify-center"
            >
              <RefreshCw size={18} className="mr-2" />
              Try Again
            </button>
            <button
              onClick={() => navigate('/booking-history')}
              className="w-full border border-gray-300 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-50"
            >
              View My Bookings
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full text-primary-600 px-6 py-3 rounded-md hover:bg-primary-50"
            >
              Go to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Success Header */}
        <div className="text-center mb-8 print:mb-6">
          <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-green-100 mb-6">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
          
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            Payment Successful!
          </h1>
          <p className="text-lg text-gray-600 mb-2">
            Your booking has been confirmed and payment processed successfully.
          </p>
          <p className="text-sm text-gray-500">
            Confirmation number: <span className="font-semibold">HMS-{booking?.id || payment.id}</span>
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Payment & Booking Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Payment Confirmation Card */}
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
                <div className="flex items-center justify-between text-white">
                  <div>
                    <h2 className="text-xl font-semibold">Payment Confirmed</h2>
                    <p className="text-green-100">Transaction completed successfully</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold">{formatCurrency(payment.amount)}</p>
                    <p className="text-sm text-green-100">Paid via {payment.method}</p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">Payment Details</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Payment ID:</span>
                        <span className="font-medium">#{payment.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Method:</span>
                        <div className="flex items-center">
                          {getPaymentMethodIcon(payment.method)}
                          <span className="font-medium ml-1">{payment.method}</span>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Status:</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getPaymentStatusColor(payment.status)}`}>
                          {payment.status}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Date & Time:</span>
                        <div className="text-right">
                          <div className="font-medium">{formatDate(payment.paymentDate)}</div>
                          <div className="text-xs text-gray-500">{formatTime(payment.paymentDate)}</div>
                        </div>
                      </div>
                      {payment.transactionId && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Transaction ID:</span>
                          <span className="font-mono text-xs font-medium">{payment.transactionId}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {booking && (
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-3">Booking Summary</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Booking ID:</span>
                          <span className="font-medium">#{booking.id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Room:</span>
                          <span className="font-medium">{booking.room?.roomNumber} - {booking.room?.type}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Check-in:</span>
                          <span className="font-medium">{formatDate(booking.checkInDate)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Check-out:</span>
                          <span className="font-medium">{formatDate(booking.checkOutDate)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Guests:</span>
                          <span className="font-medium">{booking.numberOfGuests} guest{booking.numberOfGuests > 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Nights:</span>
                          <span className="font-medium">{calculateNights(booking.checkInDate, booking.checkOutDate)}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Guest Information */}
            {booking?.user && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Users size={20} className="mr-2 text-primary-600" />
                  Guest Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <Users className="text-gray-400 mr-3" size={16} />
                      <div>
                        <p className="text-sm text-gray-600">Primary Guest</p>
                        <p className="font-medium">{booking.user.firstName} {booking.user.lastName}</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Mail className="text-gray-400 mr-3" size={16} />
                      <div>
                        <p className="text-sm text-gray-600">Email</p>
                        <p className="font-medium">{booking.user.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {booking.user.phone && (
                      <div className="flex items-center">
                        <Phone className="text-gray-400 mr-3" size={16} />
                        <div>
                          <p className="text-sm text-gray-600">Phone</p>
                          <p className="font-medium">{booking.user.phone}</p>
                        </div>
                      </div>
                    )}
                    {booking.user.address && (
                      <div className="flex items-start">
                        <MapPin className="text-gray-400 mr-3 mt-1" size={16} />
                        <div>
                          <p className="text-sm text-gray-600">Address</p>
                          <p className="font-medium">{booking.user.address}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Special Requests */}
            {booking?.specialRequests && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                  <FileText size={20} className="mr-2 text-primary-600" />
                  Special Requests
                </h3>
                <p className="text-gray-700 bg-gray-50 p-4 rounded-lg italic">
                  "{booking.specialRequests}"
                </p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={downloadReceipt}
                  disabled={receiptDownloading}
                  className="w-full bg-green-600 text-white px-4 py-3 rounded-md hover:bg-green-700 disabled:opacity-50 flex items-center justify-center transition-colors"
                >
                  {receiptDownloading ? (
                    <>
                      <LoadingSpinner size="small" />
                      <span className="ml-2">Generating...</span>
                    </>
                  ) : (
                    <>
                      <Download size={18} className="mr-2" />
                      Download Receipt
                    </>
                  )}
                </button>

                <button
                  onClick={printReceipt}
                  className="w-full border border-gray-300 text-gray-700 px-4 py-3 rounded-md hover:bg-gray-50 flex items-center justify-center transition-colors print:hidden"
                >
                  <Printer size={18} className="mr-2" />
                  Print Confirmation
                </button>

                <button
                  onClick={shareReceipt}
                  className="w-full border border-gray-300 text-gray-700 px-4 py-3 rounded-md hover:bg-gray-50 flex items-center justify-center transition-colors"
                >
                  <Share2 size={18} className="mr-2" />
                  Share Confirmation
                </button>
              </div>
            </div>

            {/* Navigation */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">What's Next?</h3>
              <div className="space-y-3">
                <Link
                  to="/booking-history"
                  className="w-full bg-primary-600 text-white px-4 py-3 rounded-md hover:bg-primary-700 flex items-center justify-center transition-colors"
                >
                  <FileText size={18} className="mr-2" />
                  View My Bookings
                </Link>

                <Link
                  to="/rooms"
                  className="w-full border border-primary-600 text-primary-600 px-4 py-3 rounded-md hover:bg-primary-50 flex items-center justify-center transition-colors"
                >
                  <Bed size={18} className="mr-2" />
                  Book Another Stay
                </Link>

                <Link
                  to="/"
                  className="w-full border border-gray-300 text-gray-700 px-4 py-3 rounded-md hover:bg-gray-50 flex items-center justify-center transition-colors"
                >
                  <Home size={18} className="mr-2" />
                  Back to Home
                </Link>
              </div>
            </div>

            {/* Important Information */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center">
                <Clock size={20} className="mr-2" />
                Important Information
              </h3>
              <div className="space-y-3 text-sm text-blue-800">
                <div>
                  <p className="font-medium">Check-in Time</p>
                  <p>3:00 PM onwards</p>
                </div>
                <div>
                  <p className="font-medium">Check-out Time</p>
                  <p>11:00 AM</p>
                </div>
                <div>
                  <p className="font-medium">Cancellation Policy</p>
                  <p>Free cancellation up to 24 hours before check-in</p>
                </div>
                <div>
                  <p className="font-medium">Contact Information</p>
                  <p>📞 +1 (555) 123-4567</p>
                  <p>📧 support@hotelms.com</p>
                </div>
              </div>
            </div>

            {/* Review Prompt */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
              <Star className="mx-auto h-8 w-8 text-yellow-500 mb-3" />
              <h3 className="text-lg font-semibold text-yellow-900 mb-2">
                Rate Your Experience
              </h3>
              <p className="text-yellow-800 text-sm mb-4">
                Help other guests by sharing your booking experience
              </p>
              <button className="bg-yellow-500 text-yellow-900 px-6 py-2 rounded-md hover:bg-yellow-600 transition-colors font-medium">
                Leave a Review
              </button>
            </div>
          </div>
        </div>

        {/* Footer Message */}
        <div className="mt-12 text-center bg-white rounded-lg shadow-md p-8 print:hidden">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Thank You for Choosing HotelMS!</h3>
          <p className="text-gray-600 max-w-2xl mx-auto">
            We're excited to host you! A confirmation email has been sent to your email address with all the details. 
            If you have any questions or need assistance, please don't hesitate to contact our 24/7 support team.
          </p>
          <div className="mt-6 flex justify-center space-x-4">
            <div className="flex items-center text-sm text-gray-500">
              <CheckCircle size={16} className="mr-1 text-green-500" />
              Instant Confirmation
            </div>
            <div className="flex items-center text-sm text-gray-500">
              <CheckCircle size={16} className="mr-1 text-green-500" />
              Secure Payment
            </div>
            <div className="flex items-center text-sm text-gray-500">
              <CheckCircle size={16} className="mr-1 text-green-500" />
              24/7 Support
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccessPage;
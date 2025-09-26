// components/payments/PaymentSystem.js - Complete Payment System
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { paymentAPI, handleAPIError, handleAPISuccess } from '../../services/api';
import { useForm } from 'react-hook-form';
import LoadingSpinner from '../common/LoadingSpinner';
import { 
  CreditCard, DollarSign, Smartphone, Building2, 
  Receipt, CheckCircle, AlertCircle, Clock
} from 'lucide-react';

const PaymentSystem = ({ booking, onPaymentSuccess }) => {
  const { user, canAccess } = useAuth();
  const [selectedMethod, setSelectedMethod] = useState('CREDIT_CARD');
  const [loading, setLoading] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [clientSecret, setClientSecret] = useState(null);
  
  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm();
  const cashReceived = watch('cashReceived');

  useEffect(() => {
    fetchPaymentConfig();
  }, []);

  const fetchPaymentConfig = async () => {
    try {
      const response = await paymentAPI.getPaymentConfig();
      setPaymentConfig(response.data);
    } catch (error) {
      console.error('Failed to fetch payment config:', error);
    }
  };

  const paymentMethods = [
    {
      id: 'CREDIT_CARD',
      name: 'Credit Card',
      icon: CreditCard,
      description: 'Visa, Mastercard, Amex',
      available: true,
      requiresAuth: false
    },
    {
      id: 'DEBIT_CARD',
      name: 'Debit Card',
      icon: CreditCard,
      description: 'Pay with debit card',
      available: true,
      requiresAuth: false
    },
    {
      id: 'CASH',
      name: 'Cash Payment',
      icon: DollarSign,
      description: 'Pay with cash at reception',
      available: canAccess('PROCESS_CASH_PAYMENTS'),
      requiresAuth: true,
      roles: ['CASHIER', 'ADMIN']
    },
    {
      id: 'STRIPE',
      name: 'Online Payment',
      icon: CreditCard,
      description: 'Secure online payment',
      available: true,
      requiresAuth: false
    },
    {
      id: 'MOBILE_PAYMENT',
      name: 'Mobile Payment',
      icon: Smartphone,
      description: 'bKash, Nagad, etc.',
      available: true,
      requiresAuth: false
    },
    {
      id: 'BANK_TRANSFER',
      name: 'Bank Transfer',
      icon: Building2,
      description: 'Direct bank transfer',
      available: true,
      requiresAuth: false
    }
  ];

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const paymentData = {
        bookingId: booking.id,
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
          if (response.data.clientSecret) {
            setClientSecret(response.data.clientSecret);
            // Initialize Stripe payment
            await handleStripePayment(response.data.clientSecret);
          }
          break;
        case 'MOBILE_PAYMENT':
          response = await paymentAPI.processMobilePayment(paymentData);
          break;
        case 'BANK_TRANSFER':
          response = await paymentAPI.processBankTransfer(paymentData);
          break;
        default:
          response = await paymentAPI.processPayment(paymentData);
      }

      handleAPISuccess(`Payment processed successfully with ${selectedMethod}`);
      if (onPaymentSuccess) {
        onPaymentSuccess(response.data);
      }
      
    } catch (error) {
      handleAPIError(error, 'Payment processing failed');
    } finally {
      setLoading(false);
    }
  };

  const handleStripePayment = async (clientSecret) => {
    // This would integrate with Stripe Elements
    // For now, we'll simulate the process
    try {
      const confirmResponse = await paymentAPI.confirmPayment(clientSecret.split('_secret_')[0]);
      handleAPISuccess('Stripe payment confirmed');
      return confirmResponse;
    } catch (error) {
      throw new Error('Stripe payment failed');
    }
  };

  const calculateChange = () => {
    if (selectedMethod === 'CASH' && cashReceived) {
      const change = parseFloat(cashReceived) - booking.totalPrice;
      return change > 0 ? change.toFixed(2) : 0;
    }
    return 0;
  };

  const renderPaymentForm = () => {
    switch (selectedMethod) {
      case 'CASH':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount Due: ${booking.totalPrice}
              </label>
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
                    min: { value: booking.totalPrice, message: 'Amount must be at least the total price' }
                  })}
                  type="number"
                  step="0.01"
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  placeholder="0.00"
                />
              </div>
              {errors.cashReceived && (
                <p className="mt-1 text-sm text-red-600">{errors.cashReceived.message}</p>
              )}
            </div>
            {cashReceived && (
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-sm text-green-800">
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
                placeholder="Enter cashier name"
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
                placeholder="Enter cardholder name"
              />
              {errors.cardHolderName && (
                <p className="mt-1 text-sm text-red-600">{errors.cardHolderName.message}</p>
              )}
            </div>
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
                <option value="">Select card type</option>
                <option value="VISA">Visa</option>
                <option value="MASTERCARD">Mastercard</option>
                <option value="AMEX">American Express</option>
              </select>
              {errors.cardType && (
                <p className="mt-1 text-sm text-red-600">{errors.cardType.message}</p>
              )}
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
                placeholder="+94 71 234 5678"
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
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bank Name *
              </label>
              <input
                {...register('bankName', { required: 'Bank name is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                placeholder="Enter bank name"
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
                placeholder="Enter account number"
              />
              {errors.accountNumber && (
                <p className="mt-1 text-sm text-red-600">{errors.accountNumber.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reference Number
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
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center">
              <CreditCard className="text-blue-600 mr-2" size={20} />
              <p className="text-blue-800 font-medium">Secure Online Payment</p>
            </div>
            <p className="text-blue-700 text-sm mt-2">
              You will be redirected to a secure payment page to complete your transaction.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Payment Details</h3>
        <div className="bg-gray-50 p-4 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-gray-700">Amount to Pay:</span>
            <span className="text-xl font-bold text-primary-600">
              ${booking.totalPrice}
            </span>
          </div>
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="mb-6">
        <h4 className="text-md font-medium text-gray-900 mb-4">Select Payment Method</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {paymentMethods
            .filter(method => method.available)
            .map((method) => (
            <button
              key={method.id}
              type="button"
              onClick={() => setSelectedMethod(method.id)}
              className={`p-4 border rounded-lg text-left transition-all ${
                selectedMethod === method.id
                  ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <div className="flex items-center">
                <method.icon 
                  className={`mr-3 ${
                    selectedMethod === method.id ? 'text-primary-600' : 'text-gray-400'
                  }`} 
                  size={20} 
                />
                <div>
                  <p className={`font-medium ${
                    selectedMethod === method.id ? 'text-primary-900' : 'text-gray-900'
                  }`}>
                    {method.name}
                  </p>
                  <p className={`text-sm ${
                    selectedMethod === method.id ? 'text-primary-700' : 'text-gray-500'
                  }`}>
                    {method.description}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Payment Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {renderPaymentForm()}

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Notes (Optional)
          </label>
          <textarea
            {...register('notes')}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
            placeholder="Any additional notes..."
          />
        </div>

        {/* Submit Button */}
        <div className="flex space-x-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-primary-600 text-white py-3 px-6 rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {loading ? (
              <LoadingSpinner size="small" />
            ) : (
              <>
                <Receipt className="mr-2" size={16} />
                Process Payment
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PaymentSystem;
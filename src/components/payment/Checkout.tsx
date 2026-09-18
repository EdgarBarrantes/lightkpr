import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import type {
  PayPalScriptOptions,
  CreateOrderActions,
  OnApproveActions
} from '@paypal/paypal-js';
import { Elements } from '@stripe/react-stripe-js';
import { useAuth } from '../../hooks/useAuth';
import { processPayment } from '../../lib/payment';
import { StripeService } from '../../services/StripeService';
import { StripeCheckoutForm } from './StripeCheckoutForm';

interface Plan {
  id: string;
  name: string;
  price: number;
  period: string;
  isSubscription: boolean;
}

const plans: Record<string, Plan> = {
  lite: {
    id: 'lite',
    name: 'Lite',
    price: 29,
    period: 'one-time',
    isSubscription: false
  },
  unlimited: {
    id: 'unlimited',
    name: 'Unlimited',
    price: 99,
    period: 'year',
    isSubscription: true
  }
};

const paypalOptions: PayPalScriptOptions = {
  clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || "",
  components: "buttons",
  intent: "capture"
};

type PaymentMethod = 'paypal' | 'stripe';

export function Checkout() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paypal');
  const [stripeClientSecret, setStripeClientSecret] = useState<string>('');
  const [stripePaymentIntentId, setStripePaymentIntentId] = useState<string>('');
  const [loadingStripe, setLoadingStripe] = useState(false);

  const plan = plans[planId as string];
  const stripePromise = StripeService.getStripe();
  const isStripeConfigured = StripeService.isConfigured();

  useEffect(() => {
    if (!plan) {
      navigate('/pricing');
    }
  }, [plan, navigate]);

  useEffect(() => {
    // Initialize Stripe payment intent when Stripe tab is selected
    if (paymentMethod === 'stripe' && !stripeClientSecret && user) {
      initializeStripePayment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialize once per method switch
  }, [paymentMethod, user]);

  const initializeStripePayment = async () => {
    if (!user) return;

    setLoadingStripe(true);
    setError(null);

    try {
      const { clientSecret, paymentIntentId } = await StripeService.createPaymentIntent(
        user.id,
        plan.price,
        plan.id as 'lite' | 'unlimited'
      );

      setStripeClientSecret(clientSecret);
      setStripePaymentIntentId(paymentIntentId);
    } catch (err) {
      setError('Failed to initialize Stripe payment. Please try again or use PayPal.');
      console.error('Stripe initialization error:', err);
    } finally {
      setLoadingStripe(false);
    }
  };

  const handleStripeSuccess = async () => {
    if (!user) return;

    try {
      await processPayment(user.id, {
        orderId: stripePaymentIntentId,
        amount: plan.price,
        planType: plan.id as 'lite' | 'unlimited',
        isSubscription: plan.isSubscription,
        paymentMethod: 'stripe',
        stripePaymentIntentId: stripePaymentIntentId
      });

      setSuccess(true);
    } catch (error) {
      console.error('Payment processing error:', error);
      setError('Payment was successful but account upgrade failed. Please contact support.');
    }
  };

  const handleStripeError = (errorMessage: string) => {
    setError(errorMessage);
  };

  if (!plan) return null;

  return (
    <div className="max-w-3xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center">
            Checkout - {plan.name} Plan
          </h2>

          <div className="mt-8">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">{plan.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {plan.isSubscription ? 'Annual subscription' : 'One-time purchase'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">${plan.price}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {plan.isSubscription ? '/year' : 'one-time'}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {success ? (
              <div className="text-center">
                <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
                  <p className="text-sm text-green-600 dark:text-green-400">
                    Payment successful! Your account has been upgraded.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/account')}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500"
                >
                  Go to Account
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Payment Method Tabs */}
                {isStripeConfigured && (
                  <div className="border-b border-gray-200 dark:border-gray-700">
                    <nav className="-mb-px flex space-x-8">
                      <button
                        onClick={() => setPaymentMethod('paypal')}
                        className={`${
                          paymentMethod === 'paypal'
                            ? 'border-navy-500 text-navy-600 dark:text-navy-400'
                            : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                        } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                      >
                        PayPal
                      </button>
                      <button
                        onClick={() => setPaymentMethod('stripe')}
                        className={`${
                          paymentMethod === 'stripe'
                            ? 'border-navy-500 text-navy-600 dark:text-navy-400'
                            : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                        } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                      >
                        Credit Card
                      </button>
                    </nav>
                  </div>
                )}

                {/* PayPal Payment */}
                {paymentMethod === 'paypal' && (
                  <div className="space-y-4">
                    <PayPalScriptProvider options={paypalOptions}>
                      <PayPalButtons
                        style={{ layout: "vertical" }}
                        createOrder={(_data, actions: CreateOrderActions) => {
                          return actions.order.create({
                            intent: "CAPTURE",
                            purchase_units: [
                              {
                                amount: {
                                  value: plan.price.toString(),
                                  currency_code: "USD"
                                },
                                description: `LightKPR ${plan.name} Plan`
                              }
                            ]
                          });
                        }}
                        onApprove={async (data, actions: OnApproveActions) => {
                          if (actions.order && user) {
                            try {
                              await actions.order.capture();

                              // Process payment and activate subscription
                              await processPayment(user.id, {
                                orderId: data.orderID,
                                payerId: data.payerID ?? undefined,
                                amount: plan.price,
                                planType: plan.id as 'lite' | 'unlimited',
                                isSubscription: plan.isSubscription,
                                paymentMethod: 'paypal'
                              });

                              setSuccess(true);
                            } catch (error) {
                              console.error('Payment processing error:', error);
                              setError('Payment was successful but account upgrade failed. Please contact support.');
                            }
                          }
                        }}
                        onError={(err) => {
                          setError('Payment failed. Please try again.');
                          console.error('PayPal Error:', err);
                        }}
                      />
                    </PayPalScriptProvider>
                  </div>
                )}

                {/* Stripe Payment */}
                {paymentMethod === 'stripe' && isStripeConfigured && (
                  <div className="space-y-4">
                    {loadingStripe ? (
                      <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                          Initializing payment...
                        </p>
                      </div>
                    ) : stripeClientSecret ? (
                      <Elements
                        stripe={stripePromise}
                        options={{
                          clientSecret: stripeClientSecret,
                          appearance: {
                            theme: 'stripe',
                          },
                        }}
                      >
                        <StripeCheckoutForm
                          onSuccess={handleStripeSuccess}
                          onError={handleStripeError}
                          amount={plan.price}
                          planName={plan.name}
                        />
                      </Elements>
                    ) : (
                      <div className="text-center py-8">
                        <button
                          onClick={initializeStripePayment}
                          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-navy-600 hover:bg-navy-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-500"
                        >
                          Initialize Payment
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    By proceeding with the payment, you agree to our{' '}
                    <a href="/terms" className="text-navy-600 dark:text-navy-400 hover:text-navy-500">
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a href="/refund-policy" className="text-navy-600 dark:text-navy-400 hover:text-navy-500">
                      Refund Policy
                    </a>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

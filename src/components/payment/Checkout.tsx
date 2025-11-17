import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import type {
  PayPalScriptOptions,
  CreateOrderActions,
  OnApproveActions
} from '@paypal/paypal-js';
import { useAuth } from '../../hooks/useAuth';
import { processPayment } from '../../lib/payment';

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

export function Checkout() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const plan = plans[planId as string];

  useEffect(() => {
    if (!plan) {
      navigate('/pricing');
    }
  }, [plan, navigate]);

  if (!plan) return null;

  return (
    <div className="max-w-3xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-8">
          <h2 className="text-2xl font-bold text-gray-900 text-center">
            Checkout - {plan.name} Plan
          </h2>
          
          <div className="mt-8">
            <div className="flex justify-between items-center border-b pb-4 mb-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900">{plan.name}</h3>
                <p className="text-sm text-gray-500">
                  {plan.isSubscription ? 'Annual subscription' : 'One-time purchase'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900">${plan.price}</p>
                <p className="text-sm text-gray-500">
                  {plan.isSubscription ? '/year' : 'one-time'}
                </p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {success ? (
              <div className="text-center">
                <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md">
                  <p className="text-sm text-green-600">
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
                          const order = await actions.order.capture();

                          // Process payment and activate subscription
                          await processPayment(user.id, {
                            orderId: data.orderID,
                            payerId: data.payerID,
                            amount: plan.price,
                            planType: plan.id as 'lite' | 'unlimited',
                            isSubscription: plan.isSubscription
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

                <div className="mt-4 text-center">
                  <p className="text-sm text-gray-500">
                    By proceeding with the payment, you agree to our{' '}
                    <a href="/terms" className="text-navy-600 hover:text-navy-500">
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a href="/refund-policy" className="text-navy-600 hover:text-navy-500">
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
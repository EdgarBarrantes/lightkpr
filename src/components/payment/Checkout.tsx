import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import type { PayPalScriptOptions, CreateOrderActions, OnApproveActions } from '@paypal/paypal-js';
import { Elements } from '@stripe/react-stripe-js';
import { useAuth } from '../../hooks/useAuth';
import { useSubscription } from '../../hooks/useSubscription';
import { confirmPayPalOrder, getCurrentPlan } from '../../lib/payment';
import { StripeService } from '../../services/StripeService';
import { StripeCheckoutForm } from './StripeCheckoutForm';
import { PLANS, isPlanId, type PlanId } from '../../config/plans';

const paypalOptions: PayPalScriptOptions = {
  clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || '',
  components: 'buttons',
  intent: 'capture',
};

type PaymentMethod = 'paypal' | 'stripe';

/** Stripe activates the plan through its webhook; poll briefly until the server has recorded it. */
async function waitForPlan(userId: string, planId: PlanId, attempts = 12): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    if ((await getCurrentPlan(userId)) === planId) return true;
    await new Promise((r) => setTimeout(r, 2500));
  }
  return false;
}

export function Checkout() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refresh } = useSubscription();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'pending'>('idle');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paypal');
  const [stripeClientSecret, setStripeClientSecret] = useState('');
  const [loadingStripe, setLoadingStripe] = useState(false);

  const plan = isPlanId(planId) && planId !== 'free' ? PLANS[planId] : null;
  const stripePromise = StripeService.getStripe();
  const isStripeConfigured = StripeService.isConfigured();

  useEffect(() => {
    if (!plan) navigate('/pricing');
  }, [plan, navigate]);

  useEffect(() => {
    if (paymentMethod === 'stripe' && !stripeClientSecret && user && plan) {
      void initializeStripePayment();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethod, user]);

  const initializeStripePayment = async () => {
    if (!user || !plan) return;
    setLoadingStripe(true);
    setError(null);
    try {
      const { clientSecret } = plan.isSubscription
        ? await StripeService.createSubscription(plan.id as 'lite' | 'unlimited')
        : await StripeService.createPaymentIntent(plan.id as 'lite' | 'unlimited');
      setStripeClientSecret(clientSecret);
    } catch (err) {
      setError('Failed to initialize card payment. Please try again or use PayPal.');
      console.error('Stripe initialization error:', err);
    } finally {
      setLoadingStripe(false);
    }
  };

  const handleStripeSuccess = async () => {
    if (!user || !plan) return;
    setStatus('verifying');
    const activated = await waitForPlan(user.id, plan.id);
    await refresh();
    setStatus(activated ? 'success' : 'pending');
  };

  if (!plan) return null;

  return (
    <div className="max-w-3xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center">Checkout - {plan.name} Plan</h2>

          <div className="mt-8">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">{plan.name}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{plan.isSubscription ? 'Annual subscription' : 'One-time purchase'}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">${plan.price}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{plan.isSubscription ? '/year' : 'one-time'}</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {status === 'verifying' && (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Confirming your payment...</p>
              </div>
            )}

            {status === 'success' && (
              <div className="text-center">
                <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
                  <p className="text-sm text-green-600 dark:text-green-400">Payment confirmed. Your account has been upgraded to {plan.name}.</p>
                </div>
                <button onClick={() => navigate('/account/billing')} className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700">
                  Go to billing
                </button>
              </div>
            )}

            {status === 'pending' && (
              <div className="text-center">
                <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-md">
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    Your payment was received and is being processed. Your plan will activate within a few minutes; if it does not, contact support with your receipt.
                  </p>
                </div>
                <button onClick={() => navigate('/account/billing')} className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700">
                  Go to billing
                </button>
              </div>
            )}

            {status === 'idle' && (
              <div className="space-y-6">
                {isStripeConfigured && (
                  <div className="border-b border-gray-200 dark:border-gray-700">
                    <nav className="-mb-px flex space-x-8">
                      {(['paypal', 'stripe'] as PaymentMethod[]).map((method) => (
                        <button
                          key={method}
                          onClick={() => setPaymentMethod(method)}
                          className={`${
                            paymentMethod === method
                              ? 'border-navy-500 text-navy-600 dark:text-navy-400'
                              : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300'
                          } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                        >
                          {method === 'paypal' ? 'PayPal' : 'Credit card'}
                        </button>
                      ))}
                    </nav>
                  </div>
                )}

                {paymentMethod === 'paypal' && (
                  <PayPalScriptProvider options={paypalOptions}>
                    <PayPalButtons
                      style={{ layout: 'vertical' }}
                      createOrder={(_data, actions: CreateOrderActions) =>
                        actions.order.create({
                          intent: 'CAPTURE',
                          purchase_units: [
                            {
                              amount: { value: plan.price.toFixed(2), currency_code: 'USD' },
                              description: `LightKPR ${plan.name} Plan`,
                              custom_id: user?.id,
                            },
                          ],
                        })
                      }
                      onApprove={async (data, actions: OnApproveActions) => {
                        if (!actions.order || !user) return;
                        try {
                          await actions.order.capture();
                          setStatus('verifying');
                          await confirmPayPalOrder(data.orderID, plan.id);
                          await refresh();
                          setStatus('success');
                        } catch (err) {
                          console.error('Payment verification error:', err);
                          setStatus('idle');
                          setError(err instanceof Error ? err.message : 'Payment could not be verified. Please contact support.');
                        }
                      }}
                      onError={(err) => {
                        setError('Payment failed. Please try again.');
                        console.error('PayPal error:', err);
                      }}
                    />
                  </PayPalScriptProvider>
                )}

                {paymentMethod === 'stripe' && isStripeConfigured && (
                  <div className="space-y-4">
                    {loadingStripe ? (
                      <div className="text-center py-8">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-navy-600"></div>
                        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Initializing payment...</p>
                      </div>
                    ) : stripeClientSecret ? (
                      <Elements stripe={stripePromise} options={{ clientSecret: stripeClientSecret, appearance: { theme: 'stripe' } }}>
                        <StripeCheckoutForm onSuccess={handleStripeSuccess} onError={setError} amount={plan.price} planName={plan.name} />
                      </Elements>
                    ) : (
                      <div className="text-center py-8">
                        <button onClick={initializeStripePayment} className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-md text-white bg-navy-600 hover:bg-navy-700">
                          Initialize payment
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-sm text-center text-gray-500 dark:text-gray-400">
                  By proceeding with the payment, you agree to our{' '}
                  <a href="/terms" className="text-navy-600 dark:text-navy-400 hover:text-navy-500">
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="/refund-policy" className="text-navy-600 dark:text-navy-400 hover:text-navy-500">
                    Refund Policy
                  </a>
                  .
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import type { CartItem, CreateOrderResponse, ShippingAddress, User } from '../types';
import ProductImage from './ProductImage';

declare global {
  interface Window {
    Razorpay: any;
  }
}

interface Props {
  open: boolean;
  onClose: () => void;
  user: User;
  items: CartItem[];
  onUpdateQty: (productId: number, qty: number) => void;
  onRemove: (productId: number) => void;
  onOrderSuccess: () => void;
}

export default function CartDrawer({
  open,
  onClose,
  user,
  items,
  onUpdateQty,
  onRemove,
  onOrderSuccess,
}: Props) {
  const [step, setStep] = useState<'cart' | 'shipping'>('cart');
  const [processing, setProcessing] = useState(false);
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: user.name || '',
    phone: user.phone || '9876543210',
    addressLine: user.defaultAddress || '221B MG Road, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    country: 'India',
  });

  const subtotal = items.reduce((sum, i) => sum + Number(i.product.price) * i.qty, 0);
  const shippingFee = subtotal >= 999 || subtotal === 0 ? 0 : 49;
  const total = subtotal + shippingFee;
  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const freeShippingThreshold = 999;

  const handleRazorpayCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    try {
      const { data: orderRes } = await api.post<CreateOrderResponse>('/orders/checkout', {
        items: items.map((i) => ({ productId: i.product.id, quantity: i.qty })),
        shippingAddress: address,
      });

      if (orderRes.razorpayOrderId.startsWith('order_sandbox_')) {
        await api.post('/payments/verify', {
          orderId: orderRes.orderId,
          razorpayOrderId: orderRes.razorpayOrderId,
          razorpayPaymentId: `pay_sandbox_${Date.now()}`,
          razorpaySignature: 'sandbox_verified',
        });
        toast.success(`Order ${orderRes.orderNumber} confirmed (Razorpay Sandbox)!`);
        setStep('cart');
        onOrderSuccess();
        return;
      }

      if (!window.Razorpay) {
        toast.error('Razorpay SDK failed to load. Check internet connection.');
        setProcessing(false);
        return;
      }

      const options = {
        key: orderRes.razorpayKeyId,
        amount: orderRes.amountInPaise,
        currency: orderRes.currency,
        name: 'eCommerce.com',
        description: `Order ${orderRes.orderNumber}`,
        order_id: orderRes.razorpayOrderId,
        prefill: {
          name: address.fullName,
          email: user.email,
          contact: address.phone,
        },
        theme: { color: '#131921' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await api.post('/payments/verify', {
              orderId: orderRes.orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            toast.success(`Payment verified! Order ${orderRes.orderNumber} confirmed.`);
            setStep('cart');
            onOrderSuccess();
          } catch {
            toast.error('Payment signature verification failed.');
          }
        },
        modal: {
          ondismiss: () => {
            toast.info('Payment cancelled. Order saved as Pending.');
            setProcessing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      const msg = err.response?.data || 'Checkout failed.';
      toast.error(typeof msg === 'string' ? msg : 'Checkout failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col"
          >
            <div className="px-5 py-4 bg-[#131921] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[#FF9900]" />
                <h2 className="font-bold text-base">
                  {step === 'cart' ? `Shopping Cart (${totalItems})` : 'Shipping & Razorpay Checkout'}
                </h2>
              </div>
              <button
                onClick={() => {
                  setStep('cart');
                  onClose();
                }}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {step === 'cart' ? (
              <>
                {items.length > 0 && (
                  <div className="px-5 py-3 bg-[#F7F8FA] border-b border-slate-200 text-xs">
                    {subtotal >= freeShippingThreshold ? (
                      <div className="flex items-center gap-2 text-[#007600] font-medium">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Your order qualifies for FREE Delivery!</span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="text-slate-700">
                          Add{' '}
                          <span className="font-bold text-[#B12704]">
                            ₹{(freeShippingThreshold - subtotal).toFixed(2)}
                          </span>{' '}
                          more for FREE Delivery
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#007600] transition-all"
                            style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {items.length === 0 ? (
                    <div className="text-center py-16 text-slate-500">
                      <ShoppingBag className="h-12 w-12 mx-auto text-slate-300 mb-3" />
                      <p className="font-semibold text-[#0F1111]">Your Cart is empty</p>
                      <p className="text-xs mt-1">Add products from the marketplace to checkout.</p>
                    </div>
                  ) : (
                    items.map(({ product, qty }) => (
                      <div
                        key={product.id}
                        className="border border-slate-200 rounded-xl p-3 flex items-start gap-3"
                      >
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <ProductImage
                            src={product.imageUrl}
                            name={product.name}
                            category={product.category}
                            className="w-full h-full object-cover"
                            iconClassName="h-7 w-7"
                          />
                        </div>

                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="font-semibold text-sm text-[#0F1111] truncate">{product.name}</div>
                          <div className="text-xs text-[#007600] font-medium">In Stock</div>
                          <div className="text-sm font-bold text-[#0F1111]">
                            ₹{(Number(product.price) * qty).toLocaleString('en-IN')}
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <div className="inline-flex items-center border border-slate-300 rounded-lg bg-[#F0F2F2]">
                              <button
                                onClick={() => onUpdateQty(product.id, qty - 1)}
                                className="p-1.5 hover:bg-slate-200 rounded-l-lg cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="px-3 text-xs font-bold">{qty}</span>
                              <button
                                onClick={() => onUpdateQty(product.id, qty + 1)}
                                disabled={qty >= product.quantity}
                                className="p-1.5 hover:bg-slate-200 disabled:opacity-40 rounded-r-lg cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <button
                              onClick={() => onRemove(product.id)}
                              className="text-xs text-[#007185] hover:underline flex items-center gap-1 ml-2 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {items.length > 0 && (
                  <div className="p-5 border-t border-slate-200 bg-[#F7F8FA] space-y-3">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Shipping</span>
                      <span>{shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}</span>
                    </div>
                    <div className="flex items-center justify-between text-base">
                      <span>Subtotal ({totalItems} items):</span>
                      <span className="font-bold text-lg">₹{total.toLocaleString('en-IN')}</span>
                    </div>

                    <button
                      onClick={() => setStep('shipping')}
                      className="w-full py-2.5 px-4 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] font-semibold text-sm shadow-xs cursor-pointer"
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={handleRazorpayCheckout} className="flex-1 flex flex-col overflow-y-auto p-5 space-y-3.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F1111] pb-1 border-b border-slate-200">
                  <MapPin className="h-4 w-4 text-[#FF9900]" />
                  Delivery Address
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name</label>
                  <input
                    required
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    required
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Street Address</label>
                  <input
                    required
                    value={address.addressLine}
                    onChange={(e) => setAddress({ ...address, addressLine: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">City</label>
                    <input
                      required
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">State</label>
                    <input
                      required
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Postal Code</label>
                    <input
                      required
                      value={address.postalCode}
                      onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Country</label>
                    <input
                      required
                      value={address.country}
                      onChange={(e) => setAddress({ ...address, country: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-slate-200 space-y-2.5">
                  <div className="flex justify-between text-sm font-bold">
                    <span>Order Total:</span>
                    <span className="text-[#B12704]">₹{total.toLocaleString('en-IN')}</span>
                  </div>

                  <button
                    type="submit"
                    disabled={processing}
                    className="w-full py-2.5 px-4 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] disabled:opacity-60 text-[#0F1111] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                    {processing ? 'Creating Razorpay Order...' : 'Pay with Razorpay'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className="w-full py-2 rounded-full bg-[#F0F2F2] hover:bg-slate-200 text-xs font-medium cursor-pointer"
                  >
                    Back to Cart
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

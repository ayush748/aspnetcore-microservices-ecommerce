import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Package,
  RotateCcw,
  ShoppingCart,
  Trash2,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import type { Order, Product, ReturnRequest, User, WishlistItem } from '../types';

const TRACKING_STEPS = ['Paid', 'Packed', 'Shipped', 'OutForDelivery', 'Delivered'];

interface Props {
  user: User;
  onUserUpdated: (user: User) => void;
  wishlist: WishlistItem[];
  onRemoveWishlist: (productId: number) => void;
  onAddToCart: (product: Product, qty?: number) => void;
}

export default function CustomerDashboard({
  user,
  onUserUpdated,
  wishlist,
  onRemoveWishlist,
  onAddToCart,
}: Props) {
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'returns' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const [returnTarget, setReturnTarget] = useState<{ orderId: number; itemId: number; name: string } | null>(null);
  const [returnReason, setReturnReason] = useState('');

  const [profileForm, setProfileForm] = useState({
    name: user.name,
    phone: user.phone || '',
    defaultAddress: user.defaultAddress || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordRes, retRes] = await Promise.all([
        api.get<Order[]>('/orders/my'),
        api.get<ReturnRequest[]>('/orders/returns'),
      ]);
      setOrders(ordRes.data);
      setReturns(retRes.data);
    } catch {
      toast.error('Failed to load customer data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRequestReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget || !returnReason.trim()) return;
    try {
      await api.post(`/orders/${returnTarget.orderId}/return`, {
        orderItemId: returnTarget.itemId,
        reason: returnReason,
      });
      toast.success('Return request submitted.');
      setReturnTarget(null);
      setReturnReason('');
      loadData();
    } catch {
      toast.error('Failed to submit return request.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put<User>('/auth/me', profileForm);
      onUserUpdated(data);
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">Your Account &amp; Orders</h1>
          <p className="text-sm text-slate-600">Track packages, manage wishlist, request returns, and update your profile</p>
        </div>

        <div className="flex flex-wrap gap-2 bg-white p-1 rounded-lg border border-slate-200 shadow-xs">
          {[
            { id: 'orders', label: `Orders (${orders.length})`, Icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlist.length})`, Icon: Heart },
            { id: 'returns', label: `Returns (${returns.length})`, Icon: RotateCcw },
            { id: 'profile', label: 'Profile', Icon: UserIcon },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as any)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                tab === id ? 'bg-[#131921] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white rounded-lg p-10 text-center text-sm text-slate-500">Loading orders...</div>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-lg border border-slate-200 p-12 text-center">
              <Package className="h-10 w-10 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-[#0F1111]">You haven&apos;t placed any orders yet.</p>
            </div>
          ) : (
            orders.map((order) => {
              const stepIdx = TRACKING_STEPS.indexOf(order.status);
              return (
                <div key={order.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
                  <div className="bg-[#F7F8FA] px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex flex-wrap gap-6">
                      <div>
                        <span className="text-slate-500 block">ORDER PLACED</span>
                        <span className="font-semibold">{new Date(order.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">TOTAL</span>
                        <span className="font-bold text-[#0F1111]">₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">SHIP TO</span>
                        <span className="font-semibold text-[#007185]">{order.shippingAddress.fullName}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#0F1111]">ORDER # {order.orderNumber}</div>
                      {order.trackingNumber && (
                        <div className="text-[11px] text-[#007600] font-semibold flex items-center justify-end gap-1">
                          <Truck className="h-3 w-3" /> {order.trackingNumber}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tracking Progress */}
                  <div className="px-5 py-4 border-b border-slate-100">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-[#0F1111]">Status: {order.status}</span>
                      {order.razorpayPaymentId && (
                        <span className="text-slate-500">Razorpay ID: {order.razorpayPaymentId}</span>
                      )}
                    </div>
                    {order.status !== 'Cancelled' && order.status !== 'Pending' && (
                      <div className="grid grid-cols-5 gap-2 mt-2">
                        {TRACKING_STEPS.map((s, idx) => {
                          const done = idx <= stepIdx;
                          return (
                            <div key={s} className="text-center">
                              <div className={`h-1.5 rounded-full mb-1 ${done ? 'bg-[#007600]' : 'bg-slate-200'}`} />
                              <span className={`text-[10px] font-semibold ${done ? 'text-[#007600]' : 'text-slate-400'}`}>
                                {s}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Items */}
                  <div className="p-5 divide-y divide-slate-100">
                    {order.items.map((item) => (
                      <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold text-sm text-[#0F1111]">{item.productName}</div>
                          <div className="text-xs text-slate-500">
                            Sold by {item.sellerName} • Qty: {item.quantity} • ₹{Number(item.lineTotal).toLocaleString('en-IN')}
                          </div>
                        </div>
                        {order.status !== 'Pending' && order.status !== 'Cancelled' && (
                          <button
                            onClick={() =>
                              setReturnTarget({ orderId: order.id, itemId: item.id, name: item.productName })
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#F7F8FA] hover:bg-slate-200 text-xs font-medium cursor-pointer"
                          >
                            Return Item
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {wishlist.length === 0 ? (
            <div className="col-span-full bg-white rounded-lg border border-slate-200 p-12 text-center">
              <Heart className="h-10 w-10 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-[#0F1111]">Your Wishlist is empty</p>
            </div>
          ) : (
            wishlist.map((w) => (
              <div key={w.id} className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500">{w.product.brand} • {w.product.category}</div>
                  <div className="font-semibold text-sm text-[#0F1111] mt-1">{w.product.name}</div>
                  <div className="text-base font-bold text-[#B12704] mt-2">
                    ₹{Number(w.product.price).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => onAddToCart(w.product, 1)}
                    className="flex-1 py-1.5 px-3 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" /> Add
                  </button>
                  <button
                    onClick={() => onRemoveWishlist(w.productId)}
                    className="p-2 rounded-full border border-slate-300 hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'returns' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {returns.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-sm">No return requests submitted.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F8FA] text-xs uppercase text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Admin Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3 font-semibold">{r.orderNumber}</td>
                    <td className="px-5 py-3">{r.productName}</td>
                    <td className="px-5 py-3 text-slate-600">{r.reason}</td>
                    <td className="px-5 py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        {r.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{r.adminNote || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-lg bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0F1111]">Profile Settings</h2>
          <div>
            <label className="block text-xs font-bold mb-1">Full Name</label>
            <input
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Phone Number</label>
            <input
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              placeholder="+91 9876543210"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Default Shipping Address</label>
            <textarea
              rows={3}
              value={profileForm.defaultAddress}
              onChange={(e) => setProfileForm({ ...profileForm, defaultAddress: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2 rounded-lg bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-semibold text-[#0F1111] flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}

      {returnTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleRequestReturn} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-lg">Return {returnTarget.name}</h3>
            <textarea
              required
              rows={3}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="Why are you returning this item?"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#FFD814] text-sm font-semibold cursor-pointer"
              >
                Submit Return
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

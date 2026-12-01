import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  DollarSign,
  Edit3,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import type { Order, Product, SellerAnalytics, User } from '../types';
import ProductImage from './ProductImage';

interface Props {
  user: User;
  products: Product[];
  onRefreshProducts: () => void;
}

const EMPTY_FORM = {
  name: '',
  brand: '',
  category: 'Electronics',
  price: '',
  quantity: '',
  imageUrl: '',
  description: '',
};

export default function SellerDashboard({ user, products, onRefreshProducts }: Props) {
  const [tab, setTab] = useState<'inventory' | 'orders'>('inventory');
  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [cloudName, setCloudName] = useState('');

  const myProducts = user.role === 'Admin'
    ? products
    : products.filter((p) => p.createdByUserId === user.id);

  const loadSellerData = async () => {
    try {
      const [anaRes, ordRes] = await Promise.all([
        api.get<SellerAnalytics>('/orders/seller/analytics'),
        api.get<Order[]>('/orders/seller'),
      ]);
      setAnalytics(anaRes.data);
      setOrders(ordRes.data);
    } catch {
      toast.error('Failed to load seller analytics.');
    }
  };

  useEffect(() => {
    loadSellerData();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (cloudName.trim()) fd.append('cloudName', cloudName.trim());

      const { data } = await api.post<{ imageUrl: string }>('/products/upload-image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      toast.success('Product image uploaded!');
    } catch {
      toast.error('Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/products/${editing.id}`, {
          name: form.name,
          brand: form.brand,
          category: form.category,
          price: Number(form.price),
          quantity: Number(form.quantity),
          imageUrl: form.imageUrl,
          description: form.description,
        });
        toast.success('Product updated');
      } else {
        await api.post('/products', {
          name: form.name,
          brand: form.brand,
          category: form.category,
          price: Number(form.price),
          quantity: Number(form.quantity),
          imageUrl: form.imageUrl,
          description: form.description,
          createdByUserId: user.id,
        });
        toast.success('Product listed on marketplace');
      }
      setModalOpen(false);
      onRefreshProducts();
      loadSellerData();
    } catch {
      toast.error('Failed to save product.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product removed');
      onRefreshProducts();
      loadSellerData();
    } catch {
      toast.error('Failed to delete product.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status });
      toast.success(`Order updated to ${status}`);
      loadSellerData();
    } catch {
      toast.error('Failed to update order status.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">
            Seller Central — {user.storeName || `${user.name}'s Store`}
          </h1>
          <p className="text-sm text-slate-600">Manage inventory, upload Cloudinary product images, fulfill orders, and track payouts</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab('inventory')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'inventory' ? 'bg-[#131921] text-white' : 'bg-white border border-slate-300'
            }`}
          >
            Inventory ({myProducts.length})
          </button>
          <button
            onClick={() => setTab('orders')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === 'orders' ? 'bg-[#131921] text-white' : 'bg-white border border-slate-300'
            }`}
          >
            Seller Orders ({orders.length})
          </button>
          <button
            onClick={() => {
              setEditing(null);
              setForm(EMPTY_FORM);
              setModalOpen(true);
            }}
            className="px-4 py-2 rounded-lg bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-semibold text-[#0F1111] flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-[#FF9900]" /> Gross Revenue
            </div>
            <div className="text-2xl font-bold text-[#0F1111] mt-1">
              ₹{Number(analytics.grossRevenue).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5 text-[#007600]" /> Net Payout (After Comm.)
            </div>
            <div className="text-2xl font-bold text-[#007600] mt-1">
              ₹{Number(analytics.netPayout).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <ShoppingBag className="h-3.5 w-3.5 text-indigo-600" /> Units Sold / Orders
            </div>
            <div className="text-2xl font-bold text-[#0F1111] mt-1">
              {analytics.totalUnitsSold} <span className="text-sm font-normal text-slate-500">({analytics.totalOrders} orders)</span>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Package className="h-3.5 w-3.5 text-rose-600" /> Low Stock SKUs
            </div>
            <div className="text-2xl font-bold text-[#B12704] mt-1">{analytics.lowStockProducts}</div>
          </div>
        </div>
      )}

      {tab === 'inventory' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F8FA] text-xs uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Rating</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {myProducts.map((p) => (
                <tr key={p.id} className="hover:bg-[#F7F8FA]">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                        <ProductImage src={p.imageUrl} name={p.name} category={p.category} iconClassName="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-semibold text-[#0F1111]">{p.name}</div>
                        <div className="text-xs text-slate-500">{p.brand}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs">{p.category}</td>
                  <td className="px-5 py-3 font-bold text-[#B12704]">₹{Number(p.price).toLocaleString('en-IN')}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${p.quantity <= 10 ? 'bg-rose-50 text-[#B12704]' : 'bg-emerald-50 text-[#007600]'}`}>
                      {p.quantity}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-xs">{p.averageRating.toFixed(1)} ★ ({p.reviewCount})</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditing(p);
                        setForm({
                          name: p.name,
                          brand: p.brand,
                          category: p.category,
                          price: String(p.price),
                          quantity: String(p.quantity),
                          imageUrl: p.imageUrl || '',
                          description: p.description,
                        });
                        setModalOpen(true);
                      }}
                      className="p-2 text-slate-500 hover:text-[#007185] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="p-2 text-slate-500 hover:text-rose-600 cursor-pointer">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          {orders.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">No seller orders yet.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F8FA] text-xs uppercase text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Order #</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Fulfillment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-5 py-3 font-semibold">{o.orderNumber}</td>
                    <td className="px-5 py-3 text-xs">{o.customerName}</td>
                    <td className="px-5 py-3 text-xs">
                      {o.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-[#007600]">{o.status}</td>
                    <td className="px-5 py-3">
                      <select
                        value={o.status}
                        onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                        className="px-2.5 py-1 rounded border border-slate-300 text-xs bg-white"
                      >
                        {['Pending', 'Paid', 'Packed', 'Shipped', 'OutForDelivery', 'Delivered'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              onSubmit={handleSaveProduct}
              className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-lg">{editing ? 'Edit Product' : 'List New Product'}</h2>
                <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <input required placeholder="Product Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />

              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <input required placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input required type="number" min={0} step="0.01" placeholder="Price (₹)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <input required type="number" min={0} placeholder="Stock Qty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>

              {/* Cloudinary Image Upload */}
              <div className="border border-dashed border-slate-300 rounded-xl p-3 space-y-2 bg-[#F7F8FA]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F1111] flex items-center gap-1.5">
                    <ImagePlus className="h-4 w-4 text-[#FF9900]" />
                    Product Image (Cloudinary)
                  </span>
                  {uploadingImage && <Loader2 className="h-4 w-4 animate-spin text-[#FF9900]" />}
                </div>
                <input
                  placeholder="Cloudinary Cloud Name (optional if set in appsettings)"
                  value={cloudName}
                  onChange={(e) => setCloudName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#FFD814] file:text-[#0F1111] hover:file:bg-[#F7CA00] cursor-pointer"
                />
                <input
                  placeholder="Or paste Image URL directly"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                />
                {form.imageUrl && (
                  <div className="h-24 w-full rounded-lg overflow-hidden border border-slate-200 bg-white">
                    <img src={form.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <textarea rows={3} placeholder="Product description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-100 text-sm cursor-pointer">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#FFD814] text-sm font-semibold cursor-pointer">Save</button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

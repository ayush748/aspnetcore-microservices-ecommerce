import { useEffect, useState } from 'react';
import { Percent, ShieldCheck, ShoppingBag, TrendingUp, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import type { AdminAnalytics, Order, ReturnRequest, User } from '../types';

export default function AdminDashboard() {
  const [tab, setTab] = useState<'overview' | 'users' | 'orders'>('overview');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [commissionRate, setCommissionRate] = useState('10');

  const loadAdminData = async () => {
    try {
      const [anaRes, usrRes, ordRes, retRes] = await Promise.all([
        api.get<AdminAnalytics>('/admin/analytics'),
        api.get<User[]>('/users'),
        api.get<Order[]>('/admin/orders'),
        api.get<ReturnRequest[]>('/orders/returns'),
      ]);
      setAnalytics(anaRes.data);
      setCommissionRate(String(anaRes.data.commissionRatePercent));
      setUsers(usrRes.data);
      setOrders(ordRes.data);
      setReturns(retRes.data);
    } catch {
      toast.error('Failed to load admin console data.');
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleSaveCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/admin/commissions', { commissionRatePercent: Number(commissionRate) });
      toast.success('Platform commission updated!');
      loadAdminData();
    } catch {
      toast.error('Failed to update commission rate.');
    }
  };

  const handleToggleSeller = async (u: User) => {
    try {
      await api.put(`/users/${u.id}/approve-seller`, { isApproved: !u.isSellerApproved });
      toast.success(`Seller ${u.isSellerApproved ? 'suspended' : 'approved'}`);
      loadAdminData();
    } catch {
      toast.error('Failed to update seller status.');
    }
  };

  const handleChangeRole = async (u: User, role: string) => {
    try {
      await api.put(`/users/${u.id}/role`, { role });
      toast.success(`Updated ${u.name}'s role to ${role}`);
      loadAdminData();
    } catch {
      toast.error('Failed to update role.');
    }
  };

  const handleResolveReturn = async (returnId: number, status: string) => {
    try {
      await api.put(`/orders/returns/${returnId}`, {
        status,
        adminNote: `Marked as ${status} by Admin`,
      });
      toast.success(`Return #${returnId} marked ${status}`);
      loadAdminData();
    } catch {
      toast.error('Failed to update return.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">Platform Admin Console</h1>
          <p className="text-sm text-slate-600">Manage users, sellers, platform commissions, orders, and returns</p>
        </div>

        <div className="flex gap-2 bg-white p-1 rounded-lg border border-slate-200 shadow-xs">
          {[
            { id: 'overview', label: 'Analytics & Commissions' },
            { id: 'users', label: `Users & Sellers (${users.length})` },
            { id: 'orders', label: `Orders & Returns (${orders.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                tab === t.id ? 'bg-[#131921] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5 text-[#FF9900]" /> Total GMV</div>
            <div className="text-2xl font-bold mt-1">₹{Number(analytics.totalGmv).toLocaleString('en-IN')}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1"><Percent className="h-3.5 w-3.5 text-[#007600]" /> Commission Earned</div>
            <div className="text-2xl font-bold text-[#007600] mt-1">₹{Number(analytics.totalCommissionRevenue).toLocaleString('en-IN')}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5 text-indigo-600" /> Paid / Total Orders</div>
            <div className="text-2xl font-bold mt-1">{analytics.paidOrders} / {analytics.totalOrders}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1"><Users className="h-3.5 w-3.5 text-rose-600" /> Pending Returns</div>
            <div className="text-2xl font-bold text-[#B12704] mt-1">{analytics.pendingReturns}</div>
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <form onSubmit={handleSaveCommission} className="max-w-md bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#FF9900]" />
            Platform Commission Configuration
          </h2>
          <div>
            <label className="block text-xs font-bold mb-1">Commission Rate (%)</label>
            <input
              type="number"
              min={0}
              max={50}
              step="0.5"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-semibold cursor-pointer">
            Update Commission Rate
          </button>
        </form>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F8FA] text-xs uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Seller Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3 font-semibold">{u.name}</td>
                  <td className="px-5 py-3 text-xs text-slate-600">{u.email}</td>
                  <td className="px-5 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleChangeRole(u, e.target.value)}
                      className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                    >
                      <option value="Customer">Customer</option>
                      <option value="Seller">Seller</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-5 py-3">
                    {u.role === 'Seller' ? (
                      <button
                        onClick={() => handleToggleSeller(u)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                          u.isSellerApproved
                            ? 'bg-emerald-50 text-[#007600] border border-emerald-200'
                            : 'bg-rose-50 text-[#B12704] border border-rose-200'
                        }`}
                      >
                        {u.isSellerApproved ? 'Approved (Click to Suspend)' : 'Suspended (Click to Approve)'}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">N/A</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3 bg-[#F7F8FA] border-b border-slate-200 font-bold text-sm">All Marketplace Orders</div>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Order #</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Commission</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-5 py-3 font-semibold">{o.orderNumber}</td>
                    <td className="px-5 py-3 text-xs">{o.customerName}</td>
                    <td className="px-5 py-3 font-bold">₹{Number(o.totalAmount).toLocaleString('en-IN')}</td>
                    <td className="px-5 py-3 text-[#007600] font-semibold">₹{Number(o.commissionAmount).toLocaleString('en-IN')}</td>
                    <td className="px-5 py-3 text-xs font-semibold">{o.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3 bg-[#F7F8FA] border-b border-slate-200 font-bold text-sm">Return Requests</div>
            {returns.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No return requests.</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {returns.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3 font-semibold">{r.orderNumber}</td>
                      <td className="px-5 py-3 text-xs">{r.productName}</td>
                      <td className="px-5 py-3 text-xs">{r.customerName}</td>
                      <td className="px-5 py-3 text-xs">{r.reason}</td>
                      <td className="px-5 py-3">
                        <select
                          value={r.status}
                          onChange={(e) => handleResolveReturn(r.id, e.target.value)}
                          className="px-2 py-1 rounded border border-slate-300 text-xs bg-white"
                        >
                          {['Requested', 'Approved', 'Rejected', 'Refunded'].map((s) => (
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
        </div>
      )}
    </div>
  );
}

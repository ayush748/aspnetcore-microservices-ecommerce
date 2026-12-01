import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import type { AuthResponse, User, UserRole } from '../types';

interface Props {
  onLogin: (token: string, user: User) => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Customer',
    name: 'Charlie',
    email: 'customer@example.com',
    password: 'Customer@123',
    badge: 'Shop & Track',
    color: 'from-sky-500/15 to-indigo-500/15 border-sky-200 hover:border-sky-400',
  },
  {
    label: 'Seller',
    name: 'Alice',
    email: 'alice@example.com',
    password: 'Seller@123',
    badge: 'Seller Central',
    color: 'from-amber-500/15 to-orange-500/15 border-amber-200 hover:border-amber-400',
  },
  {
    label: 'Admin',
    name: 'Admin',
    email: 'admin@ecommerce.com',
    password: 'Admin@123',
    badge: 'Full Console',
    color: 'from-emerald-500/15 to-teal-500/15 border-emerald-200 hover:border-emerald-400',
  },
];

const HIGHLIGHTS = [
  {
    Icon: Store,
    title: 'Multi-Vendor Marketplace',
    desc: 'Approved sellers manage products, Cloudinary images, and order fulfillment.',
  },
  {
    Icon: CreditCard,
    title: 'Razorpay Payment Gateway',
    desc: 'Secure order creation, HMAC-SHA256 verification, and webhook support.',
  },
  {
    Icon: Truck,
    title: 'Live Tracking & Returns',
    desc: '5-stage order tracking timeline, verified reviews, wishlist, and returns.',
  },
];

export default function LoginScreen({ onLogin }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('customer@example.com');
  const [password, setPassword] = useState('Customer@123');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('Customer');
  const [storeName, setStoreName] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    try {
      const { data } = await api.post<AuthResponse>('/auth/login', {
        email: loginEmail,
        password: loginPassword,
      });
      toast.success(`Welcome back, ${data.user.name}!`);
      onLogin(data.accessToken, data.user);
    } catch (err: any) {
      const msg = err.response?.data || 'Authentication failed. Check your credentials.';
      toast.error(typeof msg === 'string' ? msg : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await performLogin(email, password);
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post<AuthResponse>('/auth/register', {
        name,
        email,
        password,
        role,
        storeName: role === 'Seller' ? storeName : undefined,
      });
      toast.success(`Account created! Welcome, ${data.user.name}`);
      onLogin(data.accessToken, data.user);
    } catch (err: any) {
      const msg = err.response?.data || 'Registration failed.';
      toast.error(typeof msg === 'string' ? msg : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] flex flex-col lg:flex-row">
      {/* Left Brand Showcase */}
      <div className="relative lg:w-1/2 bg-gradient-to-br from-[#131921] via-[#1E293B] to-[#0F172A] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-[#FF9900]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 flex items-center gap-3"
        >
          <div className="h-11 w-11 rounded-xl bg-[#FF9900]/20 border border-[#FF9900]/40 flex items-center justify-center text-[#FF9900]">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-bold tracking-tight">
              eCommerce<span className="text-[#FF9900]">.com</span>
            </div>
            <div className="text-xs text-slate-400">Multi-Vendor Cloud Marketplace</div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative z-10 my-10 space-y-6"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#FEBD69] text-xs font-semibold border border-white/10 mb-4">
              <ShieldCheck className="h-3.5 w-3.5" />
              ASP.NET Core 8 • Ocelot • SQL Server • React
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
              Everything you need to shop, sell, and scale.
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-3 max-w-lg">
              A full-stack microservices marketplace featuring role-based dashboards, live Razorpay payments, and Cloudinary product media.
            </p>
          </div>

          <div className="space-y-3">
            {HIGHLIGHTS.map(({ Icon, title, desc }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.35, delay: 0.2 + i * 0.1 }}
                className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs"
              >
                <div className="p-2 rounded-lg bg-[#FF9900]/15 text-[#FF9900] shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{title}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{desc}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <div className="relative z-10 text-xs text-slate-400 flex flex-wrap gap-3">
          <span>• Identity + JWT</span>
          <span>• Razorpay HMAC-SHA256</span>
          <span>• EF Core SQL Server</span>
          <span>• Framer Motion UI</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:w-1/2 bg-[#F7F8FA] flex items-center justify-center p-6 sm:p-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <div className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-8 shadow-xl">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-6">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#0F1111] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mode === 'register' ? 'bg-white text-[#0F1111] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Create Account
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.form
                key={mode}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-[#0F1111] mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="First and last name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#0F1111] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0F1111] mb-1">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-[#0F1111] mb-1">Account Type</label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                      >
                        <option value="Customer">Customer (Shop &amp; Track Orders)</option>
                        <option value="Seller">Seller (Sell Products &amp; Earn Revenue)</option>
                      </select>
                    </div>

                    {role === 'Seller' && (
                      <div>
                        <label className="block text-xs font-bold text-[#0F1111] mb-1">Store Name</label>
                        <input
                          type="text"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          placeholder="e.g. TechGear Official"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF9900]"
                        />
                      </div>
                    )}
                  </>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] disabled:opacity-60 text-[#0F1111] text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : mode === 'login' ? (
                    <KeyRound className="h-4 w-4" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  {loading ? 'Authenticating...' : mode === 'login' ? 'Sign In to Marketplace' : 'Create Account'}
                </motion.button>
              </motion.form>
            </AnimatePresence>

            <p className="text-[11px] text-slate-500 mt-4 flex items-center justify-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              Protected with ASP.NET Core Identity &amp; JWT
            </p>

            {mode === 'login' && (
              <div className="mt-6 pt-5 border-t border-slate-200">
                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 mb-3">
                  <Sparkles className="h-3.5 w-3.5 text-[#FF9900]" />
                  <span>1-Click Instant Demo Login</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <motion.button
                      key={acc.email}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword(acc.password);
                        performLogin(acc.email, acc.password);
                      }}
                      className={`text-left px-2.5 py-2 rounded-xl bg-gradient-to-br ${acc.color} border transition cursor-pointer`}
                    >
                      <div className="text-xs font-bold text-[#0F1111]">{acc.label}</div>
                      <div className="text-[10px] text-slate-600 font-medium truncate">{acc.badge}</div>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

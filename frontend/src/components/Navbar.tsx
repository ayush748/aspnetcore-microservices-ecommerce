import {
  Heart,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Shield,
  ShoppingCart,
  Store,
  User as UserIcon,
} from 'lucide-react';
import type { User } from '../types';

export type AppView = 'store' | 'customer' | 'seller' | 'admin';

interface Props {
  user: User;
  search: string;
  onSearchChange: (val: string) => void;
  selectedCategory: string;
  categories: string[];
  onCategoryChange: (cat: string) => void;
  activeView: AppView;
  onViewChange: (view: AppView) => void;
  cartCount: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onLogout: () => void;
}

export default function Navbar({
  user,
  search,
  onSearchChange,
  selectedCategory,
  categories,
  onCategoryChange,
  activeView,
  onViewChange,
  cartCount,
  wishlistCount,
  onOpenCart,
  onLogout,
}: Props) {
  const isSellerOrAdmin = user.role === 'Seller' || user.role === 'Admin';
  const isAdmin = user.role === 'Admin';

  return (
    <header className="sticky top-0 z-40 select-none">
      {/* Primary Amazon Header */}
      <div className="bg-[#131921] text-white px-3 sm:px-6 py-2 flex items-center gap-2 sm:gap-4">
        <button
          onClick={() => onViewChange('store')}
          className="flex items-baseline px-2 py-1.5 rounded border border-transparent hover:border-white transition cursor-pointer shrink-0"
        >
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-white">eCommerce</span>
          <span className="text-sm font-semibold text-[#FF9900]">.com</span>
        </button>

        <div className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded border border-transparent hover:border-white transition shrink-0">
          <MapPin className="h-4 w-4 text-slate-300 mt-1" />
          <div className="leading-tight text-left">
            <div className="text-[11px] text-slate-300">Deliver to {user.name}</div>
            <div className="text-xs font-bold text-white">India • Express</div>
          </div>
        </div>

        {/* Search Bar with Category Dropdown */}
        <div className="flex-1 flex items-center h-10 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-[#FF9900] bg-white">
          <select
            value={selectedCategory}
            onChange={(e) => {
              onCategoryChange(e.target.value);
              onViewChange('store');
            }}
            className="hidden sm:block h-full px-2.5 bg-[#E6E6E6] text-[#555] text-xs font-medium border-r border-slate-300 focus:outline-none cursor-pointer"
          >
            <option value="All">All</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (activeView !== 'store') onViewChange('store');
            }}
            placeholder="Search electronics, keyboards, audio, laptops..."
            className="flex-1 h-full px-3 text-sm text-[#0F1111] placeholder-slate-500 focus:outline-none bg-white"
          />
          <button
            type="button"
            onClick={() => onViewChange('store')}
            className="h-full px-4 bg-[#FEBD69] hover:bg-[#F3A847] text-[#0F1111] flex items-center justify-center transition cursor-pointer"
          >
            <Search className="h-5 w-5" />
          </button>
        </div>

        {/* Account */}
        <button
          onClick={() => onViewChange('customer')}
          className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded border border-transparent hover:border-white transition shrink-0 cursor-pointer"
        >
          <div className="leading-tight text-left">
            <div className="text-[11px] text-slate-300">
              Hello, {user.name} ({user.role})
            </div>
            <div className="text-xs font-bold text-white">Orders &amp; Account</div>
          </div>
        </button>

        {/* Wishlist */}
        <button
          onClick={() => onViewChange('customer')}
          className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded border border-transparent hover:border-white text-xs font-semibold text-white transition cursor-pointer shrink-0"
          title="Wishlist"
        >
          <Heart className="h-4 w-4 text-[#FF9900]" />
          <span>{wishlistCount}</span>
        </button>

        {/* Sign Out */}
        <button
          onClick={onLogout}
          className="px-2 py-1.5 rounded border border-transparent hover:border-white text-xs font-medium text-slate-200 flex items-center gap-1 transition cursor-pointer shrink-0"
          title="Sign Out"
        >
          <LogOut className="h-4 w-4 text-[#FF9900]" />
          <span className="hidden xl:inline">Sign Out</span>
        </button>

        {/* Cart */}
        <button
          onClick={onOpenCart}
          className="relative flex items-end gap-1.5 px-2.5 py-1.5 rounded border border-transparent hover:border-white transition cursor-pointer shrink-0"
        >
          <div className="relative">
            <ShoppingCart className="h-7 w-7 text-white" />
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 bg-[#FF9900] text-[#131921] text-xs font-extrabold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
              {cartCount}
            </span>
          </div>
          <span className="hidden sm:inline text-sm font-bold text-white">Cart</span>
        </button>
      </div>

      {/* Secondary Sub-Nav */}
      <div className="bg-[#232F3E] text-white px-3 sm:px-6 py-1.5 flex items-center justify-between gap-4 overflow-x-auto text-xs sm:text-sm">
        <nav className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              onCategoryChange('All');
              onViewChange('store');
            }}
            className={`px-2.5 py-1 rounded border transition flex items-center gap-1.5 cursor-pointer ${
              activeView === 'store' && selectedCategory === 'All'
                ? 'border-white bg-white/10 font-semibold'
                : 'border-transparent hover:border-white'
            }`}
          >
            <Menu className="h-4 w-4" />
            Marketplace
          </button>

          {categories.slice(0, 4).map((cat) => (
            <button
              key={cat}
              onClick={() => {
                onCategoryChange(cat);
                onViewChange('store');
              }}
              className={`hidden md:inline-block px-2.5 py-1 rounded border transition cursor-pointer ${
                activeView === 'store' && selectedCategory === cat
                  ? 'border-white bg-white/10 font-semibold'
                  : 'border-transparent hover:border-white'
              }`}
            >
              {cat}
            </button>
          ))}

          <span className="h-4 w-px bg-slate-600 mx-1" />

          <button
            onClick={() => onViewChange('customer')}
            className={`px-2.5 py-1 rounded border transition flex items-center gap-1.5 cursor-pointer ${
              activeView === 'customer'
                ? 'border-[#FF9900] text-[#FEBD69] bg-white/5 font-semibold'
                : 'border-transparent hover:border-white'
            }`}
          >
            <UserIcon className="h-3.5 w-3.5" />
            Customer Hub
          </button>

          {isSellerOrAdmin && (
            <button
              onClick={() => onViewChange('seller')}
              className={`px-2.5 py-1 rounded border transition flex items-center gap-1.5 cursor-pointer ${
                activeView === 'seller'
                  ? 'border-[#FF9900] text-[#FEBD69] bg-white/5 font-semibold'
                  : 'border-transparent hover:border-white'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Seller Central
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => onViewChange('admin')}
              className={`px-2.5 py-1 rounded border transition flex items-center gap-1.5 cursor-pointer ${
                activeView === 'admin'
                  ? 'border-[#FF9900] text-[#FEBD69] bg-white/5 font-semibold'
                  : 'border-transparent hover:border-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Admin Console
            </button>
          )}
        </nav>

        <div className="hidden xl:flex items-center gap-2 text-xs text-slate-300 shrink-0">
          <Store className="h-3.5 w-3.5 text-[#FF9900]" />
          <span>Razorpay Test Mode • Gateway :5000</span>
          <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />
        </div>
      </div>
    </header>
  );
}

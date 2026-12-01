import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api, clearSession, getStoredSession, saveSession } from './api/client';
import AdminDashboard from './components/AdminDashboard';
import CartDrawer from './components/CartDrawer';
import CustomerDashboard from './components/CustomerDashboard';
import Footer from './components/Footer';
import LoginScreen from './components/LoginScreen';
import Navbar, { type AppView } from './components/Navbar';
import SellerDashboard from './components/SellerDashboard';
import Storefront from './components/Storefront';
import type { CartItem, Product, User, WishlistItem } from './types';

export default function App() {
  const [session, setSession] = useState(() => getStoredSession());
  const [activeView, setActiveView] = useState<AppView>('store');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [products, setProducts] = useState<Product[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const { data } = await api.get<Product[]>('/products');
      setProducts(data);
    } catch {
      toast.error('Failed to load products.');
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchWishlist = async () => {
    if (!session.token) return;
    try {
      const { data } = await api.get<WishlistItem[]>('/wishlist');
      setWishlist(data);
    } catch {
      setWishlist([]);
    }
  };

  useEffect(() => {
    if (session.token) {
      fetchProducts();
      fetchWishlist();
    }
  }, [session.token]);

  const categories = useMemo(() => {
    return Array.from(new Set(products.map((p) => p.category))).sort();
  }, [products]);

  const wishlistIds = useMemo(() => new Set(wishlist.map((w) => w.productId)), [wishlist]);

  const handleLogin = (token: string, user: User) => {
    saveSession(token, user);
    setSession({ token, user });
    setActiveView('store');
  };

  const handleLogout = () => {
    clearSession();
    setSession({ token: null, user: null });
    setCart([]);
    setWishlist([]);
    toast.info('Signed out');
  };

  const handleToggleWishlist = async (productId: number) => {
    try {
      if (wishlistIds.has(productId)) {
        await api.delete(`/wishlist/${productId}`);
        setWishlist((prev) => prev.filter((w) => w.productId !== productId));
        toast.info('Removed from Wishlist');
      } else {
        await api.post(`/wishlist/${productId}`);
        toast.success('Saved to Wishlist');
        fetchWishlist();
      }
    } catch {
      toast.error('Failed to update wishlist.');
    }
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.quantity, existing.qty + qty);
        return prev.map((i) => (i.product.id === product.id ? { ...i, qty: nextQty } : i));
      }
      return [...prev, { product, qty: Math.min(product.quantity, qty) }];
    });
    toast.success(`Added ${product.name} to Cart`);
  };

  const handleBuyNow = (product: Product) => {
    handleAddToCart(product, 1);
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: number, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, qty: Math.min(i.product.quantity, nextQty) } : i
      )
    );
  };

  const handleRemoveFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  if (!session.token || !session.user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen bg-[#EAEDED] text-[#0F1111] flex flex-col">
      <Navbar
        user={session.user}
        search={search}
        onSearchChange={setSearch}
        selectedCategory={selectedCategory}
        categories={categories}
        onCategoryChange={setSelectedCategory}
        activeView={activeView}
        onViewChange={setActiveView}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        onOpenCart={() => setCartOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activeView === 'store' && (
          <Storefront
            products={products}
            loading={loadingProducts}
            search={search}
            selectedCategory={selectedCategory}
            categories={categories}
            wishlistIds={wishlistIds}
            onCategoryChange={setSelectedCategory}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onRefreshProducts={fetchProducts}
          />
        )}

        {activeView === 'customer' && (
          <CustomerDashboard
            user={session.user}
            onUserUpdated={(u) => {
              saveSession(session.token!, u);
              setSession({ token: session.token, user: u });
            }}
            wishlist={wishlist}
            onRemoveWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
          />
        )}

        {activeView === 'seller' && (
          <SellerDashboard
            user={session.user}
            products={products}
            onRefreshProducts={fetchProducts}
          />
        )}

        {activeView === 'admin' && <AdminDashboard />}
      </main>

      <Footer />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        user={session.user}
        items={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemove={handleRemoveFromCart}
        onOrderSuccess={() => {
          setCart([]);
          setCartOpen(false);
          fetchProducts();
          setActiveView('customer');
        }}
      />
    </div>
  );
}

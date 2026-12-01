import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Cpu,
  HardDrive,
  Headphones,
  Heart,
  Keyboard,
  Laptop,
  Monitor,
  Mouse,
  Package,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Star,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import type { Product, Review } from '../types';
import ProductImage from './ProductImage';

export function getProductVisual(name: string, category: string) {
  const lower = `${name} ${category}`.toLowerCase();
  if (lower.includes('keyboard')) return { Icon: Keyboard, bg: 'from-slate-100 to-indigo-50', color: 'text-indigo-600' };
  if (lower.includes('mouse')) return { Icon: Mouse, bg: 'from-slate-100 to-amber-50', color: 'text-amber-600' };
  if (lower.includes('laptop') || lower.includes('macbook') || lower.includes('computer')) return { Icon: Laptop, bg: 'from-slate-100 to-sky-50', color: 'text-sky-600' };
  if (lower.includes('monitor') || lower.includes('display')) return { Icon: Monitor, bg: 'from-slate-100 to-emerald-50', color: 'text-emerald-600' };
  if (lower.includes('headphone') || lower.includes('earbud') || lower.includes('audio')) return { Icon: Headphones, bg: 'from-slate-100 to-purple-50', color: 'text-purple-600' };
  if (lower.includes('ssd') || lower.includes('storage')) return { Icon: HardDrive, bg: 'from-slate-100 to-teal-50', color: 'text-teal-600' };
  if (lower.includes('phone')) return { Icon: Smartphone, bg: 'from-slate-100 to-rose-50', color: 'text-rose-600' };
  if (lower.includes('cpu') || lower.includes('chip')) return { Icon: Cpu, bg: 'from-slate-100 to-cyan-50', color: 'text-cyan-600' };
  return { Icon: Package, bg: 'from-slate-100 to-slate-200/70', color: 'text-slate-600' };
}

function AmazonPrice({ price }: { price: number }) {
  const num = Number(price || 0).toFixed(2);
  const [whole, cents] = num.split('.');
  return (
    <div className="inline-flex items-start text-[#0F1111] leading-none">
      <span className="text-xs font-medium mt-1 mr-0.5">₹</span>
      <span className="text-2xl font-bold tracking-tight">{Number(whole).toLocaleString('en-IN')}</span>
      <span className="text-xs font-medium mt-1">{cents}</span>
    </div>
  );
}

interface Props {
  products: Product[];
  loading: boolean;
  search: string;
  selectedCategory: string;
  categories: string[];
  wishlistIds: Set<number>;
  onCategoryChange: (cat: string) => void;
  onToggleWishlist: (productId: number) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onBuyNow: (product: Product) => void;
  onRefreshProducts: () => void;
}

export default function Storefront({
  products,
  loading,
  search,
  selectedCategory,
  categories,
  wishlistIds,
  onCategoryChange,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onRefreshProducts,
}: Props) {
  const [sortBy, setSortBy] = useState('featured');
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [detailQty, setDetailQty] = useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!selectedProduct) return;
    api.get<Review[]>(`/products/${selectedProduct.id}/reviews`).then((r) => setReviews(r.data)).catch(() => setReviews([]));
    api.get<Product[]>(`/products/${selectedProduct.id}/recommendations`).then((r) => setRecommendations(r.data)).catch(() => setRecommendations([]));
  }, [selectedProduct]);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => {
      const term = search.toLowerCase();
      const matchesSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.brand.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term);
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesStock = inStockOnly ? p.quantity > 0 : true;
      const matchesRating = p.averageRating >= minRating;
      const matchesPrice = maxPrice ? Number(p.price) <= Number(maxPrice) : true;
      return matchesSearch && matchesCat && matchesStock && matchesRating && matchesPrice;
    });

    if (sortBy === 'price_asc') list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
    else if (sortBy === 'price_desc') list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
    else if (sortBy === 'rating') list = [...list].sort((a, b) => b.averageRating - a.averageRating);
    return list;
  }, [products, search, selectedCategory, inStockOnly, minRating, maxPrice, sortBy]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSubmittingReview(true);
    try {
      const { data } = await api.post<Review>(`/products/${selectedProduct.id}/reviews`, {
        rating: newRating,
        comment: newComment,
      });
      setReviews((prev) => [data, ...prev]);
      setNewComment('');
      toast.success('Review submitted!');
      onRefreshProducts();
    } catch {
      toast.error('Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div>
      {/* Hero Banner */}
      <div className="relative bg-gradient-to-b from-[#232F3E] via-[#2C3E50] to-[#EAEDED] pt-7 pb-24 px-4 sm:px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="bg-gradient-to-r from-[#131921] via-[#1E293B] to-[#0F172A] rounded-2xl p-6 sm:p-10 text-white shadow-2xl border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF9900]/20 text-[#FEBD69] text-xs font-semibold mb-3 border border-[#FF9900]/30">
                <Zap className="h-3.5 w-3.5" />
                Live SQL Server • Cloudinary • Razorpay
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
                Shop Verified Tech &amp; Workspace Gear
              </h1>
              <p className="text-sm sm:text-base text-slate-300 mt-2">
                Discover products from approved sellers with real-time SQL Server inventory, verified customer reviews, wishlist sync, and instant Razorpay checkout.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {['All', ...categories].slice(0, 5).map((cat) => (
                <motion.button
                  key={cat}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onCategoryChange(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#FEBD69] text-[#0F1111] shadow'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {cat}
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 -mt-16 relative z-10">
        {/* Filter & Sort Bar */}
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 mb-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-[#0F1111] flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF9900]" />
              {filteredProducts.length} results
            </span>

            <select
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="px-2.5 py-1.5 rounded-md bg-[#F0F2F2] border border-slate-300 text-[#0F1111] font-medium cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-md bg-[#F0F2F2] border border-slate-300 text-[#0F1111] font-medium cursor-pointer"
            >
              <option value={0}>Any Rating</option>
              <option value={4}>4★ &amp; Up</option>
              <option value={4.5}>4.5★ &amp; Up</option>
            </select>

            <input
              type="number"
              min={0}
              placeholder="Max ₹ Price"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-28 px-2.5 py-1.5 rounded-md bg-white border border-slate-300 text-[#0F1111]"
            />

            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#FF9900]"
              />
              In Stock Only
            </label>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label className="text-slate-600 font-medium">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-2.5 py-1.5 rounded-md bg-[#F0F2F2] border border-slate-300 text-[#0F1111] font-medium cursor-pointer"
            >
              <option value="featured">Featured</option>
              <option value="rating">Avg. Customer Review</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-xl p-5 border border-slate-200 animate-pulse h-80" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-14 text-center shadow-sm">
            <Package className="h-12 w-12 mx-auto text-slate-400 mb-3" />
            <h2 className="text-lg font-bold text-[#0F1111]">No matching products found</h2>
            <p className="text-sm text-slate-600 mt-1">Try adjusting your filters or search query.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product, idx) => {
              const outOfStock = product.quantity <= 0;
              const lowStock = product.quantity > 0 && product.quantity <= 10;
              const isWishlisted = wishlistIds.has(product.id);

              return (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.3) }}
                  whileHover={{ y: -4 }}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:shadow-xl transition-shadow"
                >
                  <div>
                    <div className="relative w-full h-52 bg-slate-100 overflow-hidden group">
                      <span className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-xs text-[11px] font-semibold text-slate-800 border border-slate-200 shadow-xs">
                        {product.category}
                      </span>
                      <motion.button
                        whileTap={{ scale: 0.85 }}
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/95 hover:bg-white border border-slate-200 shadow-xs transition cursor-pointer"
                        title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isWishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                          }`}
                        />
                      </motion.button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(product);
                          setDetailQty(1);
                        }}
                        className="w-full h-full cursor-pointer block"
                      >
                        <ProductImage
                          src={product.imageUrl}
                          name={product.name}
                          category={product.category}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </button>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                        {product.brand}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProduct(product);
                          setDetailQty(1);
                        }}
                        className="text-left text-sm font-semibold text-[#0F1111] hover:text-[#C45500] line-clamp-2 transition cursor-pointer"
                      >
                        {product.name}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center text-[#FFA41C]">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3.5 w-3.5 ${
                                s <= Math.round(product.averageRating) ? 'fill-current' : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-[#007185] font-medium">
                          {product.averageRating.toFixed(1)} ({product.reviewCount})
                        </span>
                      </div>

                      <div className="pt-1">
                        <AmazonPrice price={product.price} />
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <span className="font-extrabold italic text-[#00A8E1]">prime</span>
                        <Truck className="h-3.5 w-3.5 text-slate-500" />
                        <span>FREE delivery</span>
                      </div>

                      <div className="text-xs font-medium pt-0.5">
                        {outOfStock ? (
                          <span className="text-[#B12704]">Currently unavailable</span>
                        ) : lowStock ? (
                          <span className="text-[#B12704]">Only {product.quantity} left in stock</span>
                        ) : (
                          <span className="text-[#007600]">In Stock ({product.quantity})</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-0 space-y-2">
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onAddToCart(product, 1)}
                      className="w-full py-2 px-4 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] disabled:bg-slate-200 disabled:text-slate-400 text-[#0F1111] text-xs font-medium shadow-xs transition cursor-pointer"
                    >
                      Add to Cart
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onBuyNow(product)}
                      className="w-full py-2 px-4 rounded-full bg-[#FFA41C] hover:bg-[#FA8900] disabled:bg-slate-100 disabled:text-slate-400 text-[#0F1111] text-xs font-medium shadow-xs transition cursor-pointer"
                    >
                      Buy Now
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Product Detail + Reviews + Recommendations Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: 'spring', damping: 24, stiffness: 300 }}
              className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#F7F8FA]">
                <span className="text-sm font-semibold text-slate-700">
                  {selectedProduct.brand} • {selectedProduct.category}
                </span>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-xl overflow-hidden bg-slate-100 h-72 md:h-80 border border-slate-200">
                    <ProductImage
                      src={selectedProduct.imageUrl}
                      name={selectedProduct.name}
                      category={selectedProduct.category}
                      className="w-full h-full object-cover"
                      iconClassName="h-28 w-28"
                    />
                  </div>

                  <div className="flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <h2 className="text-xl font-bold text-[#0F1111]">{selectedProduct.name}</h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {selectedProduct.description || 'High quality product from an approved marketplace seller.'}
                      </p>

                      <div className="border-t border-b border-slate-200 py-3">
                        <AmazonPrice price={selectedProduct.price} />
                        <div className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#007600]" />
                          <span>FREE Returns &amp; Razorpay Buyer Protection</span>
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 space-y-1">
                        <div>
                          <span className="font-semibold text-[#0F1111]">Sold by:</span>{' '}
                          {selectedProduct.createdBy?.storeName ||
                            selectedProduct.createdBy?.name ||
                            `Seller #${selectedProduct.createdByUserId}`}
                        </div>
                        <div>
                          <span className="font-semibold text-[#0F1111]">Availability:</span>{' '}
                          {selectedProduct.quantity > 0
                            ? `${selectedProduct.quantity} units in stock`
                            : 'Out of Stock'}
                        </div>
                      </div>
                    </div>

                    {selectedProduct.quantity > 0 && (
                      <div className="flex items-center gap-3 pt-2">
                        <select
                          value={detailQty}
                          onChange={(e) => setDetailQty(Number(e.target.value))}
                          className="px-3 py-2 rounded-lg bg-[#F0F2F2] border border-slate-300 text-xs font-medium"
                        >
                          {Array.from({ length: Math.min(selectedProduct.quantity, 10) }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>Qty: {n}</option>
                          ))}
                        </select>

                        <motion.button
                          whileTap={{ scale: 0.97 }}
                          onClick={() => {
                            onAddToCart(selectedProduct, detailQty);
                            setSelectedProduct(null);
                          }}
                          className="flex-1 py-2.5 px-4 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <ShoppingCart className="h-4 w-4" />
                          Add to Cart
                        </motion.button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recommendations */}
                {recommendations.length > 0 && (
                  <div className="border-t border-slate-200 pt-6">
                    <h3 className="text-base font-bold text-[#0F1111] mb-3">
                      Customers who viewed this also viewed
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {recommendations.map((rec) => (
                        <button
                          key={rec.id}
                          onClick={() => setSelectedProduct(rec)}
                          className="text-left border border-slate-200 rounded-lg p-2.5 hover:shadow transition cursor-pointer"
                        >
                          <div className="h-24 rounded overflow-hidden bg-slate-100 mb-2">
                            <ProductImage
                              src={rec.imageUrl}
                              name={rec.name}
                              category={rec.category}
                              className="w-full h-full object-cover"
                              iconClassName="h-9 w-9"
                            />
                          </div>
                          <div className="text-xs font-semibold text-[#0F1111] line-clamp-1">{rec.name}</div>
                          <div className="text-xs font-bold text-[#B12704] mt-1">
                            ₹{Number(rec.price).toLocaleString('en-IN')}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Reviews */}
                <div className="border-t border-slate-200 pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-base font-bold text-[#0F1111] mb-3">Write a customer review</h3>
                    <form onSubmit={handleSubmitReview} className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Rating</label>
                        <select
                          value={newRating}
                          onChange={(e) => setNewRating(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        >
                          {[5, 4, 3, 2, 1].map((r) => (
                            <option key={r} value={r}>{r} Stars</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Comment</label>
                        <textarea
                          rows={3}
                          required
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Share your experience with this product..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="px-4 py-2 rounded-lg bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-semibold text-[#0F1111] cursor-pointer"
                      >
                        {submittingReview ? 'Submitting...' : 'Submit Review'}
                      </button>
                    </form>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[#0F1111] mb-3">
                      Customer Reviews ({reviews.length})
                    </h3>
                    {reviews.length === 0 ? (
                      <p className="text-xs text-slate-500">No reviews yet. Be the first to review!</p>
                    ) : (
                      <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                        {reviews.map((rev) => (
                          <div key={rev.id} className="border border-slate-200 rounded-lg p-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-[#0F1111]">{rev.userName}</span>
                              <span className="text-[#FFA41C] font-bold">{'★'.repeat(rev.rating)}</span>
                            </div>
                            <p className="text-xs text-slate-700 mt-1">{rev.comment}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

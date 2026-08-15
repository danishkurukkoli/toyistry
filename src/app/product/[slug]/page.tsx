"use client";

import React, { use, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, Heart, ShoppingCart, Truck, Shield, Check, Minus, Plus, Share2, Lock } from "lucide-react";
import { fetchProductBySlug, fetchProducts, fetchReviewsByProductId } from "@/lib/api";
import { categories } from "@/lib/data";
import { Product, ProductVariant, Review, PackTier } from "@/lib/types";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useSettings } from "@/context/SettingsContext";
import ProductCard from "@/components/ProductCard";
import AutoScrollRow from "@/components/AutoScrollRow";
import { trackEvent } from "@/lib/tracking";
import { fbViewContent, fbAddToCart } from "@/lib/meta-pixel";
import ProductBadges from "@/components/pdp/ProductBadges";
import PurchaseProof from "@/components/pdp/PurchaseProof";
import PackPicker from "@/components/pdp/PackPicker";
import VariantOffer from "@/components/pdp/VariantOffer";
import VideoReels from "@/components/pdp/VideoReels";
import { useToast, ToastViewport } from "@/components/Toast";

const DEFAULT_PACK_TIERS: PackTier[] = [
  { quantity: 1, label: "Single" },
  { quantity: 2, label: "Pack of 2" },
  { quantity: 3, label: "Pack of 3" },
];

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | undefined>();
  const [selectedSize, setSelectedSize] = useState<string | undefined>();
  const [quantity, setQuantity] = useState(1);
  // Pack options: chosen pack size and the color assigned to each unit in the pack.
  const [packQty, setPackQty] = useState(1);
  // Mix-and-match bundle: the colors the customer has tapped into the pack (length ≤ packQty).
  const [packColors, setPackColors] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"description" | "features" | "reviews">("description");
  const { addItem, checkoutViaShopify, isShopifyEnabled, items: cartItems } = useCart();
  const { toast, showToast, dismissToast } = useToast();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewContent, setReviewContent] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);
  const [deliveryPin, setDeliveryPin] = useState("");
  const [deliveryEstimate, setDeliveryEstimate] = useState<{ days: string; label: string; minDate: string; maxDate: string } | null>(null);
  const [deliveryLoading, setDeliveryLoading] = useState(false);

  useEffect(() => {
    fetchProductBySlug(slug).then((p) => {
      if (p) setProduct(p);
      setLoading(false);
    });
  }, [slug]);

  // When a product with pack options loads, default the pack to its first tier.
  useEffect(() => {
    if (product?.packOptionsEnabled) {
      const tiers = product.packTiers && product.packTiers.length > 0 ? product.packTiers : DEFAULT_PACK_TIERS;
      const q = tiers[0]?.quantity || 1;
      setPackQty(q);
      setPackColors([]);
    }
  }, [product]);

  useEffect(() => {
    if (product) {
      trackEvent("product_view", { productId: product.id, productName: product.name, page: `/product/${slug}` });
      fbViewContent({ id: product.id, name: product.name, price: product.price, category: product.category });
      fetchProducts({ category: product.category }).then((all) => {
        setRelatedProducts(all.filter((p) => p.id !== product.id));
      });
      // Capped server-side instead of fetching the whole catalog just to show 20 —
      // request a small buffer since the current product/category get filtered out client-side.
      fetchProducts({ limit: 30 }).then((all) => {
        setSuggestedProducts(all.filter((p) => p.id !== product.id && p.category !== product.category).slice(0, 20));
      });
      fetchReviewsByProductId(product.id).then(setReviews);
    }
  }, [product, slug]);
  const { isInWishlist, toggleItem } = useWishlist();
  const { formatPrice, settings } = useSettings();

  // The Features tab is toggled from Admin → Settings. It's also skipped when a
  // product simply has no features listed, so it can never render an empty panel.
  const showFeatures = settings.productFeaturesEnabled && (product?.features?.length ?? 0) > 0;
  const visibleTabs = (["description", "features", "reviews"] as const).filter(
    (t) => t !== "features" || showFeatures
  );
  // If the active tab has just been hidden, fall back to the description.
  const currentTab = visibleTabs.includes(activeTab) ? activeTab : "description";

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20">
        <div className="animate-pulse grid md:grid-cols-2 gap-12">
          <div className="bg-zinc-200 rounded-xl aspect-square" />
          <div className="space-y-4 py-8">
            <div className="h-6 bg-zinc-200 rounded w-1/3" />
            <div className="h-8 bg-zinc-200 rounded w-2/3" />
            <div className="h-4 bg-zinc-200 rounded w-1/4" />
            <div className="h-20 bg-zinc-200 rounded w-full mt-6" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Link href="/products" className="mt-4 inline-block text-sm text-zinc-500 hover:text-zinc-900">
          Browse all products &rarr;
        </Link>
      </div>
    );
  }

  const inWishlist = isInWishlist(product.id);

  const hasColors = !!(product.colors && product.colors.length > 0);
  const hasSizes = !!(product.sizes && product.sizes.length > 0);
  const hasVariants = !!(product.variants && product.variants.length > 0);

  // Pack options (merchant-controlled per product).
  const packEnabled = !!product.packOptionsEnabled;
  const packTiers = product.packTiers && product.packTiers.length > 0 ? product.packTiers : DEFAULT_PACK_TIERS;

  // In pack mode the "active" color (for image/price preview) is the first unit's color;
  // otherwise it's the single selected color.
  const activeColor = packEnabled && hasColors ? packColors[0] : selectedColor;

  // Find the matching variant based on active color/size
  const selectedVariant: ProductVariant | undefined = product.variants?.find(
    (v) =>
      (!v.color || v.color === activeColor) &&
      (!v.size || v.size === selectedSize)
  );

  const needsVariantSelection = hasVariants && ((!selectedColor && hasColors) || (!selectedSize && hasSizes));

  const effectivePrice = selectedVariant?.price ?? product.price;
  const effectiveCompareAt = selectedVariant?.compareAtPrice ?? product.compareAtPrice;
  const isOutOfStock = !product.inStock || (hasVariants && selectedVariant !== undefined && selectedVariant.inStock === false);
  const isDisabled = isOutOfStock;

  const discount = effectiveCompareAt
    ? Math.round(((effectiveCompareAt - effectivePrice) / effectiveCompareAt) * 100)
    : 0;

  // Collect images for the active color from all variants that match
  const colorImages: string[] = activeColor && product.variants
    ? product.variants
        .filter((v) => v.color === activeColor && v.images && v.images.length > 0)
        .flatMap((v) => v.images)
    : [];
  const displayImages = colorImages.length > 0 ? colorImages : product.images;

  // Is a given color entirely out of stock across its variants?
  const colorOOS = (color: string) => {
    const cv = product.variants?.filter((v) => v.color === color) || [];
    return cv.length > 0 && cv.every((v) => v.inStock === false);
  };

  // Update pack size; trim picks that no longer fit the smaller pack.
  const selectPackTier = (q: number) => {
    setPackQty(q);
    setPackColors((prev) => prev.slice(0, q));
  };

  // Tap a swatch to add it to the bundle. Pack of 1 replaces; larger packs fill up to packQty.
  const addPackColor = (color: string) => {
    setPackColors((prev) => {
      if (packQty === 1) return [color];
      if (prev.length >= packQty) return prev;
      return [...prev, color];
    });
    setSelectedImage(0);
  };

  // Remove one unit of a color from the bundle.
  const removePackColor = (color: string) => {
    setPackColors((prev) => {
      const idx = prev.lastIndexOf(color);
      if (idx === -1) return prev;
      return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
    });
  };

  const resolveVariant = (color?: string, size?: string): ProductVariant | undefined =>
    product.variants?.find((v) => (!v.color || v.color === color) && (!v.size || v.size === size));

  // Validate the pack selection and, if valid, add each unit to the cart
  // (grouped by color so identical colors merge into one line). Returns success.
  const commitPackToCart = (): boolean => {
    if (hasColors && packColors.length < packQty) {
      showToast(
        packQty > 1
          ? `Please pick ${packQty} colors for your pack (you've picked ${packColors.length}).`
          : "Please choose a color."
      );
      return false;
    }
    if (hasSizes && !selectedSize) {
      showToast("Please select a size.");
      return false;
    }
    if (isOutOfStock) return false;

    // If the chosen tier has a custom bundle price, charge that (spread per unit).
    const tier = packTiers.find((t) => t.quantity === packQty);
    const perUnitOverride =
      tier && typeof tier.price === "number" && tier.price > 0 && packQty > 0
        ? Math.round((tier.price / packQty) * 100) / 100
        : undefined;

    const groups = new Map<string, number>();
    if (hasColors) {
      packColors.forEach((c) => groups.set(c, (groups.get(c) || 0) + 1));
    } else {
      groups.set("__nocolor__", packQty);
    }
    groups.forEach((qty, key) => {
      const color = key === "__nocolor__" ? undefined : key;
      const variant = resolveVariant(color, selectedSize);
      addItem(product, qty, color, selectedSize, variant?._id, perUnitOverride);
    });
    fbAddToCart({ id: product.id, name: product.name, price: effectivePrice, quantity: packQty });
    return true;
  };

  const handleAddToCart = () => {
    if (packEnabled) {
      commitPackToCart();
      return;
    }
    if (needsVariantSelection) {
      const missing = [];
      if (!selectedColor && hasColors) missing.push("color");
      if (!selectedSize && hasSizes) missing.push("size");
      showToast(`Please select a ${missing.join(" and ")} before adding to cart.`);
      return;
    }
    addItem(product, quantity, selectedColor, selectedSize, selectedVariant?._id);
    fbAddToCart({ id: product.id, name: product.name, price: effectivePrice, quantity });
  };

  // Shared Buy Now: add to cart (pack-aware) and return whether to proceed to checkout.
  const buyNowAdd = (): boolean => {
    if (packEnabled) return commitPackToCart();
    if (needsVariantSelection) {
      const missing = [];
      if (!selectedColor && hasColors) missing.push("color");
      if (!selectedSize && hasSizes) missing.push("size");
      showToast(`Please select a ${missing.join(" and ")} before purchasing.`);
      return false;
    }
    if (isOutOfStock) return false;
    addItem(product, quantity, selectedColor, selectedSize, selectedVariant?._id);
    return true;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 pb-40 lg:pb-8">
      {/* Breadcrumb */}
      <nav className="text-xs sm:text-sm text-zinc-500 mb-4 sm:mb-6">
        <Link href="/" className="hover:text-zinc-900">Home</Link>
        {" / "}
        <Link href="/products" className="hover:text-zinc-900">Shop</Link>
        {" / "}
        <Link href={`/category/${product.category}`} className="hover:text-zinc-900">
          {categories.find((c) => c.slug === product.category)?.name ?? product.category}
        </Link>
        {" / "}
        <span className="text-zinc-900">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-2 gap-6 lg:gap-12">
        {/* Image Gallery */}
        <div>
          <div className="relative aspect-square rounded-3xl overflow-hidden bg-cream-100 border-2 border-zinc-100 mb-3 sm:mb-4">
            <Image
              src={displayImages[selectedImage] || displayImages[0]}
              alt={product.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
            {discount > 0 && (
              <span className="absolute top-3 left-3 sm:top-4 sm:left-4 px-3 py-1.5 bg-coral-500 text-white text-xs sm:text-sm font-extrabold rounded-full sticker">
                {discount}% off
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-3 gap-2 sm:gap-3">
            {displayImages.map((img, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedImage(idx)}
                className={`relative aspect-square rounded-2xl overflow-hidden bg-cream-100 border-2 transition-colors ${
                  selectedImage === idx ? "border-coral-500" : "border-zinc-100 hover:border-zinc-300"
                }`}
              >
                <Image src={img} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {product.inStock ? (
              <span className="flex items-center gap-1 text-[10px] sm:text-xs text-green-600 font-medium">
                <span className="sm:hidden"><Check size={10} /></span>
                <span className="hidden sm:inline"><Check size={12} /></span>
                In Stock
              </span>
            ) : (
              <span className="text-[10px] sm:text-xs text-red-500 font-medium">Out of Stock</span>
            )}
            {product.prepaidOnly && (
              <span className="text-[10px] sm:text-xs bg-amber-100 text-amber-700 font-medium px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-full">Prepaid Only</span>
            )}
            {product.fullCod && !product.prepaidOnly && (
              <span className="text-[10px] sm:text-xs bg-green-100 text-green-700 font-medium px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded-full">COD Available (No Advance)</span>
            )}
          </div>

          {/* Feature 01 — Product Badges & Labels */}
          <ProductBadges product={product} className="mb-2.5" />

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900">{product.name}</h1>

          {/* Rating */}
          <div className="flex items-center gap-1.5 sm:gap-2 mt-2 sm:mt-3">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <span key={i}>
                  <span className="sm:hidden"><Star size={12} className={i < Math.floor(product.rating) ? "text-amber-400 fill-amber-400" : "text-zinc-300"} /></span>
                  <span className="hidden sm:inline"><Star size={16} className={i < Math.floor(product.rating) ? "text-amber-400 fill-amber-400" : "text-zinc-300"} /></span>
                </span>
              ))}
            </div>
            <span className="text-xs sm:text-sm text-zinc-600">{product.rating}</span>
            <span className="text-xs sm:text-sm text-zinc-400">({product.reviewCount} reviews)</span>
          </div>

          {/* Price */}
          <div className="flex items-baseline gap-2 sm:gap-3 mt-3 sm:mt-4">
            <span className="text-2xl sm:text-3xl font-bold text-slate-900">{formatPrice(effectivePrice)}</span>
            {effectiveCompareAt && (
              <>
                <span className="text-sm sm:text-lg text-zinc-400 line-through">{formatPrice(effectiveCompareAt)}</span>
                <span className="text-xs sm:text-sm font-semibold text-red-500">Save {formatPrice(effectiveCompareAt - effectivePrice)}</span>
              </>
            )}
          </div>

          {/* Feature 02 — Real-Time Purchase Proof */}
          <PurchaseProof product={product} />

          {/* Variant stock indicator */}
          {product.variants && product.variants.length > 0 && selectedVariant && selectedVariant.inStock === false && (
            <div className="mt-2">
              <span className="text-sm font-medium text-red-500">Out of stock for this variant</span>
            </div>
          )}

          <p className="text-sm sm:text-base text-zinc-600 mt-3 sm:mt-4 leading-relaxed">{product.description}</p>

          {/* Color Selector (single-select; pack mode uses per-unit pickers below) */}
          {!packEnabled && product.colors && product.colors.length > 0 && (
            <div className="mt-5 sm:mt-7">
              <p className="text-sm sm:text-base font-semibold text-zinc-900 mb-2.5 sm:mb-3">
                Choose Color: <span className="font-normal text-zinc-500">{selectedColor || "— Please select —"}</span>
              </p>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {product.colors.map((color) => {
                  const isColorOOS = colorOOS(color);
                  return (
                    <button
                      key={color}
                      onClick={() => { setSelectedColor(color); setSelectedImage(0); }}
                      disabled={isColorOOS}
                      className={`px-4 py-2.5 sm:px-5 sm:py-3 border-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                        isColorOOS
                          ? "border-zinc-200 text-zinc-300 cursor-not-allowed line-through bg-zinc-50"
                          : selectedColor === color
                          ? "border-zinc-900 bg-zinc-900 text-white shadow-md scale-105"
                          : "border-zinc-300 text-zinc-700 hover:border-zinc-500 hover:shadow-sm bg-white"
                      }`}
                    >
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="mt-5 sm:mt-7">
              <p className="text-sm sm:text-base font-semibold text-zinc-900 mb-2.5 sm:mb-3">
                Choose Size: <span className="font-normal text-zinc-500">{selectedSize || "— Please select —"}</span>
              </p>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                {product.sizes.map((size) => {
                  const sizeVariant = product.variants?.find(
                    (v) => v.size === size && (!selectedColor || v.color === selectedColor)
                  );
                  const sizeOOS = sizeVariant !== undefined && sizeVariant.inStock === false;
                  return (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      disabled={sizeOOS}
                      className={`min-w-[3rem] sm:min-w-[3.5rem] h-11 sm:h-12 px-4 sm:px-5 border-2 rounded-xl text-sm sm:text-base font-semibold transition-all ${
                        sizeOOS
                          ? "border-zinc-200 text-zinc-300 cursor-not-allowed line-through bg-zinc-50"
                          : selectedSize === size
                          ? "border-zinc-900 bg-zinc-900 text-white shadow-md scale-105"
                          : "border-zinc-300 text-zinc-700 hover:border-zinc-500 hover:shadow-sm bg-white"
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pack options + per-unit color assignment (merchant-enabled per product) */}
          {packEnabled && (
            <PackPicker
              tiers={packTiers}
              packQty={packQty}
              onSelectTier={selectPackTier}
              unitPrice={effectivePrice}
              unitCompareAt={effectiveCompareAt}
              formatPrice={formatPrice}
              colors={hasColors ? product.colors : []}
              packColors={packColors}
              onAddColor={addPackColor}
              onRemoveColor={removePackColor}
              colorOOS={colorOOS}
            />
          )}

          {/* Quantity & Add to Cart */}
          <div className="flex items-center gap-3 sm:gap-4 mt-6 sm:mt-8">
            {!packEnabled && (
              <div className="flex items-center border-2 border-zinc-200 rounded-full">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  aria-label="Decrease quantity"
                  className="px-4 py-3.5 sm:p-3 hover:bg-zinc-50 transition-colors"
                >
                  <Minus size={16} />
                </button>
                <span className="px-4 sm:px-5 text-sm sm:text-base font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  aria-label="Increase quantity"
                  className="px-4 py-3.5 sm:p-3 hover:bg-zinc-50 transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            )}
            <button
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`flex-1 py-4 text-sm sm:text-base font-extrabold rounded-full flex items-center justify-center gap-2 transition-colors ${
                isOutOfStock
                  ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                  : "bg-zinc-900 text-white hover:bg-zinc-800"
              }`}
            >
              <ShoppingCart size={18} />
              {isOutOfStock ? "Out of stock" : "Add to cart"}
            </button>
            <button
              onClick={() => toggleItem(product)}
              aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
              className={`p-4 border-2 rounded-full transition-colors ${
                inWishlist
                  ? "bg-coral-50 border-coral-200 text-coral-500"
                  : "border-zinc-200 text-zinc-500 hover:border-zinc-400"
              }`}
            >
              <Heart size={20} fill={inWishlist ? "currentColor" : undefined} />
            </button>
          </div>

          {/* Buy Now.
              Buy Now adds to the same cart, so a shopper who already had items would
              otherwise land straight on the payment step owing for all of them — they
              tapped "Buy Now" on one ₹449 watch and get billed the whole basket. When
              the cart isn't empty we route to /cart so they review and adjust first;
              only a genuinely empty cart gets the express jump to checkout. */}
          {(() => {
            const hadOtherItems = cartItems.length > 0;
            const destination = hadOtherItems ? "/cart" : "/checkout";
            const label = hadOtherItems ? "Buy now — review cart" : "Buy now";
            const classes = `block w-full py-4 mt-3 text-sm sm:text-base font-extrabold rounded-full text-center transition-colors ${
              isOutOfStock
                ? "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                : "bg-coral-500 text-white hover:bg-coral-600 shadow-lg shadow-coral-500/30"
            }`;
            return isShopifyEnabled ? (
              <button
                onClick={() => {
                  if (!buyNowAdd()) return;
                  setTimeout(() => checkoutViaShopify(), 100);
                }}
                disabled={isOutOfStock}
                className={classes}
              >
                Buy Now
              </button>
            ) : (
              <Link
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (!buyNowAdd()) return;
                  window.location.href = destination;
                }}
                className={classes}
              >
                {label}
              </Link>
            );
          })()}

          {/* Feature 04 — Product-page offer nudge (text controlled from admin Settings) */}
          <VariantOffer />

          {/* Delivery Estimate */}
          <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Check Delivery</p>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter PIN code"
                value={deliveryPin}
                onChange={(e) => setDeliveryPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                disabled={deliveryPin.length !== 6 || deliveryLoading}
                onClick={async () => {
                  setDeliveryLoading(true);
                  setDeliveryEstimate(null);
                  try {
                    const res = await fetch(`/api/pincode?pincode=${deliveryPin}`);
                    const data = await res.json();
                    if (data.state) {
                      const s = data.state.toLowerCase();
                      let days = "6–10";
                      let label = data.state;
                      if (s.includes("kerala")) { days = "3–4"; label = "Kerala"; }
                      else if (s.includes("tamil") || s.includes("karnataka")) { days = "4–5"; label = s.includes("tamil") ? "Tamil Nadu" : "Karnataka"; }
                      else if (s.includes("andhra") || s.includes("telangana") || s.includes("goa")) { days = "5–6"; }
                      else if (s.includes("maharashtra")) { days = "7–8"; label = "Maharashtra"; }
                      const today = new Date();
                      const minDate = new Date(today); minDate.setDate(today.getDate() + parseInt(days));
                      const maxDate = new Date(today); maxDate.setDate(today.getDate() + parseInt(days.split("–")[1] || days));
                      const fmt = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
                      setDeliveryEstimate({ days, label, minDate: fmt(minDate), maxDate: fmt(maxDate) });
                    } else {
                      setDeliveryEstimate({ days: "6–10", label: "your location", minDate: "", maxDate: "" });
                    }
                  } catch { setDeliveryEstimate({ days: "6–10", label: "your location", minDate: "", maxDate: "" }); }
                  setDeliveryLoading(false);
                }}
                className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors"
              >
                {deliveryLoading ? "..." : "Check"}
              </button>
            </div>
            {deliveryEstimate && (
              <div className="flex items-center gap-2 mt-2.5 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                <Truck size={15} className="text-emerald-600 shrink-0" />
                <p className="text-xs text-emerald-800">
                  <span className="font-semibold">
                    {deliveryEstimate.minDate ? `Delivery by ${deliveryEstimate.minDate} – ${deliveryEstimate.maxDate}` : `Estimated ${deliveryEstimate.days} business days`}
                  </span>
                  <span className="text-emerald-600"> · {deliveryEstimate.days} days to {deliveryEstimate.label}</span>
                </p>
              </div>
            )}
          </div>

          {/* Trust Badges */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-stone-200">
            <div className="flex flex-col items-center text-center gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-xl bg-amber-50">
              <Truck size={20} className="text-amber-600 sm:hidden" />
              <Truck size={24} className="text-amber-600 hidden sm:block" />
              <span className="text-[10px] sm:text-xs font-semibold text-amber-700">Free Delivery</span>
            </div>
            <div className="flex flex-col items-center text-center gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-xl bg-amber-50">
              <Shield size={20} className="text-amber-600 sm:hidden" />
              <Shield size={24} className="text-amber-600 hidden sm:block" />
              <span className="text-[10px] sm:text-xs font-semibold text-amber-700">Warranty Provided</span>
            </div>
            <div className="flex flex-col items-center text-center gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-xl bg-amber-50">
              <Lock size={20} className="text-amber-600 sm:hidden" />
              <Lock size={24} className="text-amber-600 hidden sm:block" />
              <span className="text-[10px] sm:text-xs font-semibold text-amber-700">Secure Payment</span>
            </div>
          </div>

          <p className="text-[10px] text-zinc-400 mt-3 leading-relaxed">
            No returns or refunds. Replacement only for delivery damages or defects — report within 24 hrs with unboxing video. 1 month warranty included.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-10 sm:mt-16">
        <div className="flex border-b-2 border-zinc-200 overflow-x-auto">
          {visibleTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 sm:px-8 py-3 sm:py-4 text-sm sm:text-base font-semibold capitalize transition-colors border-b-2 -mb-[2px] whitespace-nowrap ${
                currentTab === tab
                  ? "border-amber-500 text-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              {tab} {tab === "reviews" && `(${reviews.length})`}
            </button>
          ))}
        </div>

        <div className="py-6 sm:py-10">
          {currentTab === "description" && (
            <div className="max-w-3xl">
              <p className="text-sm sm:text-base text-zinc-600 leading-relaxed whitespace-pre-line">{product.longDescription}</p>
            </div>
          )}
          {currentTab === "features" && (
            <ul className="grid sm:grid-cols-2 gap-3 sm:gap-4 max-w-2xl">
              {product.features.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm sm:text-base text-zinc-700 bg-zinc-50 rounded-xl px-4 py-3">
                  <span className="shrink-0 mt-0.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-green-100 flex items-center justify-center">
                    <Check size={12} className="text-green-600 sm:hidden" />
                    <Check size={14} className="text-green-600 hidden sm:block" />
                  </span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          )}
          {currentTab === "reviews" && (
            <div className="max-w-2xl space-y-6">
              {reviews.length === 0 ? (
                <div className="text-center py-8">
                  <Star size={32} className="mx-auto text-zinc-300 mb-3" />
                  <p className="text-sm sm:text-base text-zinc-500">No reviews yet. Be the first!</p>
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-5">
                  {reviews.map((review) => (
                    <div key={review.id} className="bg-zinc-50 rounded-xl p-4 sm:p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-300 flex items-center justify-center text-white text-xs sm:text-sm font-bold">
                            {review.author?.charAt(0)?.toUpperCase() || "?"}
                          </div>
                          <div>
                            <p className="text-sm sm:text-base font-semibold text-zinc-900">{review.author}</p>
                            <p className="text-[10px] sm:text-xs text-zinc-400">{review.date}</p>
                          </div>
                        </div>
                        {review.verified && (
                          <span className="text-[10px] sm:text-xs text-green-600 font-semibold flex items-center gap-1 bg-green-50 px-2 py-0.5 rounded-full">
                            <Check size={10} /> Verified
                          </span>
                        )}
                      </div>
                      <div className="flex mt-2.5 sm:mt-3">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={14} className={i < review.rating ? "text-amber-400 fill-amber-400" : "text-zinc-300"} />
                        ))}
                      </div>
                      {review.title && <h4 className="text-sm sm:text-base font-semibold text-zinc-900 mt-2">{review.title}</h4>}
                      <p className="text-xs sm:text-sm text-zinc-600 mt-1 leading-relaxed">{review.content}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-zinc-100 pt-5 mt-2">
                {reviewDone ? (
                  <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
                    <Check size={16} /> Thank you for your review!
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!reviewRating || !reviewName.trim() || !reviewContent.trim()) return;
                      setReviewSubmitting(true);
                      try {
                        await fetch("/api/reviews", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            productId: product.id,
                            author: reviewName.trim(),
                            rating: reviewRating,
                            content: reviewContent.trim(),
                          }),
                        });
                        setReviewDone(true);
                        fetchReviewsByProductId(product.id).then(setReviews);
                      } finally {
                        setReviewSubmitting(false);
                      }
                    }}
                    className="space-y-3"
                  >
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          onMouseEnter={() => setReviewHover(star)}
                          onMouseLeave={() => setReviewHover(0)}
                        >
                          <Star
                            size={26}
                            className={(reviewHover || reviewRating) >= star ? "text-amber-400 fill-amber-400" : "text-zinc-300"}
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Your name"
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      required
                      className="w-full border border-zinc-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-amber-400"
                    />
                    <textarea
                      placeholder="Share your experience with this product..."
                      value={reviewContent}
                      onChange={(e) => setReviewContent(e.target.value)}
                      required
                      rows={3}
                      className="w-full border border-zinc-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-amber-400 resize-none"
                    />
                    <button
                      type="submit"
                      disabled={reviewSubmitting || !reviewRating}
                      className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
                    >
                      {reviewSubmitting ? "Submitting..." : "Submit Review"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Feature 05 — Integrated Product Video Reels */}
      <VideoReels videos={product.videos} />

      {/* Related Products - same category */}
      {relatedProducts.length > 0 && (
        <div className="mt-8 sm:mt-16 pt-8 sm:pt-12 border-t border-zinc-200">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 sm:mb-6">Similar Products</h2>
          <AutoScrollRow interval={3000}>
            {relatedProducts.map((p) => (
              <div key={p.id} className="min-w-[160px] sm:min-w-[220px] max-w-[220px] shrink-0">
                <ProductCard product={p} />
              </div>
            ))}
          </AutoScrollRow>
        </div>
      )}

      {/* You May Also Like - other categories, Amazon-style horizontal scroll */}
      {suggestedProducts.length > 0 && (
        <div className="mt-8 sm:mt-12 pt-8 sm:pt-10 border-t border-zinc-200">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 sm:mb-6">You May Also Like</h2>
          <AutoScrollRow interval={3000}>
            {suggestedProducts.map((p) => (
              <div key={p.id} className="min-w-[160px] sm:min-w-[220px] max-w-[220px] shrink-0">
                <ProductCard product={p} />
              </div>
            ))}
          </AutoScrollRow>
        </div>
      )}

      {/* Sticky buy bar — on mobile the real Add to cart scrolls out of reach long
          before the reviews do, so it follows the shopper down the page. Sits above
          the tab bar, which is 56px tall. */}
      <div className="lg:hidden fixed bottom-14 inset-x-0 z-30 bg-white border-t-2 border-zinc-100 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-3 shadow-[0_-4px_20px_-8px_rgba(25,23,64,0.25)]">
        <div className="min-w-0">
          <p className="text-lg font-extrabold text-zinc-900 leading-none">{formatPrice(effectivePrice)}</p>
          {effectiveCompareAt && effectiveCompareAt > effectivePrice && (
            <p className="text-[11px] text-zinc-400 line-through mt-0.5">{formatPrice(effectiveCompareAt)}</p>
          )}
        </div>
        <button
          onClick={handleAddToCart}
          disabled={isOutOfStock}
          className={`flex-1 py-3.5 text-sm font-extrabold rounded-full flex items-center justify-center gap-2 transition-colors ${
            isOutOfStock ? "bg-zinc-200 text-zinc-400" : "bg-coral-500 text-white hover:bg-coral-600"
          }`}
        >
          <ShoppingCart size={17} />
          {isOutOfStock ? "Out of stock" : "Add to cart"}
        </button>
      </div>

      <ToastViewport toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

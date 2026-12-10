import { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import { useCart } from "../context/CartContext.jsx";
import { fetchAllProductsAPI } from "../services/api.js";
import "../styles/bigzone1.css";

import HeroCarousel from "../components/HeroCarousel/HeroCarousel.jsx";
import Categories from "../components/Categories/Categories.jsx";
import Promotions from "../components/Promotions/Promotions.jsx";
import ProductsSection from "../components/ProductsSection/ProductsSectionmain.jsx";
import TrustSignals from "../components/TrustSignals/TrustSignals.jsx";
import LoadingScreen from "../components/LoadingScreen.jsx";

const FEATURED_COUNT = 12;
const RECOMMENDED_COUNT = 8;

function Homepage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [wishlist, setWishlist] = useState(() => new Set());

  const { error: cartError, clearError } = useCart();

  useEffect(() => {
    let cancelled = false;

    fetchAllProductsAPI()
      .then((data) => {
        if (!cancelled) setProducts(data.products || []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        toast.error(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (cartError) {
      toast.error(cartError);
      clearError();
    }
  }, [cartError, clearError]);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))],
    [products]
  );

  const recommended = useMemo(
    () =>
      [...products]
        .filter((p) => (p.stock?.quantity ?? 0) > 0)
        .sort(
          (a, b) =>
            (b.reviewStats?.averageRating || 0) - (a.reviewStats?.averageRating || 0) ||
            (b.reviewStats?.totalReviews || 0) - (a.reviewStats?.totalReviews || 0)
        )
        .slice(0, RECOMMENDED_COUNT),
    [products]
  );

  const handleToggleWishlist = (productId) => {
    const product = products.find((p) => p._id === productId);
    if (!product) return;

    const isWishlisted = wishlist.has(productId);
    setWishlist((prev) => {
      const next = new Set(prev);
      if (isWishlisted) next.delete(productId);
      else next.add(productId);
      return next;
    });

    if (isWishlisted) toast.success(`Removed "${product.productname}" from wishlist`);
    else toast.success(`Added "${product.productname}" to wishlist`, { icon: "❤️" });
  };

  if (loading) return <LoadingScreen message="Loading products..." />;

  if (error) {
    return (
      <div className="home-state home-state-error" role="alert">
        We couldn&apos;t load products right now. {error}
      </div>
    );
  }

  return (
    <div className="home-page">
      <main className="home-main">
        <HeroCarousel />
        <Categories categories={categories} />
        <Promotions />
        <section className="section section-surface">
          <div className="container">
            <ProductsSection
              title="Our Products"
              products={products}
              limit={FEATURED_COUNT}
              onToggleWishlist={handleToggleWishlist}
              wishlist={wishlist}
            />
            {products.length > RECOMMENDED_COUNT && (
              <ProductsSection
                title="Top Rated for You"
                products={recommended}
                onToggleWishlist={handleToggleWishlist}
                wishlist={wishlist}
              />
            )}
          </div>
        </section>
        <TrustSignals />
      </main>
    </div>
  );
}

export default Homepage;

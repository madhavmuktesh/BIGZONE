import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useWishlist } from "../context/WishlistContext.jsx";
import ProductGrid from "../components/ProductGrid.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";

const WishlistPage = () => {
  const { ids } = useWishlist();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ids.length === 0) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    apiRequest("/products?limit=200")
      .then((data) => !cancelled && setProducts(data.products || []))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [ids.length]);

  const saved = useMemo(
    () => ids.map((id) => products.find((p) => p._id === id)).filter(Boolean),
    [ids, products]
  );

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Wishlist</h1>
            <p>{ids.length ? `${ids.length} saved item${ids.length === 1 ? "" : "s"}` : "Save products to find them later."}</p>
          </div>
          {ids.length > 0 && (
            <div className="page-header-actions">
              <Link to="/search" className="btn btn-secondary">
                <i className="fas fa-magnifying-glass" aria-hidden="true" /> Continue shopping
              </Link>
            </div>
          )}
        </div>

        {error ? (
          <div className="alert alert-error" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : ids.length === 0 || (!loading && saved.length === 0) ? (
          <EmptyState
            icon="fa-heart"
            title="Your wishlist is empty"
            message="Tap the heart on any product to save it here."
            actionLabel="Browse products"
            actionTo="/search"
          />
        ) : (
          <ProductGrid products={saved} loading={loading} skeletonCount={Math.min(ids.length, 8)} />
        )}
      </div>
    </main>
  );
};

export default WishlistPage;

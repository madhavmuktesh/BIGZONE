import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useWishlist } from "../context/WishlistContext.jsx";
import ProductGrid from "../components/ProductGrid.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";

const WISHLIST_CHUNK = 50;

const WishlistPage = () => {
  const { ids, prune } = useWishlist();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetched = useRef(new Set());

  useEffect(() => {
    const missing = ids.filter((id) => !fetched.current.has(id));
    if (missing.length === 0) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    const chunks = [];
    for (let i = 0; i < missing.length; i += WISHLIST_CHUNK) chunks.push(missing.slice(i, i + WISHLIST_CHUNK));

    Promise.all(chunks.map((chunk) => apiRequest(`/products?ids=${chunk.join(",")}&limit=${WISHLIST_CHUNK}`)))
      .then((responses) => {
        if (cancelled) return;
        const loaded = responses.flatMap((data) => data.products || []);
        missing.forEach((id) => fetched.current.add(id));
        const gone = missing.filter((id) => !loaded.some((l) => l._id === id));
        if (gone.length) prune(gone);
        setProducts((prev) => [...prev.filter((p) => !loaded.some((l) => l._id === p._id)), ...loaded]);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [ids, prune]);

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

import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Breadcrumbs from "../components/ui/Breadcrumbs.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Stars from "../components/ui/Stars.jsx";
import { ProductRailTrack, RailNav } from "../components/ProductRail.jsx";
import ImageGallery from "../components/product/ImageGallery.jsx";
import PurchasePanel from "../components/product/PurchasePanel.jsx";
import EcoImpact from "../components/product/EcoImpact.jsx";
import ReviewSection from "../components/product/ReviewSection.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useRailControls } from "../hooks/useRailControls.js";
import { apiRequest } from "../services/api.js";
import { categoryLink } from "../constants.js";
import "../styles/product.css";

const EXCERPT_LENGTH = 240;
const RELATED_COUNT = 12;

const excerpt = (text) => {
  if (text.length <= EXCERPT_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trim()}...`;
};

const buildSpecs = (specs = {}) => {
  const dims = specs.dimensions || {};
  const hasDims = dims.length || dims.width || dims.height;
  return [
    ["Brand", specs.brand],
    ["Model", specs.model],
    ["Color", specs.color],
    ["Weight", specs.weight ? `${specs.weight} kg` : null],
    ["Dimensions", hasDims ? `${dims.length || "-"} x ${dims.width || "-"} x ${dims.height || "-"} cm` : null],
    ["Warranty", specs.warranty],
  ].filter(([, value]) => value);
};

const DetailSkeleton = () => (
  <div className="pd-top" aria-busy="true" aria-label="Loading product">
    <div className="skeleton pd-skeleton-media" />
    <div>
      <div className="skeleton skeleton-line short" />
      <div className="skeleton pd-skeleton-title" />
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton pd-skeleton-panel" />
      <div className="skeleton pd-skeleton-cta" />
    </div>
  </div>
);

const Specifications = ({ rows }) => (
  <section className="pd-card" aria-labelledby="pd-specs-title">
    <h2 id="pd-specs-title" className="pd-section-title">
      Specifications
    </h2>
    <dl className="pd-specs">
      {rows.map(([label, value]) => (
        <div key={label} className="pd-spec-row">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  </section>
);

const RelatedProducts = ({ product }) => {
  const [related, setRelated] = useState([]);
  const controls = useRailControls();
  const { update } = controls;
  const { _id: productId, category } = product;

  useEffect(() => {
    let cancelled = false;
    apiRequest(`/products/search?category=${encodeURIComponent(category)}&limit=${RELATED_COUNT + 1}`)
      .then((data) => {
        if (!cancelled) {
          setRelated((data.products || []).filter((p) => p._id !== productId).slice(0, RELATED_COUNT));
        }
      })
      .catch(() => {
        if (!cancelled) setRelated([]);
      });
    return () => {
      cancelled = true;
    };
  }, [productId, category]);

  useEffect(() => {
    update();
  }, [related, update]);

  if (!related.length) return null;

  return (
    <section className="pd-related" aria-labelledby="pd-related-title">
      <div className="section-head">
        <h2 id="pd-related-title">More like this</h2>
        <div className="row">
          <Link to={categoryLink(category)} className="link-arrow">
            See all in {category}
          </Link>
          <RailNav controls={controls} />
        </div>
      </div>
      <ProductRailTrack controls={controls} products={related} loading={false} />
    </section>
  );
};

const ProductDetailPage = () => {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiRequest(`/products/${id}`)
      .then((data) => {
        if (!cancelled) setProduct(data.product);
      })
      .catch((err) => {
        if (cancelled) return;
        setProduct(null);
        setError({ message: err.message, missing: /not found|invalid/i.test(err.message) });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const updateProduct = useCallback((next) => {
    setProduct((prev) => ({ ...prev, ...next, createdBy: prev.createdBy }));
  }, []);

  if (loading) {
    return (
      <main className="page">
        <div className="container">
          <DetailSkeleton />
        </div>
      </main>
    );
  }

  if (error?.missing) {
    return (
      <main className="page">
        <div className="container container-narrow">
          <EmptyState
            icon="fa-box-open"
            title="Product not found"
            message="This product may have been removed or the link is incorrect."
            actionLabel="Back to home"
            actionTo="/"
          />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page">
        <div className="container container-narrow">
          <div className="alert alert-error" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span className="grow">{error.message || "We could not load this product."}</span>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  const description = product.productdescription || "";
  const isLongDescription = description.length > EXCERPT_LENGTH;
  const specRows = buildSpecs(product.specifications);
  const reviewCount = product.reviewStats?.totalReviews || 0;
  const sellerId = product.createdBy?._id;
  const userId = user?._id || user?.id;
  const canEdit = isAuthenticated && Boolean(sellerId) && (String(sellerId) === String(userId) || user?.role === "admin");
  const hasEco = product.ecoScore > 0;
  const detailCount = (isLongDescription ? 1 : 0) + (specRows.length > 0 ? 1 : 0) + (hasEco ? 1 : 0);

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: product.category, to: categoryLink(product.category) },
            { label: product.productname },
          ]}
        />

        <div className="pd-top">
          <ImageGallery key={product._id} images={product.images} name={product.productname} />

          <div className="pd-info stack">
            <div className="pd-heading stack-sm">
              {hasEco && (
                <span className={`eco-badge pd-eco-chip ${product.ecoScore > 60 ? "" : "is-low"}`}>
                  <i className="fas fa-leaf" aria-hidden="true" /> Eco score {Math.round(product.ecoScore)}
                </span>
              )}
              <h1 className="pd-title">{product.productname}</h1>
              <div className="row row-wrap pd-meta">
                {product.createdBy?.fullname && (
                  <span className="muted">
                    Sold by <strong>{product.createdBy.fullname}</strong>
                  </span>
                )}
                <a href="#pd-reviews-title" className="pd-rating-link">
                  <Stars rating={product.reviewStats?.averageRating || 0} />
                  <span className="muted text-sm">
                    {reviewCount > 0
                      ? `${Number(product.reviewStats.averageRating).toFixed(1)} (${reviewCount} ${reviewCount === 1 ? "review" : "reviews"})`
                      : "No reviews yet"}
                  </span>
                </a>
              </div>
            </div>

            <p className="pd-short">
              {excerpt(description)}{" "}
              {isLongDescription && (
                <a href="#pd-about-title" className="fw-600">
                  Read more
                </a>
              )}
            </p>

            <PurchasePanel key={product._id} product={product} />

            {canEdit && (
              <Link to={`/edit-product/${product._id}`} className="btn btn-soft btn-sm pd-edit">
                <i className="fas fa-pen-to-square" aria-hidden="true" /> Edit product
              </Link>
            )}

            {product.tags?.length > 0 && (
              <div className="pd-tags" aria-label="Tags">
                {product.tags.map((tag) => (
                  <Link key={tag} to={`/search?query=${encodeURIComponent(tag)}`} className="chip">
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pd-sections">
          {detailCount > 0 && (
            <div className={`pd-details pd-details-${detailCount}`}>
              {isLongDescription && (
                <section className="pd-card" aria-labelledby="pd-about-title">
                  <h2 id="pd-about-title" className="pd-section-title">
                    About this product
                  </h2>
                  <p className="pd-about">{description}</p>
                </section>
              )}

              {specRows.length > 0 && <Specifications rows={specRows} />}
              {hasEco && <EcoImpact product={product} />}
            </div>
          )}

          <ReviewSection product={product} onProductChange={updateProduct} />
        </div>

        <RelatedProducts product={product} />
      </div>
    </main>
  );
};

export default ProductDetailPage;

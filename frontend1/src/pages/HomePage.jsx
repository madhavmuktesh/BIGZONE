import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { CATEGORIES, categoryLink, FREE_SHIPPING_THRESHOLD } from "../constants.js";
import { formatINR, getDiscountPercent } from "../utils/format.js";
import ProductGrid from "../components/ProductGrid.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const byEcoScore = (a, b) => (b.ecoScore || 0) - (a.ecoScore || 0);
const byDiscount = (a, b) =>
  getDiscountPercent(b.originalPrice, b.productprice) - getDiscountPercent(a.originalPrice, a.productprice);
const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
const inStock = (product) => (product.stock?.quantity ?? 0) > 0;

const Section = ({ title, subtitle, to, linkLabel = "View all", children }) => (
  <section className="section">
    <div className="container">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {to && (
          <Link to={to} className="link-arrow">
            {linkLabel}
          </Link>
        )}
      </div>
      {children}
    </div>
  </section>
);

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    apiRequest("/products?limit=200")
      .then((data) => setProducts(data.products || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const available = useMemo(() => products.filter(inStock), [products]);
  const ecoPicks = useMemo(() => [...available].filter((p) => p.ecoScore > 60).sort(byEcoScore), [available]);
  const deals = useMemo(
    () => [...available].filter((p) => getDiscountPercent(p.originalPrice, p.productprice) > 0).sort(byDiscount),
    [available]
  );
  const newest = useMemo(() => [...available].sort(byNewest), [available]);
  const heroTiles = useMemo(() => ecoPicks.filter((p) => p.images?.[0]?.url).slice(0, 4), [ecoPicks]);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => counts.set(p.category, (counts.get(p.category) || 0) + 1));
    return counts;
  }, [products]);

  return (
    <main>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="hero-eyebrow">
              <i className="fas fa-seedling" aria-hidden="true" /> Every product eco-scored
            </span>
            <h1>
              Shop everyday things, <em>choose a greener way.</em>
            </h1>
            <p className="lead">
              Browse thousands of everyday products. Each one gets an AI-estimated eco score and CO₂ saving, so the
              sustainable option is always easy to spot.
            </p>
            <div className="hero-cta">
              <Link to="/search" className="btn btn-primary btn-lg">
                Shop all products
              </Link>
              <Link to="/ecozone" className="btn btn-secondary btn-lg">
                Explore ECOZONE
              </Link>
            </div>
            {!loading && products.length > 0 && (
              <div className="hero-stats">
                <div>
                  <strong>{products.length}</strong>
                  <span>Products</span>
                </div>
                <div>
                  <strong>{ecoPicks.length}</strong>
                  <span>Eco picks</span>
                </div>
                <div>
                  <strong>{categoryCounts.size}</strong>
                  <span>Categories</span>
                </div>
              </div>
            )}
          </div>

          {heroTiles.length > 0 && (
            <div className="hero-mosaic">
              {heroTiles.map((product) => (
                <Link key={product._id} to={`/products/${product._id}`} className="hero-tile">
                  <img src={product.images[0].url} alt={product.productname} />
                  <figcaption>
                    {product.productname} · Eco {product.ecoScore}
                  </figcaption>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingBottom: 0 }}>
        <div className="container">
          <div className="perks">
            <div className="card perk">
              <i className="fas fa-truck-fast" aria-hidden="true" />
              <div>
                <strong>Free delivery</strong>
                <span>On orders over {formatINR(FREE_SHIPPING_THRESHOLD)}</span>
              </div>
            </div>
            <div className="card perk">
              <i className="fas fa-hand-holding-dollar" aria-hidden="true" />
              <div>
                <strong>Cash on delivery</strong>
                <span>Pay when it arrives</span>
              </div>
            </div>
            <div className="card perk">
              <i className="fas fa-leaf" aria-hidden="true" />
              <div>
                <strong>Eco scores</strong>
                <span>CO₂ estimate on every item</span>
              </div>
            </div>
            <div className="card perk">
              <i className="fas fa-file-invoice" aria-hidden="true" />
              <div>
                <strong>Order tracking</strong>
                <span>Status updates and invoices</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <section className="section">
          <div className="container">
            <div className="alert alert-error row-between" role="alert">
              <span>We could not load products. {error}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
                Try again
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <Section title="Shop by category" subtitle="Find what you need faster">
            <div className="cat-grid">
              {CATEGORIES.filter((c) => loading || categoryCounts.has(c.name)).map((category) => (
                <Link key={category.name} to={categoryLink(category.name)} className="card card-hover cat-tile">
                  <span className="cat-tile-icon">
                    <i className={`fas ${category.icon}`} aria-hidden="true" />
                  </span>
                  <strong>{category.name}</strong>
                  {!loading && <span>
                      {categoryCounts.get(category.name)} product{categoryCounts.get(category.name) === 1 ? "" : "s"}
                    </span>}
                </Link>
              ))}
            </div>
          </Section>

          {(loading || ecoPicks.length > 0) && (
            <Section title="Top eco picks" subtitle="Highest eco scores in the store" to="/ecozone" linkLabel="Open ECOZONE">
              <ProductGrid products={ecoPicks.slice(0, 4)} loading={loading} skeletonCount={4} />
            </Section>
          )}

          {(loading || deals.length > 0) && (
            <Section title="Best deals" subtitle="Biggest price drops right now" to="/search">
              <ProductGrid products={deals.slice(0, 4)} loading={loading} skeletonCount={4} />
            </Section>
          )}

          <Section title="New arrivals" subtitle="Freshly listed by our sellers" to="/search">
            <ProductGrid products={newest.slice(0, 8)} loading={loading} skeletonCount={8} />
          </Section>
        </>
      )}

      <section className="section">
        <div className="container">
          <div className="banner">
            <div>
              <h2>Have something to sell?</h2>
              <p>
                List a product in minutes. Our AI scores its sustainability automatically and the best listings are
                featured in ECOZONE.
              </p>
            </div>
            <Link to={isAuthenticated ? "/form" : "/register"} className="btn btn-primary btn-lg">
              {isAuthenticated ? "Sell a product" : "Create a seller account"}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};

export default HomePage;

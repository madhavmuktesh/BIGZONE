import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { CATEGORIES, categoryLink, FREE_SHIPPING_THRESHOLD } from "../constants.js";
import { formatINR, getDiscountPercent } from "../utils/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import { ProductRailTrack, RailNav } from "../components/ProductRail.jsx";
import { useRailControls } from "../hooks/useRailControls.js";

const byEcoScore = (a, b) => (b.ecoScore || 0) - (a.ecoScore || 0);
const byDiscount = (a, b) =>
  getDiscountPercent(b.originalPrice, b.productprice) - getDiscountPercent(a.originalPrice, a.productprice);
const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
const inStock = (product) => (product.stock?.quantity ?? 0) > 0;
const hasImage = (product) => Boolean(product.images?.[0]?.url);
const imageKey = (product) => product.images[0].url.split("?")[0];

const uniqueByImage = (list) => {
  const seen = new Set();
  return list.filter((product) => {
    const key = imageKey(product);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const Rail = ({ title, subtitle, to, linkLabel, products, loading, alt }) => {
  const controls = useRailControls();

  if (!loading && products.length === 0) return null;

  return (
    <section className={`home-sec ${alt ? "alt" : ""}`}>
      <div className="container">
        <div className="home-sec-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="row">
            {to && (
              <Link to={to} className="link-arrow hide-sm">
                {linkLabel}
              </Link>
            )}
            <RailNav controls={controls} />
          </div>
        </div>
        <ProductRailTrack controls={controls} products={products} loading={loading} />
      </div>
    </section>
  );
};

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    apiRequest("/products?limit=200")
      .then((data) => {
        setProducts(data.products || []);
        setTotalCount(data.pagination?.totalCount ?? data.products?.length ?? 0);
      })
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

  const heroTiles = useMemo(() => uniqueByImage(ecoPicks.filter(hasImage)).slice(0, 6), [ecoPicks]);
  const ecoPromo = ecoPicks.find(hasImage);
  const dealPromo = deals.find((p) => hasImage(p) && p._id !== ecoPromo?._id);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => counts.set(p.category, (counts.get(p.category) || 0) + 1));
    return counts;
  }, [products]);

  const catalogueTruncated = totalCount > products.length;
  const visibleCategories = CATEGORIES.filter((c) => loading || catalogueTruncated || categoryCounts.has(c.name));

  return (
    <main>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="hero-eyebrow">
              <i className="fas fa-seedling" aria-hidden="true" /> Every product eco-scored
            </span>
            <h1>
              Shop everyday. <em>Choose greener.</em>
            </h1>
            <p className="lead">
              Everything you need, with an AI-estimated eco score and CO₂ saving on every product, so the sustainable
              option is always easy to spot.
            </p>
            <div className="hero-cta">
              <Link to="/search" className="btn btn-primary btn-lg">
                Shop all products <i className="fas fa-arrow-right" aria-hidden="true" />
              </Link>
              <Link to="/ecozone" className="btn btn-secondary btn-lg">
                Explore ECOZONE
              </Link>
            </div>
            {!loading && products.length > 0 && (
              <div className="hero-stats">
                <div>
                  <strong>{totalCount || products.length}</strong>
                  <span>Products</span>
                </div>
                <div>
                  <strong>{ecoPicks.length}</strong>
                  <span>Eco picks</span>
                </div>
                <div>
                  <strong>{catalogueTruncated ? CATEGORIES.length : categoryCounts.size}</strong>
                  <span>Categories</span>
                </div>
              </div>
            )}
          </div>

          {heroTiles.length > 0 && (
            <div className="hero-mosaic" aria-label="Featured eco products">
              {[0, 1, 2].map((column) => (
                <div key={column} className="hero-col">
                  {heroTiles
                    .filter((_, index) => index % 3 === column)
                    .map((product, row) => (
                      <Link
                        key={product._id}
                        to={`/products/${product._id}`}
                        className="hero-tile"
                        style={{ "--i": column + row * 3 }}
                      >
                        <img src={product.images[0].url} alt={product.productname} />
                        <figcaption>{product.productname}</figcaption>
                      </Link>
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {error ? (
        <section className="home-sec">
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
          <section className="home-sec alt" style={{ paddingBlock: "28px" }}>
            <div className="container">
              <div className="cat-rail">
                {visibleCategories.map((category) => (
                  <Link key={category.name} to={categoryLink(category.name)} className="cat-chip">
                    <span className="cat-chip-icon">
                      <i className={`fas ${category.icon}`} aria-hidden="true" />
                    </span>
                    <strong>{category.name}</strong>
                    {!loading && !catalogueTruncated && (
                      <span className="count">
                        {categoryCounts.get(category.name)} {categoryCounts.get(category.name) === 1 ? "item" : "items"}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {(ecoPromo || dealPromo) && (
            <section className="home-sec" style={{ paddingBottom: 0 }}>
              <div className="container">
                <div className="promo-grid">
                  {ecoPromo && (
                    <Link to="/ecozone" className="promo">
                      <img src={ecoPromo.images[0].url} alt="" />
                      <div className="promo-body">
                        <span className="eyebrow">ECOZONE</span>
                        <h3>Products that treat the planet better.</h3>
                        <p>{ecoPicks.length} items scored above 60, each with its CO₂ saving.</p>
                        <span className="btn btn-primary">
                          Explore ECOZONE <i className="fas fa-arrow-right" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  )}
                  {dealPromo && (
                    <Link to="/search?sort=price_asc" className="promo">
                      <img src={dealPromo.images[0].url} alt="" />
                      <div className="promo-body">
                        <span className="eyebrow">Deals</span>
                        <h3>
                          Up to {getDiscountPercent(dealPromo.originalPrice, dealPromo.productprice)}% off
                          {" "}right now.
                        </h3>
                        <p>Free delivery on orders over {formatINR(FREE_SHIPPING_THRESHOLD)}.</p>
                        <span className="btn btn-primary">
                          Shop deals <i className="fas fa-arrow-right" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  )}
                </div>
              </div>
            </section>
          )}

          <Rail
            title="Top eco picks"
            subtitle="The highest eco scores in the store"
            to="/ecozone"
            linkLabel="Open ECOZONE"
            products={ecoPicks.slice(0, 14)}
            loading={loading}
          />
          <Rail
            title="Best deals"
            subtitle="The biggest price drops"
            to="/search"
            linkLabel="See all"
            products={deals.slice(0, 14)}
            loading={loading}
            alt
          />
          <Rail
            title="New arrivals"
            subtitle="Freshly listed by our sellers"
            to="/search"
            linkLabel="See all"
            products={newest.slice(0, 14)}
            loading={loading}
          />
        </>
      )}

      <section className="home-sec alt">
        <div className="container">
          <div className="perks">
            <div className="perk">
              <i className="fas fa-truck-fast" aria-hidden="true" />
              <div>
                <strong>Free delivery</strong>
                <span>Orders over {formatINR(FREE_SHIPPING_THRESHOLD)}</span>
              </div>
            </div>
            <div className="perk">
              <i className="fas fa-hand-holding-dollar" aria-hidden="true" />
              <div>
                <strong>Cash on delivery</strong>
                <span>Pay when it arrives</span>
              </div>
            </div>
            <div className="perk">
              <i className="fas fa-leaf" aria-hidden="true" />
              <div>
                <strong>Eco scores</strong>
                <span>CO₂ estimate on every item</span>
              </div>
            </div>
            <div className="perk">
              <i className="fas fa-file-invoice" aria-hidden="true" />
              <div>
                <strong>Order tracking</strong>
                <span>Status updates and invoices</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-inner">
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
      </section>
    </main>
  );
};

export default HomePage;

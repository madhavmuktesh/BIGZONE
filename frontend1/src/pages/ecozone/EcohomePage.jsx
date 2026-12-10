import { useCallback, useEffect, useMemo, useState } from "react";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ProductGrid from "../../components/ProductGrid.jsx";
import EcoUserImpact from "../../components/product/EcoUserImpact.jsx";
import { apiRequest } from "../../services/api.js";
import { categoryIcon } from "../../constants.js";
import "../../styles/product.css";

const SORTS = {
  score: { label: "Highest eco score", compare: (a, b) => (b.ecoScore || 0) - (a.ecoScore || 0) },
  priceAsc: { label: "Price: low to high", compare: (a, b) => a.productprice - b.productprice },
  priceDesc: { label: "Price: high to low", compare: (a, b) => b.productprice - a.productprice },
};

const EXPLAINER = [
  {
    icon: "fa-wand-magic-sparkles",
    title: "Scored by AI",
    text: "When a product is listed, an AI model reads its name, description, category and tags and gives it an eco score from 0 to 100.",
  },
  {
    icon: "fa-scale-balanced",
    title: "Compared with the usual choice",
    text: "The CO2 figure is a rough estimate of the savings against a conventional alternative. It is a guide for comparing products, not a certified measurement.",
  },
  {
    icon: "fa-leaf",
    title: "What lands in ECOZONE",
    text: "Only products scoring above 60 are shown here. Reusable, recycled or biodegradable items score high; single-use items score low.",
  },
];

const StatTile = ({ icon, value, label }) => (
  <div className="eco-stat">
    <span className="eco-stat-icon" aria-hidden="true">
      <i className={`fas ${icon}`} />
    </span>
    <span className="eco-stat-value">{value}</span>
    <span className="muted text-sm">{label}</span>
  </div>
);

const PlatformStats = ({ products, loading }) => {
  if (loading) {
    return (
      <div className="eco-stats" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton eco-stat-skeleton" />
        ))}
      </div>
    );
  }
  if (!products.length) return null;

  const average = products.reduce((sum, p) => sum + (p.ecoScore || 0), 0) / products.length;
  const co2 = products.reduce((sum, p) => sum + (p.co2SavedKg || 0), 0);
  const categories = new Set(products.map((p) => p.category)).size;

  return (
    <div className="eco-stats">
      <StatTile icon="fa-box-open" value={products.length} label="Eco-rated products" />
      <StatTile icon="fa-gauge-high" value={average.toFixed(0)} label="Average eco score" />
      <StatTile icon="fa-cloud" value={`${co2.toFixed(0)} kg`} label="CO2 savings potential" />
      <StatTile icon="fa-layer-group" value={categories} label="Categories" />
    </div>
  );
};

const EcohomePage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("score");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest("/products/ecozone");
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message || "Could not load eco products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => counts.set(p.category, (counts.get(p.category) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [products]);

  const visible = useMemo(() => {
    const filtered = category === "All" ? products : products.filter((p) => p.category === category);
    return [...filtered].sort(SORTS[sort].compare);
  }, [products, category, sort]);

  return (
    <main className="eco-main">
      <section className="hero eco-hero">
        <div className="container hero-inner eco-hero-inner">
          <div className="eco-hero-copy">
            <span className="hero-eyebrow">
              <i className="fas fa-leaf" aria-hidden="true" /> ECOZONE
            </span>
            <h1>
              Shop with a <em>lower footprint</em>
            </h1>
            <p className="lead">
              Every product here has an AI-estimated eco score above 60 and a CO2 savings estimate, so you can compare
              before you buy.
            </p>
            <div className="hero-cta">
              <a href="#eco-products" className="btn btn-primary btn-lg">
                Browse eco products
              </a>
              <a href="#eco-how" className="btn btn-secondary btn-lg">
                How scores work
              </a>
            </div>
          </div>
          <EcoUserImpact />
        </div>
      </section>

      <div className="container">
        <PlatformStats products={products} loading={loading} />
      </div>

      <section id="eco-products" className="eco-products" aria-labelledby="eco-products-title">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 id="eco-products-title">Eco-friendly products</h2>
              {!loading && !error && products.length > 0 && (
                <p>
                  Showing {visible.length} of {products.length} products
                </p>
              )}
            </div>
          </div>

          {products.length > 0 && (
            <div className="eco-toolbar">
              {categories.length > 1 && (
                <div className="eco-chips" role="group" aria-label="Filter by category">
                  <button
                    type="button"
                    className={`chip ${category === "All" ? "is-active" : ""}`}
                    aria-pressed={category === "All"}
                    onClick={() => setCategory("All")}
                  >
                    All ({products.length})
                  </button>
                  {categories.map(([name, count]) => (
                    <button
                      key={name}
                      type="button"
                      className={`chip ${category === name ? "is-active" : ""}`}
                      aria-pressed={category === name}
                      onClick={() => setCategory(name)}
                    >
                      <i className={`fas ${categoryIcon(name)}`} aria-hidden="true" /> {name} ({count})
                    </button>
                  ))}
                </div>
              )}
              <div className="eco-sort">
                <label className="label" htmlFor="eco-sort">
                  Sort by
                </label>
                <select id="eco-sort" className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
                  {Object.entries(SORTS).map(([key, { label }]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {error ? (
            <div className="alert alert-error" role="alert">
              <i className="fas fa-circle-exclamation" aria-hidden="true" />
              <span className="grow">{error}</span>
              <button type="button" className="btn btn-sm btn-secondary" onClick={load}>
                Retry
              </button>
            </div>
          ) : !loading && products.length === 0 ? (
            <EmptyState
              icon="fa-seedling"
              title="No eco products yet"
              message="Products scoring above 60 will appear here. Browse everything in the meantime."
              actionLabel="Browse all products"
              actionTo="/search"
            />
          ) : (
            <ProductGrid products={visible} loading={loading} />
          )}
        </div>
      </section>

      <section id="eco-how" className="eco-how" aria-labelledby="eco-how-title">
        <div className="container">
          <div className="section-head">
            <div>
              <h2 id="eco-how-title">How eco scores work</h2>
              <p>Scores are estimates, so treat them as a starting point rather than a guarantee.</p>
            </div>
          </div>
          <div className="eco-how-grid">
            {EXPLAINER.map((item) => (
              <article key={item.title} className="eco-how-card">
                <span className="eco-how-icon" aria-hidden="true">
                  <i className={`fas ${item.icon}`} />
                </span>
                <h3>{item.title}</h3>
                <p className="muted">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};

export default EcohomePage;

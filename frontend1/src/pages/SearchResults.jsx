import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { CATEGORIES } from "../constants.js";
import ProductGrid from "../components/ProductGrid.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import Breadcrumbs from "../components/ui/Breadcrumbs.jsx";
import "../styles/product.css";

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "eco", label: "Highest eco score" },
  { value: "rating", label: "Top rated" },
];

const SearchResults = () => {
  const [params, setParams] = useSearchParams();
  const query = params.get("query") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "newest";
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const inStock = params.get("inStock") === "true";
  const page = Math.max(parseInt(params.get("page"), 10) || 1, 1);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });
  const [state, setState] = useState({ products: [], totalCount: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => setPriceDraft({ min: minPrice, max: maxPrice }), [minPrice, maxPrice]);

  const search = params.toString();

  useEffect(() => {
    let cancelled = false;
    const request = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort });
    if (query) request.set("query", query);
    if (category) request.set("category", category);
    if (minPrice) request.set("minPrice", minPrice);
    if (maxPrice) request.set("maxPrice", maxPrice);
    if (inStock) request.set("inStock", "true");

    setLoading(true);
    setError("");
    apiRequest(`/products/search?${request}`)
      .then((data) => {
        if (cancelled) return;
        setState({
          products: data.products || [],
          totalCount: data.totalCount ?? 0,
          totalPages: data.totalPages || 1,
        });
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [search, page, query, category, sort, minPrice, maxPrice, inStock]);

  const update = (changes, { keepPage = false } = {}) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value === null || value === false || value === undefined) next.delete(key);
      else next.set(key, String(value));
    });
    if (!keepPage) next.delete("page");
    setParams(next);
  };

  const applyPrice = (event) => {
    event.preventDefault();
    update({ minPrice: priceDraft.min, maxPrice: priceDraft.max });
  };

  const hasFilters = Boolean(query || category || minPrice || maxPrice || inStock);
  const title = query ? `Results for "${query}"` : category || "All products";

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Products", to: category || query ? "/search" : undefined },
            ...(category ? [{ label: category }] : []),
          ]}
        />

        <div className="page-header">
          <div>
            <h1>{title}</h1>
            <p>{loading ? "Searching..." : `${state.totalCount} product${state.totalCount === 1 ? "" : "s"} found`}</p>
          </div>
          <div className="sr-sort">
            <label htmlFor="sort" className="label">
              Sort by
            </label>
            <select
              id="sort"
              className="select"
              value={sort}
              onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sr-layout">
          <aside className="card sr-filters" aria-label="Filters">
            <div className="sr-filters-head">
              <h2 className="sr-filters-title">Filters</h2>
              {hasFilters && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setParams(new URLSearchParams())}>
                  <i className="fas fa-xmark" aria-hidden="true" /> Clear all
                </button>
              )}
            </div>

            <div className="sr-filter sr-filter-cats">
              <h3 className="sr-filter-title" id="sr-cat-title">
                Category
              </h3>
              <div className="sr-cats" role="group" aria-labelledby="sr-cat-title">
                <button type="button" className={`chip ${!category ? "is-active" : ""}`} onClick={() => update({ category: "" })}>
                  All
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={`chip ${category.toLowerCase() === c.name.toLowerCase() ? "is-active" : ""}`}
                    onClick={() => update({ category: c.name })}
                  >
                    <i className={`fas ${c.icon}`} aria-hidden="true" /> {c.name}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm sr-toggle"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
            >
              <i className="fas fa-sliders" aria-hidden="true" /> {filtersOpen ? "Hide filters" : "More filters"}
            </button>

            <div className={`sr-more ${filtersOpen ? "is-open" : ""}`}>
            <form className="sr-filter" onSubmit={applyPrice}>
              <h3 className="sr-filter-title">Price (₹)</h3>
              <div className="sr-price">
                <input
                  className="input"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Min"
                  aria-label="Minimum price"
                  value={priceDraft.min}
                  onChange={(e) => setPriceDraft((d) => ({ ...d, min: e.target.value }))}
                />
                <span className="muted">to</span>
                <input
                  className="input"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="Max"
                  aria-label="Maximum price"
                  value={priceDraft.max}
                  onChange={(e) => setPriceDraft((d) => ({ ...d, max: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn-soft btn-sm btn-block">
                Apply
              </button>
            </form>

            <div className="sr-filter">
              <h3 className="sr-filter-title">Availability</h3>
              <label className="check">
                <input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked })} />
                In stock only
              </label>
            </div>
            </div>
          </aside>

          <section className="sr-results" aria-label="Search results">
            {error ? (
              <div className="alert alert-error sr-alert" role="alert">
                <span className="grow">{error}</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setParams(new URLSearchParams(params))}>
                  Retry
                </button>
              </div>
            ) : !loading && state.products.length === 0 ? (
              <EmptyState
                icon="fa-magnifying-glass"
                title="No products match your search"
                message="Try a different keyword, widen the price range or clear your filters."
                actionLabel={hasFilters ? "Clear filters" : "Back to home"}
                actionTo={hasFilters ? undefined : "/"}
                onAction={hasFilters ? () => setParams(new URLSearchParams()) : undefined}
              />
            ) : (
              <>
                <ProductGrid products={state.products} loading={loading} skeletonCount={PAGE_SIZE} />
                <Pagination
                  page={page}
                  totalPages={state.totalPages}
                  onChange={(next) => {
                    update({ page: next === 1 ? "" : next }, { keepPage: true });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default SearchResults;

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { apiRequest } from "../../services/api.js";
import { formatINR } from "../../utils/format.js";
import ConfirmDialog from "../ui/ConfirmDialog.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import { LOW_STOCK_LIMIT, formatDate, stockOf } from "./sellerUtils.js";

const SORTS = {
  newest: { label: "Newest first", compare: (a, b) => new Date(b.createdAt) - new Date(a.createdAt) },
  oldest: { label: "Oldest first", compare: (a, b) => new Date(a.createdAt) - new Date(b.createdAt) },
  name: { label: "Name (A-Z)", compare: (a, b) => a.productname.localeCompare(b.productname) },
  priceAsc: { label: "Price (low to high)", compare: (a, b) => a.productprice - b.productprice },
  priceDesc: { label: "Price (high to low)", compare: (a, b) => b.productprice - a.productprice },
  stockAsc: { label: "Stock (low to high)", compare: (a, b) => stockOf(a) - stockOf(b) },
  eco: { label: "Eco score (high to low)", compare: (a, b) => (b.ecoScore || 0) - (a.ecoScore || 0) },
};

const STOCK_FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "low", label: "Low stock", test: (p) => stockOf(p) > 0 && stockOf(p) <= LOW_STOCK_LIMIT },
  { id: "out", label: "Out of stock", test: (p) => stockOf(p) === 0 },
];

const StockBadge = ({ product }) => {
  const qty = stockOf(product);
  if (qty === 0) return <span className="badge badge-danger">Out of stock</span>;
  if (qty <= LOW_STOCK_LIMIT) return <span className="badge badge-warning">{qty} left</span>;
  return <span className="badge badge-success">{qty} in stock</span>;
};

const EcoCell = ({ score }) => {
  if (!score) return <span className="muted text-sm">Not scored</span>;
  return (
    <span className={`eco-badge ${score < 60 ? "is-low" : ""}`}>
      <i className="fas fa-leaf" aria-hidden="true" /> {score}/100
    </span>
  );
};

const ProductsSkeleton = () => (
  <div className="stack" aria-busy="true" aria-label="Loading products">
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="skeleton sd-row-skeleton" />
    ))}
  </div>
);

const ProductsTab = ({ products, onReload, onDeleted }) => {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [stockFilter, setStockFilter] = useState("all");
  const [target, setTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const stockTest = STOCK_FILTERS.find((f) => f.id === stockFilter).test;
    return products.items
      .filter((p) => stockTest(p))
      .filter(
        (p) =>
          !term ||
          [p.productname, p.category, p.subcategory, ...(p.tags || [])].some((value) =>
            String(value || "").toLowerCase().includes(term)
          )
      )
      .sort(SORTS[sort].compare);
  }, [products.items, search, sort, stockFilter]);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await apiRequest(`/products/${target._id}`, { method: "DELETE" });
      onDeleted(target._id);
      toast.success(`"${target.productname}" was deleted`);
      setTarget(null);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeleting(false);
    }
  };

  if (products.loading) return <ProductsSkeleton />;

  if (products.error) {
    return (
      <div className="alert alert-error sd-alert" role="alert">
        <i className="fas fa-circle-exclamation" aria-hidden="true" />
        <span className="grow">{products.error}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onReload}>
          Retry
        </button>
      </div>
    );
  }

  if (products.items.length === 0) {
    return (
      <div className="card card-pad">
        <EmptyState
          icon="fa-boxes-stacked"
          title="You have not listed any products yet"
          message="Add your first product to start selling on BigZone."
          actionLabel="Add your first product"
          actionTo="/form"
        />
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="sd-toolbar">
        <div className="field sd-toolbar-search">
          <label className="label" htmlFor="sd-product-search">
            Search products
          </label>
          <input
            id="sd-product-search"
            className="input"
            type="search"
            placeholder="Name, category or tag"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="field sd-toolbar-sort">
          <label className="label" htmlFor="sd-product-sort">
            Sort by
          </label>
          <select id="sd-product-sort" className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([id, option]) => (
              <option key={id} value={id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="row row-wrap" role="group" aria-label="Filter by stock">
        {STOCK_FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className={`chip ${stockFilter === filter.id ? "is-active" : ""}`}
            aria-pressed={stockFilter === filter.id}
            onClick={() => setStockFilter(filter.id)}
          >
            {filter.label}
          </button>
        ))}
        <span className="muted text-sm" aria-live="polite">
          {visible.length} of {products.items.length} products
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="card card-pad">
          <EmptyState
            icon="fa-magnifying-glass"
            title="No products match your filters"
            message="Try a different search term or clear the stock filter."
          />
        </div>
      ) : (
        <div className="table-wrap sd-table-wrap">
          <table className="table sd-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Eco score</th>
                <th>Created</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => (
                <tr key={product._id}>
                  <td data-label="Product">
                    <div className="row sd-product-cell">
                      <img
                        className="thumb"
                        src={product.images?.[0]?.url}
                        alt={product.productname}
                        loading="lazy"
                      />
                      <div className="grow">
                        <Link to={`/products/${product._id}`} className="fw-600 sd-product-name">
                          {product.productname}
                        </Link>
                        {product.sku && <div className="muted text-xs">SKU {product.sku}</div>}
                      </div>
                    </div>
                  </td>
                  <td data-label="Category">
                    {product.category}
                    {product.subcategory && <div className="muted text-xs">{product.subcategory}</div>}
                  </td>
                  <td data-label="Price">
                    <span className="fw-700">{formatINR(product.productprice)}</span>
                    {product.originalPrice > product.productprice && (
                      <div className="price-old text-xs">{formatINR(product.originalPrice)}</div>
                    )}
                  </td>
                  <td data-label="Stock">
                    <StockBadge product={product} />
                  </td>
                  <td data-label="Eco score">
                    <EcoCell score={product.ecoScore} />
                  </td>
                  <td data-label="Created">{formatDate(product.createdAt)}</td>
                  <td data-label="Actions">
                    <div className="row sd-actions">
                      <Link
                        to={`/edit-product/${product._id}`}
                        className="btn btn-secondary btn-sm"
                        aria-label={`Edit ${product.productname}`}
                        title="Edit"
                      >
                        <i className="fas fa-pen" aria-hidden="true" />
                        <span className="sd-act-label">Edit</span>
                      </Link>
                      <Link
                        to={`/products/${product._id}`}
                        className="btn btn-ghost btn-sm"
                        aria-label={`View ${product.productname}`}
                        title="View"
                      >
                        <i className="fas fa-eye" aria-hidden="true" />
                        <span className="sd-act-label">View</span>
                      </Link>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        aria-label={`Delete ${product.productname}`}
                        title="Delete"
                        onClick={() => setTarget(product)}
                      >
                        <i className="fas fa-trash" aria-hidden="true" />
                        <span className="sd-act-label">Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title="Delete this product?"
        message={
          target
            ? `"${target.productname}" and its images will be permanently removed. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete product"
        danger
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => !deleting && setTarget(null)}
      />
    </div>
  );
};

export default ProductsTab;

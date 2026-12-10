import { MAX_BULK_PRODUCTS } from "./productFormUtils.js";

const BulkProductTabs = ({ products, active, errors, onSelect, onAdd, onDuplicate, onRemove }) => {
  const atLimit = products.length >= MAX_BULK_PRODUCTS;

  return (
    <div className="card pf-bulk">
      <div className="tabs pf-bulk-tabs" role="tablist" aria-label="Products to add">
        {products.map((product, index) => {
          const hasError = Object.keys(errors[product.key] || {}).length > 0;
          return (
            <button
              key={product.key}
              type="button"
              role="tab"
              aria-selected={index === active}
              className={`tab ${index === active ? "is-active" : ""}`}
              onClick={() => onSelect(index)}
            >
              <span className="pf-tab-label">{product.productname.trim() || `Product ${index + 1}`}</span>
              {hasError && (
                <i className="fas fa-circle-exclamation pf-tab-error" role="img" aria-label="Has errors" />
              )}
            </button>
          );
        })}
      </div>
      <div className="pf-bulk-actions">
        <button type="button" className="btn btn-soft btn-sm" onClick={onAdd} disabled={atLimit}>
          <i className="fas fa-plus" aria-hidden="true" /> Add product
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onDuplicate} disabled={atLimit}>
          <i className="fas fa-copy" aria-hidden="true" /> Duplicate this product
        </button>
        <button
          type="button"
          className="btn btn-danger-outline btn-sm"
          onClick={onRemove}
          disabled={products.length <= 1}
        >
          <i className="fas fa-trash" aria-hidden="true" /> Remove this product
        </button>
        <span className="muted text-sm">
          {products.length} of {MAX_BULK_PRODUCTS}
        </span>
      </div>
    </div>
  );
};

export default BulkProductTabs;

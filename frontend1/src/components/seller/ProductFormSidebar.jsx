import { Link } from "react-router-dom";

const ProductFormSidebar = ({ isEdit, isBulk, productCount, imageCount, submitting, progress, formError }) => {
  const submitLabel = isEdit ? "Save changes" : isBulk ? `Publish ${productCount} product${productCount === 1 ? "" : "s"}` : "Publish product";

  return (
    <aside className="stack sticky pf-aside">
      <div className="card card-pad stack">
        <h2 className="card-title">{isEdit ? "Save your changes" : "Ready to publish?"}</h2>

        {!isEdit && (
          <div className="stack-sm">
            {isBulk && (
              <div className="summary-row">
                <span>Products</span>
                <strong>{productCount}</strong>
              </div>
            )}
            <div className="summary-row">
              <span>New images</span>
              <strong>{imageCount}</strong>
            </div>
          </div>
        )}

        {formError && (
          <div className="alert alert-error" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {submitting && (
          <div className="stack-sm" aria-live="polite">
            <div className="progress pf-indeterminate" role="progressbar" aria-label="Saving product">
              <span />
            </div>
            <p className="muted text-sm">{progress || "Uploading images and saving. This can take a few seconds."}</p>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
          {submitting ? <span className="spinner" aria-hidden="true" /> : <i className="fas fa-check" aria-hidden="true" />}{" "}
          {submitting ? "Saving..." : submitLabel}
        </button>
        <Link to="/sellerdashboard" className="btn btn-secondary btn-block" aria-disabled={submitting}>
          Cancel
        </Link>
      </div>

      <div className="alert alert-info pf-eco-note" role="note">
        <i className="fas fa-leaf" aria-hidden="true" />
        <span>
          Eco score and CO2 savings are generated automatically after you save, based on your product name,
          description, category and tags. There is nothing to fill in.
        </span>
      </div>
    </aside>
  );
};

export default ProductFormSidebar;

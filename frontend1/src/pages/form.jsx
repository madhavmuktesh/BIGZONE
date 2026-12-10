import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { apiRequest } from "../services/api.js";
import Breadcrumbs from "../components/ui/Breadcrumbs.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import BulkProductTabs from "../components/seller/BulkProductTabs.jsx";
import ProductFormSidebar from "../components/seller/ProductFormSidebar.jsx";
import ProductSections from "../components/seller/ProductSections.jsx";
import { sendProductForm } from "../components/seller/productApi.js";
import {
  MAX_BULK_PRODUCTS,
  buildBulkFormData,
  buildProductFormData,
  chunkForBulk,
  emptyProduct,
  errorKeyForPatch,
  productFromApi,
  uid,
  validateProduct,
} from "../components/seller/productFormUtils.js";
import "../styles/seller.css";

const FIELD_KEYS = [
  "productname",
  "productdescription",
  "category",
  "subcategory",
  "productprice",
  "originalPrice",
  "stock",
];

const LoadingState = () => (
  <div className="stack" aria-busy="true" aria-label="Loading product">
    <div className="skeleton pf-skeleton" />
    <div className="skeleton pf-skeleton" />
    <div className="skeleton pf-skeleton" />
  </div>
);

const ProductUploadForm = () => {
  const { productId } = useParams();
  const isEdit = Boolean(productId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?._id;
  const userRole = user?.role;
  const formRef = useRef(null);

  const [mode, setMode] = useState("single");
  const [products, setProducts] = useState(() => [emptyProduct()]);
  const [active, setActive] = useState(0);
  const [errors, setErrors] = useState({});
  const [load, setLoad] = useState({ status: isEdit ? "loading" : "ready", message: "" });
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState("");
  const [formError, setFormError] = useState("");
  const [removeOpen, setRemoveOpen] = useState(false);

  const isBulk = mode === "bulk" && !isEdit;
  const index = isBulk ? Math.min(active, products.length - 1) : 0;
  const current = products[index];
  const currentErrors = errors[current.key] || {};

  useEffect(() => {
    if (!productId) return undefined;
    let ignore = false;
    setLoad({ status: "loading", message: "" });

    apiRequest(`/products/${productId}`)
      .then((data) => {
        if (ignore) return;
        const owner = data.product.createdBy?._id;
        const allowed = userRole === "admin" || (owner && owner === userId);
        if (!allowed) {
          setLoad({ status: "forbidden", message: "" });
          return;
        }
        setProducts([productFromApi(data.product)]);
        setLoad({ status: "ready", message: "" });
      })
      .catch((error) => {
        if (ignore) return;
        const missing = /not found|invalid/i.test(error.message);
        setLoad({ status: missing ? "notfound" : "error", message: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [productId, userId, userRole, reloadKey]);

  const focusFirstInvalid = useCallback(() => {
    requestAnimationFrame(() => {
      const target = formRef.current?.querySelector('[aria-invalid="true"], .pf-drop.is-invalid button');
      if (target) target.focus();
    });
  }, []);

  const patchCurrent = (patch) => {
    const key = current.key;
    setProducts((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
    setErrors((prev) => {
      const next = { ...(prev[key] || {}) };
      Object.keys(patch).forEach((field) => delete next[errorKeyForPatch(field)]);
      delete next._server;
      return { ...prev, [key]: next };
    });
  };

  const blurField = (field) => {
    const found = validateProduct(current)[field];
    if (!found) return;
    setErrors((prev) => ({ ...prev, [current.key]: { ...(prev[current.key] || {}), [field]: found } }));
  };

  const addProduct = () => {
    setProducts((list) => [...list, emptyProduct()]);
    setActive(products.length);
  };

  const duplicateProduct = () => {
    const copy = {
      ...current,
      key: uid(),
      newImages: current.newImages.map((image) => ({ id: uid(), file: image.file })),
    };
    setProducts((list) => [...list.slice(0, index + 1), copy, ...list.slice(index + 1)]);
    setActive(index + 1);
  };

  const removeProduct = () => {
    setProducts((list) => list.filter((_, i) => i !== index));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[current.key];
      return next;
    });
    setActive(Math.max(0, index - 1));
    setRemoveOpen(false);
  };

  const changeMode = (next) => {
    setMode(next);
    setActive(0);
    setFormError("");
  };

  const applyServerErrors = (key, data) => {
    const fieldErrors = {};
    (data.errors || []).forEach((item) => {
      if (FIELD_KEYS.includes(item.field) && !fieldErrors[item.field]) fieldErrors[item.field] = item.message;
    });
    setErrors((prev) => ({ ...prev, [key]: fieldErrors }));
    if (Object.keys(fieldErrors).length) focusFirstInvalid();
  };

  const submitSingle = async (product) => {
    const path = isEdit ? `/products/${productId}` : "/products/create";
    const body = buildProductFormData(product, { edit: isEdit });
    const { ok, status, data } = await sendProductForm(path, isEdit ? "PUT" : "POST", body);
    if (!ok) {
      applyServerErrors(product.key, data);
      setFormError(data.message || `Could not save the product (error ${status}).`);
      return;
    }
    toast.success(isEdit ? "Product updated" : "Product published");
    navigate("/sellerdashboard");
  };

  const submitBulk = async () => {
    const batches = chunkForBulk(products);
    const failures = {};
    let created = 0;

    for (let b = 0; b < batches.length; b += 1) {
      const indices = batches[b];
      setProgress(`Uploading batch ${b + 1} of ${batches.length}. Please keep this page open.`);
      try {
        const { ok, status, data } = await sendProductForm(
          "/products/bulk-create",
          "POST",
          buildBulkFormData(indices.map((i) => products[i]))
        );
        if (Array.isArray(data.errors)) {
          data.errors.forEach((item) => {
            failures[indices[item.index]] = item.error;
          });
        } else if (!ok) {
          const message = data.message || `Request failed with status ${status}`;
          indices.forEach((i) => {
            failures[i] = message;
          });
        }
        created += ok || Array.isArray(data.errors) ? (data.products || []).length : 0;
      } catch (error) {
        indices.forEach((i) => {
          failures[i] = error.message;
        });
      }
    }

    const failedIndexes = Object.keys(failures).map(Number);
    if (failedIndexes.length === 0) {
      toast.success(`${created} product${created === 1 ? "" : "s"} published`);
      navigate("/sellerdashboard");
      return;
    }

    const remaining = products.filter((_, i) => failures[i] !== undefined);
    setProducts(remaining);
    setErrors(
      Object.fromEntries(remaining.map((product) => [product.key, { _server: failures[products.indexOf(product)] }]))
    );
    setActive(0);
    if (created > 0) {
      toast.success(`${created} product${created === 1 ? "" : "s"} published`);
      setFormError(`${remaining.length} product${remaining.length === 1 ? "" : "s"} could not be published. Fix the issues and publish again.`);
    } else {
      setFormError("No products were published. Check the errors on each product and try again.");
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setFormError("");

    const targets = isBulk ? products : [products[0]];
    const results = targets.map((product) => validateProduct(product));
    const invalidAt = results.findIndex((result) => Object.keys(result).length > 0);

    if (invalidAt !== -1) {
      setErrors((prev) => ({
        ...prev,
        ...Object.fromEntries(targets.map((product, i) => [product.key, results[i]])),
      }));
      setActive(invalidAt);
      const count = results.filter((result) => Object.keys(result).length > 0).length;
      toast.error(isBulk ? `${count} product${count === 1 ? " has" : "s have"} errors to fix` : "Please fix the highlighted fields");
      focusFirstInvalid();
      return;
    }

    setSubmitting(true);
    setProgress("");
    try {
      if (isBulk) await submitBulk();
      else await submitSingle(products[0]);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
      setProgress("");
    }
  };

  const pageTitle = isEdit ? "Edit product" : "Add a product";
  const totalImages = (isBulk ? products : [products[0]]).reduce((sum, product) => sum + product.newImages.length, 0);

  const renderBody = () => {
    if (load.status === "loading") return <LoadingState />;
    if (load.status === "error") {
      return (
        <div className="alert alert-error" role="alert">
          <i className="fas fa-circle-exclamation" aria-hidden="true" />
          <span className="grow">{load.message}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      );
    }
    if (load.status === "notfound") {
      return (
        <div className="card card-pad">
          <EmptyState
            icon="fa-box-open"
            title="Product not found"
            message="This product does not exist or was deleted."
            actionLabel="Back to dashboard"
            actionTo="/sellerdashboard"
          />
        </div>
      );
    }
    if (load.status === "forbidden") {
      return (
        <div className="card card-pad">
          <EmptyState
            icon="fa-lock"
            title="You cannot edit this product"
            message="You can only edit products that you listed yourself."
            actionLabel="Back to dashboard"
            actionTo="/sellerdashboard"
          />
        </div>
      );
    }

    return (
      <form ref={formRef} className="layout-sidebar pf-layout" onSubmit={onSubmit} noValidate>
        <div className="stack pf-main">
          {isBulk && (
            <BulkProductTabs
              products={products}
              active={index}
              errors={errors}
              onSelect={setActive}
              onAdd={addProduct}
              onDuplicate={duplicateProduct}
              onRemove={() => setRemoveOpen(true)}
            />
          )}
          {currentErrors._server && (
            <div className="alert alert-error" role="alert">
              <i className="fas fa-circle-exclamation" aria-hidden="true" />
              <span>{currentErrors._server}</span>
            </div>
          )}
          <ProductSections
            key={current.key}
            product={current}
            errors={currentErrors}
            onChange={patchCurrent}
            onBlur={blurField}
          />
        </div>
        <ProductFormSidebar
          isEdit={isEdit}
          isBulk={isBulk}
          productCount={products.length}
          imageCount={totalImages}
          submitting={submitting}
          progress={progress}
          formError={formError}
        />
      </form>
    );
  };

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs items={[{ label: "Seller dashboard", to: "/sellerdashboard" }, { label: pageTitle }]} />
        <div className="page-header">
          <div>
            <h1>{pageTitle}</h1>
            <p>
              {isEdit
                ? "Update the details, images and stock of your listing."
                : `List one product, or up to ${MAX_BULK_PRODUCTS} at once.`}
            </p>
          </div>
        </div>

        {!isEdit && load.status === "ready" && (
          <div className="tabs pf-mode-tabs" role="tablist" aria-label="Listing mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isBulk}
              className={`tab ${!isBulk ? "is-active" : ""}`}
              onClick={() => changeMode("single")}
              disabled={submitting}
            >
              <i className="fas fa-box" aria-hidden="true" /> Single product
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isBulk}
              className={`tab ${isBulk ? "is-active" : ""}`}
              onClick={() => changeMode("bulk")}
              disabled={submitting}
            >
              <i className="fas fa-boxes-stacked" aria-hidden="true" /> Add multiple products
            </button>
          </div>
        )}

        <div className="pf-body">{renderBody()}</div>

        <ConfirmDialog
          open={removeOpen}
          title="Remove this product?"
          message="The details and images you entered for this product will be discarded."
          confirmLabel="Remove"
          danger
          onConfirm={removeProduct}
          onCancel={() => setRemoveOpen(false)}
        />
      </div>
    </main>
  );
};

export default ProductUploadForm;

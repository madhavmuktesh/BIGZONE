import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useCart } from "../../context/CartContext.jsx";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import EcoCartSummary from "../../components/EcoCartSummary.jsx";
import { CostSummary, LineImage } from "./OrderParts.jsx";
import { formatMoney, productImage } from "./orderUtils.js";
import "../../styles/orders.css";

const BLOCKING = ["PRODUCT_REMOVED", "OUT_OF_STOCK", "INSUFFICIENT_STOCK"];
const REMOVABLE = ["PRODUCT_REMOVED", "OUT_OF_STOCK"];

const CartSkeleton = () => (
  <div className="ord-layout" aria-busy="true" aria-label="Loading your cart">
    <div className="card cart-list">
      {[0, 1, 2].map((i) => (
        <div key={i} className="cart-item">
          <div className="skeleton cart-skel-thumb cart-item-thumb" />
          <div className="cart-item-info">
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line short" />
          </div>
        </div>
      ))}
    </div>
    <div className="card card-pad">
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line short" />
    </div>
  </div>
);

const ItemNotice = ({ item, busy, onFixQuantity, onAcceptPrice }) => {
  const details = item.productDetails;

  if (item.validationStatus === "PRODUCT_REMOVED") {
    return <p className="cart-notice is-error">This product is no longer available.</p>;
  }
  if (item.validationStatus === "OUT_OF_STOCK") {
    return <p className="cart-notice is-error">Out of stock right now. Remove it to continue.</p>;
  }
  if (item.validationStatus === "INSUFFICIENT_STOCK") {
    return (
      <p className="cart-notice is-error">
        Only {details.currentStock} left in stock.{" "}
        <button type="button" className="cart-link-btn" onClick={() => onFixQuantity(item)} disabled={busy}>
          Reduce to {details.currentStock}
        </button>
      </p>
    );
  }
  if (item.validationStatus === "PRICE_CHANGED") {
    return (
      <p className="cart-notice is-warn">
        Price changed from {formatMoney(item.priceAtAddition)} to {formatMoney(details.currentPrice)}.{" "}
        <button type="button" className="cart-link-btn" onClick={() => onAcceptPrice(item)} disabled={busy}>
          Accept new price
        </button>
      </p>
    );
  }
  return null;
};

const CartItem = ({ item, busy, onQuantity, onRemove, onFixQuantity, onAcceptPrice }) => {
  const details = item.productDetails;
  const name = details?.productname || "Unavailable product";
  const blocked = BLOCKING.includes(item.validationStatus);
  const stock = details?.currentStock ?? 0;
  const canIncrease = !blocked && item.quantity < stock;

  return (
    <li className={`cart-item ${blocked ? "is-blocked" : ""}`}>
      {details ? (
        <Link to={`/products/${item.product}`} aria-label={name} className="cart-item-thumb">
          <LineImage src={productImage(details)} alt={name} className="thumb thumb-lg" />
        </Link>
      ) : (
        <span className="cart-item-thumb">
          <LineImage src="" alt="" className="thumb thumb-lg" />
        </span>
      )}

      <div className="cart-item-info">
        {details ? (
          <Link to={`/products/${item.product}`} className="cart-item-name">
            {name}
          </Link>
        ) : (
          <span className="cart-item-name">{name}</span>
        )}
        {details && <p className="muted text-sm">{formatMoney(details.currentPrice)} each</p>}
        {details?.ecoScore > 0 && (
          <span className="eco-badge">
            <i className="fas fa-leaf" aria-hidden="true" /> Eco {details.ecoScore}
          </span>
        )}
        <ItemNotice item={item} busy={busy} onFixQuantity={onFixQuantity} onAcceptPrice={onAcceptPrice} />
      </div>

      <div className="cart-item-qty">
        {details && item.validationStatus !== "OUT_OF_STOCK" ? (
          <div className="qty" role="group" aria-label={`Quantity for ${name}`}>
            <button
              type="button"
              onClick={() => onQuantity(item, item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              aria-label={`Decrease quantity of ${name}`}
            >
              <i className="fas fa-minus" aria-hidden="true" />
            </button>
            <span aria-live="polite">{item.quantity}</span>
            <button
              type="button"
              onClick={() => onQuantity(item, item.quantity + 1)}
              disabled={busy || !canIncrease}
              aria-label={`Increase quantity of ${name}`}
            >
              <i className="fas fa-plus" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <span className="muted text-sm">Qty {item.quantity}</span>
        )}
      </div>

      <strong className="cart-item-total">{item.itemTotal > 0 ? formatMoney(item.itemTotal) : "-"}</strong>

      <button
        type="button"
        className="btn btn-ghost btn-icon cart-remove"
        onClick={() => onRemove(item)}
        disabled={busy}
        aria-label={`Remove ${name} from cart`}
        title="Remove"
      >
        <i className="far fa-trash-can" aria-hidden="true" />
      </button>
    </li>
  );
};

const Cart = () => {
  const { cart, error, fetchCart, removeItemFromCart, updateItemQuantity, clearCart } = useCart();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    await fetchCart();
    setReady(true);
  }, [fetchCart]);

  useEffect(() => {
    load();
  }, [load]);

  const items = useMemo(() => cart?.items || [], [cart]);
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + (item.itemTotal || 0), 0), [items]);
  const unitCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const blockingItems = items.filter((item) => BLOCKING.includes(item.validationStatus));
  const removableItems = items.filter((item) => REMOVABLE.includes(item.validationStatus));
  const hasIssues = blockingItems.length > 0;
  const anyBusy = busyId !== null || bulkBusy;

  const runItemAction = async (item, action, successMessage) => {
    setBusyId(item.product);
    try {
      await action();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const changeQuantity = (item, quantity) =>
    runItemAction(item, () => updateItemQuantity(item.product, quantity));

  const fixQuantity = (item) =>
    runItemAction(item, () => updateItemQuantity(item.product, item.productDetails.currentStock), "Quantity adjusted");

  const acceptPrice = (item) =>
    runItemAction(item, () => updateItemQuantity(item.product, item.quantity), "Price updated");

  const removeItem = (item) =>
    runItemAction(item, () => removeItemFromCart(item.product), "Item removed");

  const removeUnavailable = async () => {
    setBulkBusy(true);
    try {
      for (const item of removableItems) {
        await removeItemFromCart(item.product);
      }
      toast.success("Unavailable items removed");
    } catch (err) {
      toast.error(err.message || "Could not remove all unavailable items.");
    } finally {
      setBulkBusy(false);
    }
  };

  const confirmClearCart = async () => {
    setClearing(true);
    try {
      await clearCart();
      toast.success("Cart cleared");
      setConfirmClear(false);
    } catch (err) {
      toast.error(err.message || "Could not clear your cart.");
    } finally {
      setClearing(false);
    }
  };

  const crumbs = [{ label: "Home", to: "/" }, { label: "Cart" }];

  if (!ready) {
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <div className="page-header">
            <h1>Your cart</h1>
          </div>
          <CartSkeleton />
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <div className="page-header">
            <h1>Your cart</h1>
          </div>
          {error ? (
            <div className="alert alert-error cart-alert" role="alert">
              <span className="grow">{error}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
                Try again
              </button>
            </div>
          ) : (
            <EmptyState
              icon="fa-cart-shopping"
              title="Your cart is empty"
              message="Browse the store and add items you like. They will show up here."
              actionLabel="Start shopping"
              actionTo="/search"
            />
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs items={crumbs} />
        <div className="page-header">
          <div>
            <h1>Your cart</h1>
            <p>
              {unitCount} {unitCount === 1 ? "item" : "items"} in your cart
            </p>
          </div>
          <div className="page-header-actions">
            <Link to="/search" className="btn btn-secondary">
              Continue shopping
            </Link>
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => setConfirmClear(true)}
              disabled={anyBusy}
            >
              <i className="far fa-trash-can" aria-hidden="true" /> Clear cart
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error cart-alert" role="alert">
            {error}
          </div>
        )}

        {hasIssues && (
          <div className="alert alert-warning cart-alert" role="alert">
            <i className="fas fa-triangle-exclamation" aria-hidden="true" />
            <div className="grow">
              <strong>Some items need your attention.</strong>
              <p>Fix the highlighted items before you can check out.</p>
            </div>
            {removableItems.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={removeUnavailable}
                disabled={anyBusy}
              >
                {bulkBusy ? "Removing" : "Remove unavailable items"}
              </button>
            )}
          </div>
        )}

        <div className="ord-layout">
          <ul className="card cart-list" aria-label="Cart items">
            {items.map((item) => (
              <CartItem
                key={item.product}
                item={item}
                busy={anyBusy}
                onQuantity={changeQuantity}
                onRemove={removeItem}
                onFixQuantity={fixQuantity}
                onAcceptPrice={acceptPrice}
              />
            ))}
          </ul>

          <aside className="stack ord-sticky" aria-label="Order summary">
            <div className="card card-pad">
              <h2 className="card-title">Order summary</h2>
              <CostSummary subtotal={subtotal} itemCount={unitCount}>
                {hasIssues ? (
                  <button type="button" className="btn btn-primary btn-lg btn-block" disabled>
                    Resolve cart issues to continue
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-lg btn-block"
                    onClick={() => navigate("/checkout")}
                    disabled={anyBusy}
                  >
                    Proceed to checkout
                  </button>
                )}
              </CostSummary>
            </div>
            <EcoCartSummary items={items} />
          </aside>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        message="All items will be removed from your cart."
        confirmLabel="Clear cart"
        danger
        loading={clearing}
        onConfirm={confirmClearCart}
        onCancel={() => setConfirmClear(false)}
      />
    </main>
  );
};

export default Cart;

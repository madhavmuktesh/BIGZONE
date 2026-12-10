import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Price from "../ui/Price.jsx";
import { formatINR } from "../../utils/format.js";
import { FREE_SHIPPING_THRESHOLD, FLAT_SHIPPING_FEE, TAX_RATE } from "../../constants.js";
import { useAddToCart } from "../../hooks/useAddToCart.js";
import { useWishlist } from "../../context/WishlistContext.jsx";

const LOW_STOCK_LIMIT = 5;

const StockState = ({ stock }) => {
  if (stock <= 0) {
    return (
      <p className="pd-stock is-out">
        <i className="fas fa-circle-xmark" aria-hidden="true" /> Out of stock
      </p>
    );
  }
  if (stock <= LOW_STOCK_LIMIT) {
    return (
      <p className="pd-stock is-low">
        <i className="fas fa-circle-exclamation" aria-hidden="true" /> Only {stock} left in stock
      </p>
    );
  }
  return (
    <p className="pd-stock is-in">
      <i className="fas fa-circle-check" aria-hidden="true" /> In stock
    </p>
  );
};

const PurchasePanel = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart, pendingId, requireLogin, isAuthenticated } = useAddToCart();
  const wishlist = useWishlist();
  const [quantity, setQuantity] = useState(1);
  const actionsRef = useRef(null);
  const [actionsVisible, setActionsVisible] = useState(true);

  useEffect(() => {
    const node = actionsRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setActionsVisible(entry.isIntersecting), {
      rootMargin: "-72px 0px 0px 0px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const stock = product.stock?.quantity ?? 0;
  const inStock = stock > 0;
  const safeQuantity = Math.min(Math.max(quantity, 1), Math.max(stock, 1));
  const adding = pendingId === product._id;
  const saved = wishlist.has(product._id);
  const savings = product.originalPrice > product.productprice ? product.originalPrice - product.productprice : 0;

  const buyNow = () => {
    if (!isAuthenticated) {
      requireLogin("Please sign in to continue");
      return;
    }
    navigate("/checkout", {
      state: {
        buyNowItem: {
          productId: product._id,
          quantity: safeQuantity,
          productname: product.productname,
          productprice: product.productprice,
          image: product.images?.[0]?.url,
        },
      },
    });
  };

  return (
    <div className="pd-buy stack">
      <div className="stack-sm">
        <Price price={product.productprice} originalPrice={product.originalPrice} size="2rem" />
        {savings > 0 && <p className="pd-savings">You save {formatINR(savings)}</p>}
        <p className="muted text-sm">+ {Math.round(TAX_RATE * 100)}% GST added at checkout</p>
      </div>

      <StockState stock={stock} />

      <div className="pd-qty-row">
        <span className="label" id="pd-qty-label">
          Quantity
        </span>
        <div className="qty" role="group" aria-labelledby="pd-qty-label">
          <button
            type="button"
            onClick={() => setQuantity(safeQuantity - 1)}
            disabled={!inStock || safeQuantity <= 1}
            aria-label="Decrease quantity"
          >
            <i className="fas fa-minus" aria-hidden="true" />
          </button>
          <span aria-live="polite">{safeQuantity}</span>
          <button
            type="button"
            onClick={() => setQuantity(safeQuantity + 1)}
            disabled={!inStock || safeQuantity >= stock}
            aria-label="Increase quantity"
          >
            <i className="fas fa-plus" aria-hidden="true" />
          </button>
        </div>
        {inStock && <span className="muted text-sm">Subtotal {formatINR(product.productprice * safeQuantity)}</span>}
      </div>

      <div className="pd-actions" ref={actionsRef}>
        <button
          type="button"
          className={`btn btn-primary btn-lg pd-add ${adding ? "is-loading" : ""}`}
          onClick={() => addToCart(product, safeQuantity)}
          disabled={!inStock || adding}
        >
          <i className="fas fa-cart-plus" aria-hidden="true" /> Add to cart
        </button>
        <button type="button" className="btn btn-dark btn-lg pd-buynow" onClick={buyNow} disabled={!inStock}>
          <i className="fas fa-bolt" aria-hidden="true" /> Buy now
        </button>
        <button
          type="button"
          className={`btn btn-secondary pd-heart ${saved ? "is-saved" : ""}`}
          onClick={() => wishlist.toggle(product)}
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <i className={`${saved ? "fas" : "far"} fa-heart`} aria-hidden="true" />
        </button>
      </div>

      <p className="pd-ship muted text-sm">
        <i className="fas fa-truck-fast" aria-hidden="true" /> Free delivery on orders above{" "}
        {formatINR(FREE_SHIPPING_THRESHOLD)}, otherwise {formatINR(FLAT_SHIPPING_FEE)}.
      </p>

      <ul className="pd-assure">
        <li>
          <i className="fas fa-hand-holding-dollar" aria-hidden="true" /> Cash on delivery. Pay when it arrives.
        </li>
        <li>
          <i className="fas fa-ban" aria-hidden="true" /> Cancel for free any time before it ships.
        </li>
        <li>
          <i className="fas fa-file-invoice" aria-hidden="true" /> Invoice available for every order.
        </li>
      </ul>

      {inStock && (
        <div className={`pd-sticky-bar ${actionsVisible ? "" : "is-visible"}`} inert={actionsVisible}>
          <div className="pd-sticky-price">
            <strong>{formatINR(product.productprice * safeQuantity)}</strong>
            {safeQuantity > 1 && <span>{safeQuantity} items</span>}
          </div>
          <button
            type="button"
            className={`btn btn-primary pd-sticky-add ${adding ? "is-loading" : ""}`}
            onClick={() => addToCart(product, safeQuantity)}
            disabled={adding}
          >
            <i className="fas fa-cart-plus" aria-hidden="true" /> Add to cart
          </button>
          <button type="button" className="btn btn-dark" onClick={buyNow}>
            Buy now
          </button>
        </div>
      )}
    </div>
  );
};

export default PurchasePanel;

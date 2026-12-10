import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { apiRequest, getCurrentUserAPI } from "../../services/api.js";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import EcoCartSummary from "../../components/EcoCartSummary.jsx";
import { CostSummary, LineImage } from "./OrderParts.jsx";
import { calcCosts, formatMoney, productImage } from "./orderUtils.js";
import "../../styles/orders.css";

const CART_BLOCKING = ["PRODUCT_REMOVED", "OUT_OF_STOCK", "INSUFFICIENT_STOCK"];

const LINE_ISSUES = {
  PRODUCT_REMOVED: "This product is no longer available.",
  OUT_OF_STOCK: "This product is out of stock.",
  INSUFFICIENT_STOCK: "Not enough stock for this quantity.",
};

const crumbs = [{ label: "Home", to: "/" }, { label: "Cart", to: "/cart" }, { label: "Checkout" }];

const toAddressPayload = (address) => ({
  fullName: address.fullName,
  mobile: address.mobile,
  house: address.house,
  area: address.area,
  city: address.city,
  state: address.state,
  pincode: address.pincode,
  country: address.country || "India",
});

const cartLines = (items) =>
  items.map((item) => ({
    id: item.product,
    name: item.productDetails?.productname || "Unavailable product",
    image: productImage(item.productDetails),
    price: item.productDetails?.currentPrice ?? 0,
    quantity: item.quantity,
    productDetails: item.productDetails,
    lineTotal: item.itemTotal || 0,
    status: item.validationStatus,
  }));

const buyNowLines = (product, quantity) => [
  {
    id: product._id,
    name: product.productname,
    image: productImage(product),
    price: product.productprice,
    quantity,
    productDetails: { ecoScore: product.ecoScore, co2SavedKg: product.co2SavedKg },
    lineTotal: product.productprice * quantity,
    status: (product.stock?.quantity ?? 0) >= quantity ? "OK" : "INSUFFICIENT_STOCK",
  },
];

const StepHeader = ({ number, title, action }) => (
  <div className="co-step-head">
    <span className="co-step-num" aria-hidden="true">
      {number}
    </span>
    <h2 className="co-step-title">{title}</h2>
    {action}
  </div>
);

const AddressCard = ({ address, selected, onSelect }) => (
  <label className={`co-address ${selected ? "is-selected" : ""}`}>
    <input
      type="radio"
      name="co-address"
      className="co-radio"
      checked={selected}
      onChange={() => onSelect(address._id)}
    />
    <span className="co-address-mark" aria-hidden="true">
      <i className="fas fa-check" />
    </span>
    <span className="co-address-body">
      <span className="co-address-name">
        {address.fullName}
        {address.makeDefault && <span className="badge badge-primary">Default</span>}
      </span>
      <span>
        {address.house}, {address.area}
      </span>
      <span>
        {address.city}, {address.state} - {address.pincode}
      </span>
      <span>{address.country}</span>
      <span className="muted">
        <i className="fas fa-phone" aria-hidden="true" /> {address.mobile}
      </span>
    </span>
  </label>
);

const AddressSection = ({ state, selectedId, onSelect, onRetry }) => {
  const location = useLocation();
  const { loading, error, addresses } = state;

  return (
    <section className="card card-pad" aria-labelledby="co-address-title">
      <StepHeader
        number={1}
        title="Delivery address"
        action={
          addresses.length > 0 ? (
            <Link to="/addaddress" state={{ from: "/checkout", fromState: location.state }} className="btn btn-soft btn-sm">
              <i className="fas fa-plus" aria-hidden="true" /> Add new
            </Link>
          ) : null
        }
      />
      <span id="co-address-title" className="sr-only">
        Delivery address
      </span>

      {loading && (
        <div className="co-addresses" aria-busy="true">
          {[0, 1].map((i) => (
            <div key={i} className="skeleton co-skel-address" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          <span className="grow">{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && addresses.length === 0 && (
        <div className="co-no-address">
          <p className="muted">You have no saved addresses. Add one so we know where to deliver.</p>
          <Link to="/addaddress" state={{ from: "/checkout", fromState: location.state }} className="btn btn-primary">
            <i className="fas fa-plus" aria-hidden="true" /> Add an address
          </Link>
        </div>
      )}

      {!loading && !error && addresses.length > 0 && (
        <div className="co-addresses" role="radiogroup" aria-label="Choose a delivery address">
          {addresses.map((address) => (
            <AddressCard
              key={address._id}
              address={address}
              selected={address._id === selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </section>
  );
};

const PaymentSection = () => (
  <section className="card card-pad" aria-labelledby="co-payment-title">
    <StepHeader number={2} title="Payment method" />
    <span id="co-payment-title" className="sr-only">
      Payment method
    </span>
    <label className="co-address is-selected co-pay">
      <input type="radio" name="co-payment" className="co-radio" checked readOnly />
      <span className="co-address-mark" aria-hidden="true">
        <i className="fas fa-check" />
      </span>
      <span className="co-address-body">
        <span className="co-address-name">
          <i className="fas fa-hand-holding-dollar" aria-hidden="true" /> Cash on delivery
        </span>
        <span className="muted">Pay in cash when your order arrives. No online payment needed.</span>
      </span>
    </label>
  </section>
);

const ReviewSection = ({ lines }) => (
  <section className="card card-pad" aria-labelledby="co-review-title">
    <StepHeader number={3} title="Review items" />
    <span id="co-review-title" className="sr-only">
      Review items
    </span>
    <ul className="co-lines">
      {lines.map((line) => (
        <li key={line.id} className="co-line">
          <LineImage src={line.image} alt={line.name} className="thumb ord-thumb" />
          <div className="grow">
            <Link to={`/products/${line.id}`} className="co-line-name">
              {line.name}
            </Link>
            <p className="muted text-sm">
              {formatMoney(line.price)} x {line.quantity}
            </p>
            {LINE_ISSUES[line.status] && <p className="cart-notice is-error">{LINE_ISSUES[line.status]}</p>}
          </div>
          <strong>{formatMoney(line.lineTotal)}</strong>
        </li>
      ))}
    </ul>
  </section>
);

const useAddresses = () => {
  const [state, setState] = useState({ loading: true, error: "", addresses: [] });
  const [selectedId, setSelectedId] = useState("");

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await apiRequest("/addresses");
      const addresses = Array.isArray(data.addresses) ? data.addresses : [];
      setState({ loading: false, error: "", addresses });
      setSelectedId((current) => {
        if (addresses.some((a) => a._id === current)) return current;
        return (addresses.find((a) => a.makeDefault) || addresses[0])?._id || "";
      });
    } catch (err) {
      setState({ loading: false, error: err.message || "Could not load your addresses.", addresses: [] });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { state, selectedId, setSelectedId, reload: load };
};

const useCheckoutSource = (buyNow) => {
  const { cart, error: cartError, fetchCart } = useCart();
  const [cartReady, setCartReady] = useState(Boolean(buyNow));
  const [product, setProduct] = useState(null);
  const [productState, setProductState] = useState({ loading: Boolean(buyNow), error: "" });
  const buyNowId = buyNow?.productId;

  const loadSource = useCallback(async () => {
    if (buyNowId) {
      setProductState({ loading: true, error: "" });
      try {
        const data = await apiRequest(`/products/${buyNowId}`);
        setProduct(data.product);
        setProductState({ loading: false, error: "" });
      } catch (err) {
        setProductState({ loading: false, error: err.message || "Could not load this product." });
      }
      return;
    }
    await fetchCart();
    setCartReady(true);
  }, [buyNowId, fetchCart]);

  useEffect(() => {
    loadSource();
  }, [loadSource]);

  const lines = useMemo(() => {
    if (buyNowId) return product ? buyNowLines(product, buyNow.quantity) : [];
    return cartLines(cart?.items || []);
  }, [buyNowId, buyNow, product, cart]);

  const loading = buyNowId ? productState.loading : !cartReady;
  const error = buyNowId ? productState.error : cartError;

  return { lines, loading, error, reload: loadSource };
};

const CheckoutPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { fetchCart } = useCart();

  const rawBuyNow = location.state?.buyNowItem;
  const buyNow = useMemo(() => {
    const quantity = Number(rawBuyNow?.quantity);
    if (!rawBuyNow?.productId || !Number.isInteger(quantity) || quantity < 1) return null;
    return { productId: rawBuyNow.productId, quantity };
  }, [rawBuyNow]);

  const { lines, loading, error, reload } = useCheckoutSource(buyNow);
  const { state: addressState, selectedId, setSelectedId, reload: reloadAddresses } = useAddresses();
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState("");
  const orderKey = useRef(crypto.randomUUID());
  const { setUser } = useAuth();

  const selectedAddress = addressState.addresses.find((a) => a._id === selectedId);
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const unitCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const hasIssues = lines.some((line) => CART_BLOCKING.includes(line.status));
  const costs = calcCosts(subtotal);

  const placeOrder = async () => {
    if (!selectedAddress || hasIssues || placing) return;
    setPlacing(true);
    setOrderError("");
    try {
      const shippingAddress = toAddressPayload(selectedAddress);
      const data = buyNow
        ? await apiRequest("/orders/buy-now", {
            method: "POST",
            headers: { "Idempotency-Key": orderKey.current },
            body: {
              buyNowItem: { productId: buyNow.productId, quantity: buyNow.quantity },
              shippingAddress,
              paymentMethod: "COD",
            },
          })
        : await apiRequest("/orders/create", {
            method: "POST",
            headers: { "Idempotency-Key": orderKey.current },
            body: { shippingAddress, paymentMethod: "COD" },
          });

      toast.success("Order placed successfully");
      getCurrentUserAPI()
        .then((profile) => profile.user && setUser(profile.user))
        .catch(() => {});
      navigate(`/orders/${data.order._id}`, { replace: true, state: { justPlaced: true } });
      if (!buyNow) fetchCart();
    } catch (err) {
      setOrderError(err.message || "We could not place your order. Please try again.");
      if (!buyNow) fetchCart();
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <div className="page-header">
            <h1>Checkout</h1>
          </div>
          <div className="ord-layout" aria-busy="true" aria-label="Loading checkout">
            <div className="stack">
              <div className="skeleton co-skel-block" />
              <div className="skeleton co-skel-block" />
            </div>
            <div className="skeleton co-skel-block" />
          </div>
        </div>
      </main>
    );
  }

  if (error && lines.length === 0) {
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <div className="alert alert-error" role="alert">
            <span className="grow">{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={reload}>
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (lines.length === 0) {
    return (
      <main className="page">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <EmptyState
            icon="fa-cart-shopping"
            title="Nothing to check out"
            message="Your cart is empty. Add something to your cart and come back to place your order."
            actionLabel="Start shopping"
            actionTo="/search"
          />
        </div>
      </main>
    );
  }

  const placeDisabled = placing || hasIssues || !selectedAddress;
  const placeHint = hasIssues
    ? "Some items are unavailable."
    : !selectedAddress && !addressState.loading
      ? "Choose a delivery address to continue."
      : "";

  return (
    <main className="page co-page-pad">
      <div className="container">
        <Breadcrumbs items={crumbs} />
        <div className="page-header">
          <div>
            <h1>Checkout</h1>
            <p>{buyNow ? "Buying now. Your cart stays untouched." : "Review your order and place it."}</p>
          </div>
        </div>

        {hasIssues && (
          <div className="alert alert-warning cart-alert" role="alert">
            <i className="fas fa-triangle-exclamation" aria-hidden="true" />
            <div className="grow">
              <strong>Some items are no longer available in the requested quantity.</strong>
              <p>
                {buyNow ? (
                  <>Go back to the product and choose a lower quantity.</>
                ) : (
                  <>
                    Update your <Link to="/cart">cart</Link> to continue.
                  </>
                )}
              </p>
            </div>
          </div>
        )}

        {orderError && (
          <div className="alert alert-error cart-alert" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span className="grow">{orderError}</span>
          </div>
        )}

        <div className="ord-layout">
          <div className="stack">
            <AddressSection
              state={addressState}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onRetry={reloadAddresses}
            />
            <PaymentSection />
            <ReviewSection lines={lines} />
          </div>

          <aside className="stack ord-sticky" aria-label="Order summary">
            <div className="card card-pad">
              <h2 className="card-title">Order summary</h2>
              <CostSummary subtotal={subtotal} itemCount={unitCount}>
                {selectedAddress && (
                  <p className="co-ship-to text-sm">
                    <i className="fas fa-location-dot" aria-hidden="true" /> Delivering to{" "}
                    <strong>{selectedAddress.fullName}</strong>, {selectedAddress.city} {selectedAddress.pincode}
                  </p>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-lg btn-block"
                  onClick={placeOrder}
                  disabled={placeDisabled}
                >
                  {placing ? <span className="spinner" aria-hidden="true" /> : <i className="fas fa-lock" aria-hidden="true" />}
                  {placing ? "Placing order" : `Place order - ${formatMoney(costs.total)}`}
                </button>
                {placeHint && <p className="text-xs muted text-center">{placeHint}</p>}
                <p className="text-xs muted text-center">
                  By placing your order you agree to pay {formatMoney(costs.total)} in cash on delivery.
                </p>
              </CostSummary>
            </div>
            <EcoCartSummary items={lines} />
          </aside>
        </div>
      </div>

      <div className="co-mobile-bar">
        <div className="co-mobile-total">
          <span>Total</span>
          <strong>{formatMoney(costs.total)}</strong>
        </div>
        <button
          type="button"
          className={`btn btn-primary btn-lg ${placing ? "is-loading" : ""}`}
          onClick={placeOrder}
          disabled={placeDisabled}
        >
          <i className="fas fa-lock" aria-hidden="true" /> Place order
        </button>
      </div>
    </main>
  );
};

export default CheckoutPage;

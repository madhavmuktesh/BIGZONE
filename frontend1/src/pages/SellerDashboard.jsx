import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import OrdersTab from "../components/seller/OrdersTab.jsx";
import ProductsTab from "../components/seller/ProductsTab.jsx";
import StatCards from "../components/seller/StatCards.jsx";
import { useMyProducts, useOrderSummary } from "../components/seller/useSellerData.js";
import "../styles/seller.css";

const TABS = [
  { id: "products", label: "Products", icon: "fa-boxes-stacked" },
  { id: "orders", label: "Orders", icon: "fa-receipt" },
];

const SellerDashboard = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState("products");
  const products = useMyProducts();
  const orderSummary = useOrderSummary();

  return (
    <main className="page">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Seller dashboard</h1>
            <p>{user?.fullname ? `Manage the products and orders of ${user.fullname}.` : "Manage your products and orders."}</p>
          </div>
          <div className="page-header-actions">
            <Link to="/form" className="btn btn-primary">
              <i className="fas fa-plus" aria-hidden="true" /> Add new product
            </Link>
          </div>
        </div>

        {orderSummary.error && (
          <div className="alert alert-error sd-alert mb-4" role="alert">
            <i className="fas fa-circle-exclamation" aria-hidden="true" />
            <span className="grow">Order statistics could not be loaded: {orderSummary.error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={orderSummary.reload}>
              Retry
            </button>
          </div>
        )}

        <StatCards products={products} orderSummary={orderSummary} />

        <div className="tabs sd-tabs" role="tablist" aria-label="Dashboard sections">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`sd-tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls={`sd-panel-${item.id}`}
              className={`tab ${tab === item.id ? "is-active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <i className={`fas ${item.icon}`} aria-hidden="true" /> {item.label}
            </button>
          ))}
        </div>

        <div className="sd-panel" role="tabpanel" id={`sd-panel-${tab}`} aria-labelledby={`sd-tab-${tab}`}>
          {tab === "products" ? (
            <ProductsTab products={products} onReload={products.reload} onDeleted={products.removeLocal} />
          ) : (
            <OrdersTab
              onOrdersChanged={() => {
                orderSummary.reload();
                products.reload();
              }}
            />
          )}
        </div>
      </div>
    </main>
  );
};

export default SellerDashboard;

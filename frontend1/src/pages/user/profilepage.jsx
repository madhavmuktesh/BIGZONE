import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { apiRequest } from "../../services/api.js";
import Breadcrumbs from "../../components/ui/Breadcrumbs.jsx";
import { addressLines } from "../addressData.js";
import ChangePasswordForm from "./ChangePasswordForm.jsx";
import DeleteAccountModal from "./DeleteAccountModal.jsx";
import "../../styles/account.css";

const ROLE_LABELS = { user: "Buyer", seller: "Seller", admin: "Admin" };

const formatMonthYear = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : null;

const EcoImpact = ({ stats }) => {
  const count = stats?.ecoOrderCount || 0;
  const score = stats?.totalEcoScore || 0;
  const co2 = stats?.totalCo2SavedKg || 0;

  if (count === 0) {
    return (
      <p className="muted">
        You have no eco-rated orders yet. Order products with an eco score to start tracking the CO2 you save.
      </p>
    );
  }

  const average = (score / count).toFixed(1);
  const items = [
    { value: co2.toFixed(1), label: "kg CO2 saved" },
    { value: count, label: "Eco orders" },
    { value: score, label: "Total eco score" },
    { value: average, label: "Average eco score" },
  ];

  return (
    <div className="acc-stats">
      {items.map((item) => (
        <div key={item.label} className="acc-stat">
          <div className="acc-stat-value">{item.value}</div>
          <div className="acc-stat-label">{item.label}</div>
        </div>
      ))}
    </div>
  );
};

const DefaultAddress = ({ state, onRetry }) => {
  if (state.loading) {
    return (
      <div aria-busy="true">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="alert alert-error" role="alert">
        <span className="grow">{state.error}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  if (!state.address) {
    return (
      <div className="stack-sm">
        <p className="muted">You have not saved a delivery address yet.</p>
        <div>
          <Link to="/addaddress" className="btn btn-soft btn-sm">
            <i className="fas fa-plus" aria-hidden="true" /> Add address
          </Link>
        </div>
      </div>
    );
  }

  const { address } = state;
  return (
    <div className="acc-address">
      <strong>{address.fullName}</strong>
      {addressLines(address).map((line) => (
        <div key={line}>{line}</div>
      ))}
      <div className="muted">Phone: {address.mobile}</div>
    </div>
  );
};

const ProfilePage = () => {
  const { user, setUser } = useAuth();
  const [addressState, setAddressState] = useState({ loading: true, error: "", address: null });
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadAddress = useCallback(async () => {
    setAddressState({ loading: true, error: "", address: null });
    try {
      const data = await apiRequest("/addresses");
      const list = data.addresses || [];
      const address = list.find((item) => item.makeDefault) || list[0] || null;
      setAddressState({ loading: false, error: "", address });
    } catch (error) {
      setAddressState({ loading: false, error: error.message || "Could not load your address.", address: null });
    }
  }, []);

  useEffect(() => {
    loadAddress();
  }, [loadAddress]);

  useEffect(() => {
    apiRequest("/users/profile")
      .then((data) => data.user && setUser(data.user))
      .catch(() => {});
  }, [setUser]);

  if (!user) return null;

  const isSeller = user.role === "seller" || user.role === "admin";
  const memberSince = formatMonthYear(user.createdAt);
  const bio = user.profile?.bio;

  const links = [
    { to: "/orders", icon: "fa-box", label: "My orders" },
    { to: "/address", icon: "fa-location-dot", label: "Manage addresses" },
    ...(isSeller
      ? [
          { to: "/sellerdashboard", icon: "fa-chart-line", label: "Seller dashboard" },
          { to: "/form", icon: "fa-circle-plus", label: "Sell a product" },
        ]
      : []),
  ];

  return (
    <main className="page">
      <div className="container">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "My profile" }]} />

        <div className="acc-layout">
          <aside className="acc-side">
            <section className="card acc-identity" aria-labelledby="profile-name">
              <div className="acc-cover" aria-hidden="true" />
              <div className="acc-identity-body">
                <div className="avatar avatar-lg acc-avatar">
                  {user.profilePhoto?.url ? (
                    <img src={user.profilePhoto.url} alt={`${user.fullname} profile`} />
                  ) : (
                    <span aria-hidden="true">{user.fullname?.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <h1 id="profile-name">{user.fullname}</h1>
                <span className="badge badge-primary">{ROLE_LABELS[user.role] || user.role}</span>
                <ul className="acc-meta">
                  <li>
                    <i className="fas fa-envelope" aria-hidden="true" />
                    <span>{user.email}</span>
                  </li>
                  {memberSince && (
                    <li>
                      <i className="fas fa-calendar-check" aria-hidden="true" />
                      <span>Member since {memberSince}</span>
                    </li>
                  )}
                </ul>
                {bio && <p className="acc-bio">{bio}</p>}
                <Link to="/editprofile" className="btn btn-primary btn-block">
                  <i className="fas fa-pen" aria-hidden="true" /> Edit profile
                </Link>
              </div>
            </section>
          </aside>

          <div className="acc-grid">
            <section className="card acc-card" aria-labelledby="eco-title">
              <h2 id="eco-title" className="acc-title">
                <i className="fas fa-leaf acc-title-icon" aria-hidden="true" /> Your eco impact
              </h2>
              <EcoImpact stats={user.ecoStats} />
            </section>

            <section className="card acc-card" aria-labelledby="links-title">
              <h2 id="links-title" className="acc-title">
                Quick links
              </h2>
              <nav className="acc-links" aria-label="Account shortcuts">
                {links.map((link) => (
                  <Link key={link.to} to={link.to} className="acc-link">
                    <span className="acc-link-icon">
                      <i className={`fas ${link.icon}`} aria-hidden="true" />
                    </span>
                    {link.label}
                    <i className="fas fa-chevron-right acc-link-chevron" aria-hidden="true" />
                  </Link>
                ))}
              </nav>
            </section>

            <section className="card acc-card" aria-labelledby="address-title">
              <div className="acc-card-head">
                <h2 id="address-title" className="acc-title acc-title-flush">
                  Default delivery address
                </h2>
                <Link to="/address" className="link-arrow">
                  Manage
                </Link>
              </div>
              <DefaultAddress state={addressState} onRetry={loadAddress} />
            </section>

            <section className="card acc-card acc-danger" aria-labelledby="danger-title">
              <h2 id="danger-title" className="acc-title acc-title-flush">
                Delete account
              </h2>
              <p className="muted text-sm">
                Permanently remove your account, addresses and cart. This cannot be undone.
              </p>
              <button
                type="button"
                className="btn btn-danger-outline acc-danger-btn"
                onClick={() => setDeleteOpen(true)}
              >
                <i className="fas fa-trash" aria-hidden="true" /> Delete account
              </button>
            </section>

            <section className="card acc-card acc-wide" aria-labelledby="password-title">
              <h2 id="password-title" className="acc-title">
                <i className="fas fa-shield-halved acc-title-icon" aria-hidden="true" /> Change password
              </h2>
              <ChangePasswordForm />
            </section>
          </div>
        </div>
      </div>

      <DeleteAccountModal open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </main>
  );
};

export default ProfilePage;

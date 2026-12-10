import { Link } from "react-router-dom";
import { FREE_SHIPPING_THRESHOLD } from "../../constants.js";
import { formatINR } from "../../utils/format.js";
import "../../styles/account.css";

const Logo = ({ light = false }) => (
  <Link to="/" className={`logo ${light ? "logo-light" : ""}`} aria-label="BIGZONE home">
    <span className="logo-mark">
      <i className="fas fa-leaf" aria-hidden="true" />
    </span>
    BIGZONE
  </Link>
);

const POINTS = [
  {
    icon: "fa-leaf",
    title: "Eco score on every product",
    text: "See the environmental impact before you buy and track the CO2 you save.",
  },
  {
    icon: "fa-hand-holding-dollar",
    title: "Cash on delivery",
    text: "Pay when your order arrives at your door.",
  },
  {
    icon: "fa-truck-fast",
    title: `Free delivery over ${formatINR(FREE_SHIPPING_THRESHOLD)}`,
    text: "Fast shipping with simple, transparent pricing.",
  },
];

const AuthLayout = ({ children, wide = false }) => (
  <div className="auth-page">
    <aside className="auth-brand">
      <Logo light />
      <div className="stack" style={{ gap: "var(--space-6)" }}>
        <div>
          <h2>Shop smarter. Shop greener.</h2>
          <p className="auth-brand-lead">
            One marketplace for everyday essentials, with the planet in mind.
          </p>
        </div>
        <ul className="auth-points">
          {POINTS.map((point) => (
            <li key={point.title}>
              <span className="auth-point-icon">
                <i className={`fas ${point.icon}`} aria-hidden="true" />
              </span>
              <div>
                <strong>{point.title}</strong>
                <span>{point.text}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="auth-brand-foot">BIGZONE</p>
    </aside>
    <main className="auth-main">
      <span className="auth-mobile-logo">
        <Logo />
      </span>
      <div className={`card auth-card ${wide ? "auth-card-wide" : ""}`}>{children}</div>
    </main>
  </div>
);

export default AuthLayout;

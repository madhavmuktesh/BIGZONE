import { Link } from "react-router-dom";
import "../styles/product.css";

const NotFound = () => (
  <main className="page">
    <div className="container nf-wrap">
      <div className="nf-art" aria-hidden="true">
        <span className="nf-digit">4</span>
        <span className="nf-orb">
          <i className="fas fa-box-open" />
        </span>
        <span className="nf-digit">4</span>
      </div>
      <h1>Page not found</h1>
      <p className="muted nf-text">
        We could not find the page you were looking for. The link may be broken, or the page may have moved.
      </p>
      <div className="row row-wrap nf-actions">
        <Link to="/" className="btn btn-primary btn-lg">
          <i className="fas fa-house" aria-hidden="true" /> Back to home
        </Link>
        <Link to="/search" className="btn btn-secondary btn-lg">
          <i className="fas fa-magnifying-glass" aria-hidden="true" /> Browse products
        </Link>
      </div>
    </div>
  </main>
);

export default NotFound;

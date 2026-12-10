import { Link } from "react-router-dom";
import { CATEGORIES, categoryLink, FREE_SHIPPING_THRESHOLD } from "../../constants.js";
import { formatINR } from "../../utils/format.js";
import Logo from "../ui/Logo.jsx";

const Footer = () => (
  <footer className="footer">
    <div className="container footer-grid">
      <div className="footer-brand">
        <Logo light />
        <p>
          Everyday shopping with a greener choice built in. Every product in ECOZONE carries an eco score and a
          CO₂ estimate.
        </p>
        <p className="footer-note">
          <i className="fas fa-truck" aria-hidden="true" /> Free delivery over {formatINR(FREE_SHIPPING_THRESHOLD)}
          &nbsp;·&nbsp;
          <i className="fas fa-hand-holding-dollar" aria-hidden="true" /> Cash on delivery
        </p>
      </div>

      <div>
        <h4>Shop</h4>
        <ul>
          <li>
            <Link to="/search">All products</Link>
          </li>
          {CATEGORIES.slice(0, 5).map((category) => (
            <li key={category.name}>
              <Link to={categoryLink(category.name)}>{category.name}</Link>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h4>ECOZONE</h4>
        <ul>
          <li>
            <Link to="/ecozone">Eco-friendly picks</Link>
          </li>
          <li>
            <Link to="/form">Sell a product</Link>
          </li>
          <li>
            <Link to="/sellerdashboard">Seller dashboard</Link>
          </li>
        </ul>
      </div>

      <div>
        <h4>Your account</h4>
        <ul>
          <li>
            <Link to="/profile">Profile</Link>
          </li>
          <li>
            <Link to="/orders">Orders</Link>
          </li>
          <li>
            <Link to="/address">Addresses</Link>
          </li>
          <li>
            <Link to="/cart">Cart</Link>
          </li>
        </ul>
      </div>
    </div>

    <div className="footer-bottom">
      <div className="container">
        <span>© {new Date().getFullYear()} BIGZONE. All rights reserved.</span>
      </div>
    </div>
  </footer>
);

export default Footer;

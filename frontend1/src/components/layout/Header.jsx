import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { API_BASE_URL } from "../../config.js";
import { apiRequest } from "../../services/api.js";
import { CATEGORIES, categoryLink } from "../../constants.js";
import { formatINR } from "../../utils/format.js";

const MIN_QUERY_LENGTH = 2;

const SearchBox = () => {
  const navigate = useNavigate();
  const listId = useId();
  const wrapRef = useRef(null);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const term = query.trim();
    if (term.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setOpen(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await fetch(
          `${API_BASE_URL}/products/search?query=${encodeURIComponent(term)}&limit=6`,
          { signal: controller.signal }
        );
        const data = await res.json();
        const list = data.products || [];
        setSuggestions(list);
        setOpen(list.length > 0);
        setActive(-1);
      } catch (error) {
        if (error.name !== "AbortError") setSuggestions([]);
      } finally {
        setBusy(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const close = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const reset = () => {
    setQuery("");
    setSuggestions([]);
    setOpen(false);
    setActive(-1);
  };

  const submit = (event) => {
    event?.preventDefault();
    const term = query.trim();
    if (!term) return toast.error("Type something to search");
    navigate(`/search?query=${encodeURIComponent(term)}`);
    reset();
  };

  const openProduct = (product) => {
    navigate(`/products/${product._id}`);
    reset();
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") return setOpen(false);
    if (!open) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      openProduct(suggestions[active]);
    }
  };

  return (
    <div className="hsearch" ref={wrapRef}>
      <form onSubmit={submit} role="search" className="hsearch-form">
        <i className="fas fa-search hsearch-icon" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => suggestions.length && setOpen(true)}
          placeholder="Search products, brands and categories"
          aria-label="Search products"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          autoComplete="off"
        />
        {busy && <span className="spinner hsearch-spin" aria-hidden="true" />}
        <button type="submit" className="btn btn-primary btn-sm">
          Search
        </button>
      </form>

      {open && (
        <ul className="hsearch-list" id={listId} role="listbox">
          {suggestions.map((product, index) => (
            <li key={product._id} role="option" aria-selected={index === active}>
              <button
                type="button"
                className={index === active ? "is-active" : ""}
                onMouseEnter={() => setActive(index)}
                onClick={() => openProduct(product)}
              >
                {product.images?.[0]?.url ? (
                  <img src={product.images[0].url} alt="" />
                ) : (
                  <span className="hsearch-noimg" />
                )}
                <span className="grow">
                  <strong>{product.productname}</strong>
                  <small>{product.category}</small>
                </span>
                <span className="fw-700">{formatINR(product.productprice)}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="hsearch-all" onClick={submit}>
              See all results for &ldquo;{query.trim()}&rdquo;
            </button>
          </li>
        </ul>
      )}
    </div>
  );
};

const AccountMenu = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const signOut = async () => {
    setOpen(false);
    await logout();
    toast.success("You have been signed out");
    navigate("/");
  };

  const initial = user?.fullname?.trim()?.[0]?.toUpperCase() || "U";

  return (
    <div className="amenu" ref={ref}>
      <button
        type="button"
        className="amenu-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="avatar">
          {user?.profilePhoto?.url ? <img src={user.profilePhoto.url} alt="" /> : initial}
        </span>
        <span className="amenu-name">{user?.fullname?.split(" ")[0]}</span>
        <i className="fas fa-chevron-down" aria-hidden="true" />
      </button>

      {open && (
        <div className="amenu-panel" role="menu">
          <div className="amenu-head">
            <strong>{user?.fullname}</strong>
            <small>{user?.email}</small>
          </div>
          <Link to="/profile" role="menuitem">
            <i className="fas fa-user" aria-hidden="true" /> My profile
          </Link>
          <Link to="/orders" role="menuitem">
            <i className="fas fa-box" aria-hidden="true" /> Orders
          </Link>
          <Link to="/address" role="menuitem">
            <i className="fas fa-location-dot" aria-hidden="true" /> Addresses
          </Link>
          <Link to="/sellerdashboard" role="menuitem">
            <i className="fas fa-store" aria-hidden="true" /> Seller dashboard
          </Link>
          <Link to="/form" role="menuitem">
            <i className="fas fa-plus" aria-hidden="true" /> Sell a product
          </Link>
          <button type="button" onClick={signOut} role="menuitem" className="amenu-out">
            <i className="fas fa-right-from-bracket" aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
};

const Header = () => {
  const { isAuthenticated } = useAuth();
  const { cartCount } = useCart();
  const { pathname } = useLocation();
  const [city, setCity] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      setCity("");
      return undefined;
    }

    let cancelled = false;
    apiRequest("/addresses")
      .then((data) => {
        if (cancelled) return;
        const list = data.addresses || [];
        setCity((list.find((a) => a.makeDefault) || list[0])?.city || "");
      })
      .catch(() => !cancelled && setCity(""));

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, pathname]);

  return (
    <header className="header">
      <div className="container header-main">
        <Link to="/" className="logo" aria-label="BIGZONE home">
          <span className="logo-mark">
            <i className="fas fa-leaf" aria-hidden="true" />
          </span>
          BIGZONE
        </Link>

        <SearchBox />

        <nav className="header-actions" aria-label="Account">
          <NavLink to="/ecozone" className="haction">
            <i className="fas fa-seedling" aria-hidden="true" />
            <span>ECOZONE</span>
          </NavLink>

          <NavLink to="/cart" className="haction" aria-label={`Cart, ${cartCount} items`}>
            <i className="fas fa-shopping-cart" aria-hidden="true" />
            <span>Cart</span>
            {cartCount > 0 && <span className="haction-count">{cartCount}</span>}
          </NavLink>

          {isAuthenticated ? (
            <AccountMenu />
          ) : (
            <div className="row">
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm hide-sm">
                Sign up
              </Link>
            </div>
          )}
        </nav>
      </div>

      <div className="header-sub">
        <div className="container header-sub-inner">
          <nav className="catnav" aria-label="Categories">
            <Link to="/search">All products</Link>
            {CATEGORIES.filter((c) => c.name !== "Others").map((category) => (
              <Link key={category.name} to={categoryLink(category.name)}>
                {category.name}
              </Link>
            ))}
          </nav>
          {isAuthenticated && (
            <Link to="/address" className="deliver">
              <i className="fas fa-location-dot" aria-hidden="true" />
              {city ? `Deliver to ${city}` : "Add delivery address"}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;

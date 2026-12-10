import { Link } from "react-router-dom";
import Stars from "./ui/Stars.jsx";
import Price from "./ui/Price.jsx";
import { getDiscountPercent } from "../utils/format.js";
import { useAddToCart } from "../hooks/useAddToCart.js";

const ProductCard = ({ product }) => {
  const { addToCart, pendingId } = useAddToCart();

  if (!product) return null;

  const stock = product.stock?.quantity ?? 0;
  const inStock = stock > 0;
  const discount = getDiscountPercent(product.originalPrice, product.productprice);
  const rating = product.reviewStats?.averageRating || 0;
  const reviewCount = product.reviewStats?.totalReviews || 0;
  const image = product.images?.[0]?.url;
  const isPending = pendingId === product._id;

  return (
    <article className="pcard">
      <Link to={`/products/${product._id}`} className="pcard-media" aria-label={product.productname}>
        {image ? (
          <img src={image} alt={product.productname} loading="lazy" />
        ) : (
          <div className="pcard-noimg">
            <i className="fas fa-image" aria-hidden="true" />
          </div>
        )}
        <div className="pcard-badges">
          {discount > 0 && <span className="badge badge-danger">{discount}% off</span>}
          {product.ecoScore > 0 && (
            <span className={`eco-badge ${product.ecoScore > 60 ? "" : "is-low"}`}>
              <i className="fas fa-leaf" aria-hidden="true" /> Eco {product.ecoScore}
            </span>
          )}
        </div>
        {!inStock && <span className="pcard-soldout">Out of stock</span>}
      </Link>

      <div className="pcard-body">
        <p className="pcard-cat">{product.category}</p>
        <h3 className="pcard-title">
          <Link to={`/products/${product._id}`}>{product.productname}</Link>
        </h3>
        <Stars rating={rating} count={reviewCount} />
        <div className="pcard-foot">
          <Price price={product.productprice} originalPrice={product.originalPrice} />
          <button
            type="button"
            className="btn btn-primary btn-sm btn-block"
            onClick={() => addToCart(product)}
            disabled={!inStock || isPending}
          >
            {isPending ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <i className="fas fa-cart-plus" aria-hidden="true" />
            )}
            {!inStock ? "Unavailable" : isPending ? "Adding" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;

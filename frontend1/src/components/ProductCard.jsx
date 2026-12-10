import { Link } from "react-router-dom";
import Stars from "./ui/Stars.jsx";
import Price from "./ui/Price.jsx";
import { getDiscountPercent } from "../utils/format.js";
import { useAddToCart } from "../hooks/useAddToCart.js";
import { useWishlist } from "../context/WishlistContext.jsx";

const ProductCard = ({ product }) => {
  const { addToCart, pendingId } = useAddToCart();
  const wishlist = useWishlist();

  if (!product) return null;

  const stock = product.stock?.quantity ?? 0;
  const inStock = stock > 0;
  const discount = getDiscountPercent(product.originalPrice, product.productprice);
  const rating = product.reviewStats?.averageRating || 0;
  const reviewCount = product.reviewStats?.totalReviews || 0;
  const image = product.images?.[0]?.url;
  const isPending = pendingId === product._id;
  const saved = wishlist.has(product._id);

  return (
    <article className="pcard">
      <div className="pcard-media">
        <Link to={`/products/${product._id}`} className="pcard-link" aria-label={product.productname}>
          {image ? (
            <img src={image} alt={product.productname} loading="lazy" />
          ) : (
            <div className="pcard-noimg">
              <i className="fas fa-image" aria-hidden="true" />
            </div>
          )}
        </Link>

        <div className="pcard-badges">
          {discount > 0 && <span className="pbadge pbadge-sale">-{discount}%</span>}
          {product.ecoScore > 60 && (
            <span className="pbadge pbadge-eco">
              <i className="fas fa-leaf" aria-hidden="true" /> {product.ecoScore}
            </span>
          )}
        </div>

        <button
          type="button"
          className={`pcard-heart ${saved ? "is-saved" : ""}`}
          onClick={() => wishlist.toggle(product)}
          aria-pressed={saved}
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <i className={`${saved ? "fas" : "far"} fa-heart`} aria-hidden="true" />
        </button>

        {!inStock && <span className="pcard-soldout">Out of stock</span>}
      </div>

      <div className="pcard-body">
        <p className="pcard-cat">{product.category}</p>
        <h3 className="pcard-title">
          <Link to={`/products/${product._id}`}>{product.productname}</Link>
        </h3>
        {reviewCount > 0 && <Stars rating={rating} count={reviewCount} />}
        <div className="pcard-foot">
          <Price price={product.productprice} originalPrice={product.originalPrice} />
          <button
            type="button"
            className={`btn btn-dark btn-sm pcard-add ${isPending ? "is-loading" : ""}`}
            onClick={() => addToCart(product)}
            disabled={!inStock || isPending}
            aria-label={`Add ${product.productname} to cart`}
          >
            <i className="fas fa-plus" aria-hidden="true" />
            {inStock ? "Add" : "Sold out"}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;

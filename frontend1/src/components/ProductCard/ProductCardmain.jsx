import React from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { renderStars } from "../../utils/starRating.jsx";
import { formatINR, getDiscountPercent } from "../../utils/format.js";
import "../ProductCard/ProductCard.css";

const ProductCard = ({ product, onToggleWishlist, isWishlisted }) => {
  const { addItemToCart, loading } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (!product) return null;

  const discount = getDiscountPercent(product.originalPrice, product.productprice);

  const inStock = (product.stock?.quantity ?? 1) > 0;
  const rating = product.reviewStats?.averageRating || 0;
  const reviewCount = product.reviewStats?.totalReviews || 0;
  const imageUrl =
    product.images?.[0]?.url || "https://placehold.co/300x300?text=No+Image";

  const handleProductClick = (e) => {
    if (e.target.closest("button") || e.target.closest("a")) {
      return;
    }
    navigate(`/products/${product._id}`);
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.error("Please sign in to add items to cart!");
      sessionStorage.setItem("redirectAfterLogin", "/cart");
      navigate("/login");
      return;
    }

    try {
      await addItemToCart(product._id, 1, {
        productname: product.productname,
        productprice: product.productprice,
        currentPrice: product.productprice,
        images: product.images,
        stock: product.stock,
      });

      toast.success(`Added "${product.productname}" to cart!`);
    } catch (error) {
      toast.error(error.message || "Failed to add item to cart");
    }
  };

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleWishlist) {
      onToggleWishlist(product._id);
    }
  };

  return (
    <div
      className="product-card-main"
      onClick={handleProductClick}
    >
      <div className="product-card-main-image-container">
        <img
          src={imageUrl}
          alt={product.productname || "Product"}
          className="product-card-main-image"
          loading="lazy"
        />

        {discount > 0 && (
          <div className="product-card-main-badge product-card-main-badge-sale">
            {discount}% off
          </div>
        )}

        {product.ecoScore > 0 && (
          <div
            className={`product-card-main-eco ${product.ecoScore > 60 ? "" : "is-low"}`}
            title="Eco score"
          >
            <i className="fas fa-leaf" aria-hidden="true"></i> Eco {product.ecoScore}
          </div>
        )}

        <button
          className="product-card-main-wishlist-button"
          onClick={handleWishlistClick}
          type="button"
          aria-label="Add to wishlist"
        >
          <i
            className={`${isWishlisted ? "fas" : "far"} fa-heart ${
              isWishlisted ? "product-card-main-wishlisted" : ""
            }`}
          ></i>
        </button>
      </div>

      <div className="product-card-main-info">
        <h3 className="product-card-main-name">
          {product.productname || "Unnamed Product"}
        </h3>

        <div className="product-card-main-rating">
          <div className="product-card-main-rating-stars">{renderStars(rating)}</div>
          <span className="product-card-main-rating-count">({reviewCount})</span>
        </div>

        <div className="product-card-main-pricing">
          <span className="product-card-main-price">
            {formatINR(product.productprice)}
          </span>

          {product.originalPrice && (
            <span className="product-card-main-original-price">
              {formatINR(product.originalPrice)}
            </span>
          )}
        </div>

        <button
          className="product-card-main-add-to-cart-button"
          onClick={handleAddToCart}
          disabled={loading || !inStock}
          type="button"
        >
          {!inStock ? "Out of stock" : loading ? "Adding..." : "Add to Cart"}
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
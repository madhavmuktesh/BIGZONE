import ProductCard from "./ProductCard.jsx";

export const ProductCardSkeleton = () => (
  <div className="pcard" aria-hidden="true">
    <div className="pcard-media skeleton" />
    <div className="pcard-body">
      <div className="skeleton skeleton-line short" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line short" />
      <div className="skeleton" style={{ height: 36 }} />
    </div>
  </div>
);

const ProductGrid = ({ products = [], loading = false, skeletonCount = 8 }) => (
  <div className="pgrid">
    {loading
      ? Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />)
      : products.map((product) => <ProductCard key={product._id} product={product} />)}
  </div>
);

export default ProductGrid;

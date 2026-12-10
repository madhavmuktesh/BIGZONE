import { formatINR, getDiscountPercent } from "../../utils/format.js";

const Price = ({ price, originalPrice, size }) => {
  const off = getDiscountPercent(originalPrice, price);
  return (
    <span className="price">
      <span className="price-now" style={size ? { fontSize: size } : undefined}>{formatINR(price)}</span>
      {off > 0 && (
        <>
          <span className="price-old">{formatINR(originalPrice)}</span>
          <span className="price-off">{off}% off</span>
        </>
      )}
    </span>
  );
};

export default Price;

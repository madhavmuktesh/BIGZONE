const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatINR = (value) => inrFormatter.format(Number(value) || 0);

export const getDiscountPercent = (originalPrice, price) => {
  if (!originalPrice || !price || price >= originalPrice) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
};

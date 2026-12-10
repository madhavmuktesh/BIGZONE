export const CATEGORIES = [
  { name: "Smartphones", icon: "fa-mobile-screen" },
  { name: "Electronics", icon: "fa-headphones" },
  { name: "Clothing", icon: "fa-shirt" },
  { name: "Home & Kitchen", icon: "fa-blender" },
  { name: "Beauty", icon: "fa-spa" },
  { name: "Health", icon: "fa-heart-pulse" },
  { name: "Sports", icon: "fa-dumbbell" },
  { name: "Books", icon: "fa-book-open" },
  { name: "Toys", icon: "fa-puzzle-piece" },
  { name: "Jewelry", icon: "fa-gem" },
  { name: "Automotive", icon: "fa-car" },
  { name: "Others", icon: "fa-box" },
];

export const FREE_SHIPPING_THRESHOLD = 500;
export const FLAT_SHIPPING_FEE = 50;
export const TAX_RATE = 0.18;

export const categoryIcon = (name) =>
  CATEGORIES.find((c) => c.name.toLowerCase() === String(name).toLowerCase())?.icon || "fa-box";

export const categoryLink = (name) => `/search?category=${encodeURIComponent(name)}`;

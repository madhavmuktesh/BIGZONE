import { CATEGORIES } from "../../constants.js";

export const MAX_IMAGES = 10;
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_BULK_PRODUCTS = 50;
export const MAX_TAG_LENGTH = 20;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif)$/i;

let sequence = 0;
export const uid = () => {
  sequence += 1;
  return `${Date.now().toString(36)}-${sequence}`;
};

export const emptyProduct = () => ({
  key: uid(),
  productname: "",
  productdescription: "",
  category: "",
  subcategory: "",
  tags: [],
  productprice: "",
  originalPrice: "",
  stock: "1",
  brand: "",
  model: "",
  color: "",
  weight: "",
  length: "",
  width: "",
  height: "",
  warranty: "",
  existingImages: [],
  removedIds: [],
  newImages: [],
});

const text = (value) => (value === undefined || value === null ? "" : String(value));

export const productFromApi = (product) => {
  const specs = product.specifications || {};
  const dims = specs.dimensions || {};
  return {
    ...emptyProduct(),
    productname: text(product.productname),
    productdescription: text(product.productdescription),
    category: text(product.category),
    subcategory: text(product.subcategory),
    tags: product.tags || [],
    productprice: text(product.productprice),
    originalPrice: text(product.originalPrice),
    stock: text(product.stock?.quantity ?? 0),
    brand: text(specs.brand),
    model: text(specs.model),
    color: text(specs.color),
    weight: text(specs.weight),
    length: text(dims.length),
    width: text(dims.width),
    height: text(dims.height),
    warranty: text(specs.warranty),
    existingImages: product.images || [],
  };
};

const isBlank = (value) => String(value).trim() === "";
const toNumber = (value) => (isBlank(value) ? NaN : Number(value));

export const keptImageCount = (product) =>
  product.existingImages.length - product.removedIds.length + product.newImages.length;

const validateOptionalNumber = (errors, product, field, label) => {
  if (isBlank(product[field])) return;
  const n = toNumber(product[field]);
  if (!Number.isFinite(n) || n < 0) errors[field] = `${label} must be a number, 0 or more`;
};

const validateMaxLength = (errors, product, field, label, max) => {
  if (product[field].trim().length > max) errors[field] = `${label} cannot exceed ${max} characters`;
};

export const validateProduct = (product) => {
  const errors = {};
  const name = product.productname.trim();
  const description = product.productdescription.trim();

  if (!name) errors.productname = "Product name is required";
  else if (name.length < 3 || name.length > 100) {
    errors.productname = "Product name must be between 3 and 100 characters";
  }

  if (!description) errors.productdescription = "Description is required";
  else if (description.length < 10 || description.length > 5000) {
    errors.productdescription = "Description must be between 10 and 5000 characters";
  }

  if (!product.category) errors.category = "Choose a category";
  else if (!CATEGORIES.some((c) => c.name === product.category)) errors.category = "Choose a valid category";

  validateMaxLength(errors, product, "subcategory", "Subcategory", 50);

  const price = toNumber(product.productprice);
  if (isBlank(product.productprice)) errors.productprice = "Price is required";
  else if (!Number.isFinite(price) || price < 0.01 || price > 999999) {
    errors.productprice = "Price must be between 0.01 and 999,999";
  }

  if (!isBlank(product.originalPrice)) {
    const original = toNumber(product.originalPrice);
    if (!Number.isFinite(original) || original < 0) errors.originalPrice = "Enter a valid original price";
    else if (Number.isFinite(price) && original < price) {
      errors.originalPrice = "Original price must be greater than or equal to the price";
    }
  }

  const stock = toNumber(product.stock);
  if (isBlank(product.stock)) errors.stock = "Stock quantity is required";
  else if (!Number.isInteger(stock) || stock < 0) errors.stock = "Stock must be a whole number, 0 or more";

  const kept = keptImageCount(product);
  if (kept < 1) errors.images = "Add at least one image";
  else if (kept > MAX_IMAGES) errors.images = `A product can have at most ${MAX_IMAGES} images`;

  validateMaxLength(errors, product, "brand", "Brand", 50);
  validateMaxLength(errors, product, "model", "Model", 50);
  validateMaxLength(errors, product, "color", "Color", 30);
  validateMaxLength(errors, product, "warranty", "Warranty", 100);
  validateOptionalNumber(errors, product, "weight", "Weight");
  validateOptionalNumber(errors, product, "length", "Length");
  validateOptionalNumber(errors, product, "width", "Width");
  validateOptionalNumber(errors, product, "height", "Height");

  return errors;
};

export const errorKeyForPatch = (field) => (field === "newImages" || field === "removedIds" ? "images" : field);

const buildSpecifications = (product) => {
  const specs = {};
  ["brand", "model", "color", "warranty"].forEach((field) => {
    const value = product[field].trim();
    if (value) specs[field] = value;
  });
  if (!isBlank(product.weight)) specs.weight = Number(product.weight);

  const dimensions = {};
  ["length", "width", "height"].forEach((field) => {
    if (!isBlank(product[field])) dimensions[field] = Number(product[field]);
  });
  if (Object.keys(dimensions).length) specs.dimensions = dimensions;

  return specs;
};

export const buildProductPayload = (product) => {
  const payload = {
    productname: product.productname.trim(),
    productdescription: product.productdescription.trim(),
    productprice: Number(product.productprice),
    category: product.category,
    tags: product.tags,
    stock: { quantity: Number(product.stock) },
    specifications: buildSpecifications(product),
  };
  if (!isBlank(product.originalPrice)) payload.originalPrice = Number(product.originalPrice);
  if (product.subcategory.trim()) payload.subcategory = product.subcategory.trim();
  return payload;
};

export const buildProductFormData = (product, { edit }) => {
  const payload = buildProductPayload(product);
  const formData = new FormData();
  formData.append("productname", payload.productname);
  formData.append("productdescription", payload.productdescription);
  formData.append("productprice", String(payload.productprice));
  formData.append("category", payload.category);
  formData.append("tags", JSON.stringify(payload.tags));
  formData.append("stock", JSON.stringify(payload.stock));
  formData.append("specifications", JSON.stringify(payload.specifications));

  if (edit) {
    formData.append("originalPrice", payload.originalPrice === undefined ? "" : String(payload.originalPrice));
    formData.append("subcategory", payload.subcategory || "");
    formData.append("deleteImageIds", JSON.stringify(product.removedIds));
  } else {
    if (payload.originalPrice !== undefined) formData.append("originalPrice", String(payload.originalPrice));
    if (payload.subcategory) formData.append("subcategory", payload.subcategory);
  }

  product.newImages.forEach(({ file }) => formData.append("images", file));
  return formData;
};

export const buildBulkFormData = (products) => {
  const formData = new FormData();
  formData.append("products", JSON.stringify(products.map(buildProductPayload)));
  products.forEach((product, index) => {
    product.newImages.forEach(({ file }) => formData.append(`images_${index}`, file));
  });
  return formData;
};

export const chunkForBulk = (products) => {
  const batches = [];
  let current = [];
  let files = 0;
  products.forEach((product, index) => {
    const count = product.newImages.length;
    if (current.length && (files + count > MAX_IMAGES || current.length >= MAX_BULK_PRODUCTS)) {
      batches.push(current);
      current = [];
      files = 0;
    }
    current.push(index);
    files += count;
  });
  if (current.length) batches.push(current);
  return batches;
};

import cloudinary from "../config/cloudinary.js";
import { Product, PRODUCT_CATEGORIES } from "../models/product.model.js";
import {
  asyncHandler,
  HttpError,
  validateObjectId,
  escapeRegex,
  getPagination,
  buildPagination,
} from "../utils/helpers.js";

const SELLER_FIELDS = "fullname";
const MAX_IMAGES = 10;

const LIST_PROJECTION = {
  productname: 1,
  slug: 1,
  sku: 1,
  productprice: 1,
  originalPrice: 1,
  images: { $slice: 1 },
  category: 1,
  subcategory: 1,
  tags: 1,
  stock: 1,
  createdBy: 1,
  ecoScore: 1,
  co2SavedKg: 1,
  reviewStats: 1,
  "specifications.brand": 1,
  createdAt: 1,
  updatedAt: 1,
};

const LIST_DEFAULT_LIMIT = 200;
const LIST_MAX_LIMIT = 500;
const ECO_ZONE_MIN_SCORE = 60;

const toFiniteNumber = (val) => {
  if (val === null || val === undefined || (typeof val === "string" && val.trim() === "")) {
    return NaN;
  }
  return Number(val);
};

const parseJsonField = (val, label) => {
  if (typeof val !== "string") return val;
  try {
    return JSON.parse(val);
  } catch {
    throw new HttpError(400, `Invalid ${label} JSON`);
  }
};

const isNonEmptyString = (s) => typeof s === "string" && s.trim().length > 0;

const sanitizeTags = (tags) => {
  if (tags === undefined || tags === null) return [];
  if (!Array.isArray(tags)) throw new HttpError(400, "Invalid tags");

  const cleaned = tags
    .filter((t) => typeof t === "string")
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0 && t.length <= 20);

  if (cleaned.length !== tags.length) throw new HttpError(400, "Invalid tags");
  return cleaned;
};

const parseStock = (stock) => {
  if (stock === undefined || stock === null) return { quantity: 1 };

  const quantity = toFiniteNumber(stock?.quantity);
  if (typeof stock !== "object" || !Number.isInteger(quantity) || quantity < 0) {
    throw new HttpError(400, "Invalid stock");
  }
  return { quantity };
};

const parseOptionalPrice = (val, label) => {
  if (val === undefined || val === null || val === "") return undefined;
  const n = toFiniteNumber(val);
  if (!Number.isFinite(n) || n < 0) throw new HttpError(400, `Invalid ${label}`);
  return n;
};

const uploadImage = async (file) => {
  try {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: "products",
      quality: "auto",
      fetch_format: "auto",
    });
    return { url: result.secure_url, public_id: result.public_id };
  } catch (error) {
    throw new HttpError(502, `Upload failed for ${file.originalname || file.path}: ${error.message}`);
  }
};

const deleteImages = (publicIds = []) =>
  Promise.allSettled(publicIds.map((publicId) => cloudinary.uploader.destroy(publicId)));

const uploadImages = async (files) => {
  const settled = await Promise.allSettled(files.map(uploadImage));
  const uploaded = settled.filter((r) => r.status === "fulfilled").map((r) => r.value);
  const failure = settled.find((r) => r.status === "rejected");

  if (failure) {
    await deleteImages(uploaded.map((img) => img.public_id));
    throw failure.reason;
  }
  return uploaded;
};

const isOwnerOrAdmin = (req, ownerId) =>
  req.role === "admin" || req.id.toString() === ownerId?.toString();

const sameId = (a, b) => a?.toString() === b?.toString();

const findProductOrFail = async (id) => {
  validateObjectId(id, "product ID");
  const product = await Product.findById(id);
  if (!product) throw new HttpError(404, "Product not found");
  return product;
};

const populateReviewers = (product) => product.populate("productreviews.user", SELLER_FIELDS);

export const createProduct = asyncHandler(async (req, res) => {
  if (!req.files?.length) throw new HttpError(400, "At least one image is required");

  const tags = sanitizeTags(parseJsonField(req.body.tags, "tags"));
  const stock = parseStock(parseJsonField(req.body.stock, "stock"));
  const specifications = parseJsonField(req.body.specifications, "specifications") ?? {};
  const originalPrice = parseOptionalPrice(req.body.originalPrice, "original price");

  const images = await uploadImages(req.files);

  try {
    const product = await Product.create({
      productname: req.body.productname,
      productdescription: req.body.productdescription,
      productprice: req.body.productprice,
      originalPrice,
      category: req.body.category,
      subcategory: req.body.subcategory,
      tags,
      stock,
      specifications,
      images,
      createdBy: req.id,
    });

    await product.populate("createdBy", SELLER_FIELDS);
    return res.status(201).json({ success: true, message: "Product created successfully", product });
  } catch (error) {
    await deleteImages(images.map((img) => img.public_id));
    throw error;
  }
});

export const createMultipleProducts = asyncHandler(async (req, res) => {
  let productsData;
  try {
    productsData = JSON.parse(req.body.products);
  } catch {
    throw new HttpError(400, "Invalid products JSON");
  }

  if (!Array.isArray(productsData) || productsData.length === 0) {
    throw new HttpError(400, "Products must be a non-empty array");
  }
  if (productsData.length > 50) {
    throw new HttpError(400, "Maximum 50 products allowed per request");
  }

  const created = [];
  const errors = [];

  for (const [index, data] of productsData.entries()) {
    let images = [];
    try {
      if (![data.productname, data.productdescription, data.category].every(isNonEmptyString)) {
        throw new HttpError(400, "Missing required fields");
      }

      const price = toFiniteNumber(data.productprice);
      if (!Number.isFinite(price) || price < 0) throw new HttpError(400, "Invalid product price");

      const originalPrice = parseOptionalPrice(data.originalPrice, "original price");
      if (originalPrice !== undefined && originalPrice < price) {
        throw new HttpError(400, "Original price must be greater than or equal to current price");
      }

      const files = (req.files || []).filter((file) => file.fieldname === `images_${index}`);
      if (!files.length) throw new HttpError(400, "At least one image is required");

      const tags = sanitizeTags(data.tags);
      if (req.role === "user" && !tags.includes("usersold")) tags.push("usersold");

      const stock = parseStock(data.stock);
      images = await uploadImages(files);

      const product = await Product.create({
        productname: data.productname,
        productdescription: data.productdescription,
        productprice: price,
        originalPrice,
        category: data.category.trim(),
        subcategory: data.subcategory ? String(data.subcategory).trim() : undefined,
        tags,
        stock,
        specifications: data.specifications || {},
        images,
        createdBy: req.id,
      });
      created.push(product);
    } catch (error) {
      if (images.length) await deleteImages(images.map((img) => img.public_id));
      errors.push({ index, error: error.message });
    }
  }

  return res.status(created.length ? 201 : 400).json({
    success: created.length > 0,
    products: created,
    errors: errors.length ? errors : undefined,
  });
});

export const getAllProducts = asyncHandler(async (req, res) => {
  const { page, limit, ids } = req.query;
  const { pageNumber, pageSize, skip } = getPagination(page, limit, { defaultLimit: 100, maxLimit: 200 });

  const idList = typeof ids === "string"
    ? ids.split(",").filter((id) => /^[a-f\d]{24}$/i.test(id)).slice(0, 50)
    : null;
  const filter = idList ? { _id: { $in: idList } } : {};

  const [products, totalCount] = await Promise.all([
    Product.find(filter, LIST_PROJECTION)
      .populate("createdBy", SELLER_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    idList ? Product.countDocuments(filter) : Product.estimatedDocumentCount(),
  ]);

  return res.status(200).json({
    success: true,
    products,
    pagination: buildPagination(pageNumber, pageSize, totalCount),
  });
});

export const getSingleProduct = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "product ID");

  const product = await Product.findById(req.params.id)
    .populate("createdBy", SELLER_FIELDS)
    .populate("productreviews.user", SELLER_FIELDS);
  if (!product) throw new HttpError(404, "Product not found");

  return res.status(200).json({ success: true, product });
});

export const getMyProducts = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const { pageNumber, pageSize, skip } = getPagination(page, limit, {
    defaultLimit: LIST_DEFAULT_LIMIT,
    maxLimit: LIST_MAX_LIMIT,
  });

  const [products, totalCount] = await Promise.all([
    Product.find({ createdBy: req.id }, LIST_PROJECTION)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .populate("createdBy", SELLER_FIELDS)
      .lean(),
    Product.countDocuments({ createdBy: req.id }),
  ]);

  return res.status(200).json({
    success: true,
    products,
    pagination: buildPagination(pageNumber, pageSize, totalCount),
  });
});

export const getUserProducts = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  validateObjectId(userId, "user ID");

  if (!isOwnerOrAdmin(req, userId)) {
    throw new HttpError(403, "Not authorized to view these products");
  }

  const { page, limit } = req.query;
  const { pageNumber, pageSize, skip } = getPagination(page, limit, {
    defaultLimit: LIST_DEFAULT_LIMIT,
    maxLimit: LIST_MAX_LIMIT,
  });

  const [products, totalCount] = await Promise.all([
    Product.find({ createdBy: userId }, LIST_PROJECTION)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .populate("createdBy", SELLER_FIELDS)
      .lean(),
    Product.countDocuments({ createdBy: userId }),
  ]);
  return res.status(200).json({
    success: true,
    products,
    pagination: buildPagination(pageNumber, pageSize, totalCount),
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await findProductOrFail(req.params.id);
  if (!isOwnerOrAdmin(req, product.createdBy)) throw new HttpError(403, "Not authorized");

  const body = req.body;
  const deleteImageIds = parseJsonField(body.deleteImageIds, "deleteImageIds");
  if (deleteImageIds !== undefined && !Array.isArray(deleteImageIds)) {
    throw new HttpError(400, "deleteImageIds must be an array");
  }

  if (body.productname !== undefined) {
    if (!isNonEmptyString(body.productname)) throw new HttpError(400, "Invalid product name");
    product.productname = body.productname.trim();
  }

  if (body.productprice !== undefined) {
    const price = toFiniteNumber(body.productprice);
    if (!Number.isFinite(price) || price < 0) throw new HttpError(400, "Invalid product price");
    product.productprice = price;
  }

  if (body.originalPrice !== undefined) {
    const original = parseOptionalPrice(body.originalPrice, "original price");
    if (original !== undefined && original < product.productprice) {
      throw new HttpError(400, "Original price must be >= current price");
    }
    product.originalPrice = original;
  }

  if (body.productdescription !== undefined) {
    if (!isNonEmptyString(body.productdescription)) throw new HttpError(400, "Invalid description");
    product.productdescription = body.productdescription.trim();
  }

  if (body.category !== undefined) {
    if (!isNonEmptyString(body.category)) throw new HttpError(400, "Invalid category");
    product.category = body.category.trim();
  }

  if (body.subcategory !== undefined) {
    product.subcategory = body.subcategory ? String(body.subcategory).trim() : undefined;
  }

  if (body.tags !== undefined) product.tags = sanitizeTags(parseJsonField(body.tags, "tags"));
  if (body.stock !== undefined) product.stock = parseStock(parseJsonField(body.stock, "stock"));
  if (body.specifications !== undefined) {
    product.specifications = parseJsonField(body.specifications, "specifications") ?? {};
  }

  const removedIds = (deleteImageIds || []).filter((id) =>
    product.images.some((img) => img.public_id === id)
  );
  const remainingCount = product.images.length - removedIds.length;
  const newFiles = req.files || [];

  if (remainingCount + newFiles.length > MAX_IMAGES) {
    throw new HttpError(400, `Maximum ${MAX_IMAGES} images allowed`);
  }
  if (remainingCount + newFiles.length === 0) {
    throw new HttpError(400, "A product must keep at least one image");
  }

  const newImages = newFiles.length ? await uploadImages(newFiles) : [];

  try {
    product.images = [
      ...product.images.filter((img) => !removedIds.includes(img.public_id)),
      ...newImages,
    ];
    await product.save();
  } catch (error) {
    await deleteImages(newImages.map((img) => img.public_id));
    throw error;
  }

  if (removedIds.length) await deleteImages(removedIds);
  await product.populate("createdBy", SELLER_FIELDS);

  return res.status(200).json({ success: true, message: "Product updated successfully", product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await findProductOrFail(req.params.id);
  if (!isOwnerOrAdmin(req, product.createdBy)) throw new HttpError(403, "Not authorized");

  await product.deleteOne();
  await deleteImages(product.images.map((img) => img.public_id));

  return res.status(200).json({ success: true, message: "Product deleted successfully" });
});

export const addProductReview = asyncHandler(async (req, res) => {
  const { review, rating } = req.body;
  const product = await findProductOrFail(req.params.id);

  if (product.productreviews.some((r) => sameId(r.user, req.id))) {
    throw new HttpError(400, "You have already reviewed this product");
  }

  product.productreviews.push({ review, rating: Number(rating), user: req.id });
  product.calculateReviewStats();
  await product.save();
  await populateReviewers(product);

  return res.status(200).json({ success: true, message: "Review added", product });
});

export const updateProductReview = asyncHandler(async (req, res) => {
  const { reviewId } = req.params;
  validateObjectId(reviewId, "review ID");

  const product = await findProductOrFail(req.params.id);
  const review = product.productreviews.id(reviewId);
  if (!review || !sameId(review.user, req.id)) {
    throw new HttpError(403, "Review not found or not authorized");
  }

  review.rating = Number(req.body.rating);
  review.review = req.body.review;

  product.calculateReviewStats();
  await product.save();
  await populateReviewers(product);

  return res.status(200).json({ success: true, message: "Review updated", product });
});

export const deleteProductReview = asyncHandler(async (req, res) => {
  const { reviewId } = req.params;
  validateObjectId(reviewId, "review ID");

  const product = await findProductOrFail(req.params.id);
  const review = product.productreviews.id(reviewId);
  if (!review) throw new HttpError(404, "Review not found");
  if (req.role !== "admin" && !sameId(review.user, req.id)) {
    throw new HttpError(403, "Not authorized");
  }

  review.deleteOne();
  product.calculateReviewStats();
  await product.save();
  await populateReviewers(product);

  return res.status(200).json({ success: true, message: "Review deleted", product });
});

export const markReviewHelpful = asyncHandler(async (req, res) => {
  const { id, reviewId } = req.params;
  validateObjectId(id, "product ID");
  validateObjectId(reviewId, "review ID");

  const updated = await Product.findOneAndUpdate(
    {
      _id: id,
      productreviews: { $elemMatch: { _id: reviewId, helpfulUsers: { $ne: req.id } } },
    },
    {
      $addToSet: { "productreviews.$.helpfulUsers": req.id },
      $inc: { "productreviews.$.helpfulCount": 1 },
    },
    { new: true }
  );

  if (!updated) {
    if (!(await Product.exists({ _id: id, "productreviews._id": reviewId }))) {
      throw new HttpError(404, "Review not found");
    }
    return res.status(200).json({ success: true, message: "Already marked helpful" });
  }

  const review = updated.productreviews.id(reviewId);
  return res.status(200).json({ success: true, helpfulCount: review.helpfulCount });
});

const SEARCH_SORTS = {
  newest: { createdAt: -1 },
  price_asc: { productprice: 1 },
  price_desc: { productprice: -1 },
  eco: { ecoScore: -1, createdAt: -1 },
  rating: { "reviewStats.averageRating": -1, "reviewStats.totalReviews": -1 },
};

export const searchProducts = asyncHandler(async (req, res) => {
  const { query = "", category = "", page, limit, sort, minPrice, maxPrice, inStock } = req.query;
  const { pageNumber, pageSize, skip } = getPagination(page, limit, { defaultLimit: 20 });

  const filter = {};
  const trimmedCategory = String(category).trim();
  const trimmedQuery = String(query).trim();

  if (trimmedCategory) {
    const canonical = PRODUCT_CATEGORIES.find((c) => c.toLowerCase() === trimmedCategory.toLowerCase());
    filter.category = canonical ?? "__unknown_category__";
  }

  const min = toFiniteNumber(minPrice);
  const max = toFiniteNumber(maxPrice);
  if (Number.isFinite(min) || Number.isFinite(max)) {
    filter.productprice = {};
    if (Number.isFinite(min)) filter.productprice.$gte = min;
    if (Number.isFinite(max)) filter.productprice.$lte = max;
  }

  if (inStock === "true") filter["stock.quantity"] = { $gt: 0 };

  if (trimmedQuery) {
    const pattern = new RegExp(escapeRegex(trimmedQuery), "i");
    filter.$or = [
      { productname: pattern },
      { category: pattern },
      { subcategory: pattern },
      { tags: pattern },
      { "specifications.brand": pattern },
      { "specifications.model": pattern },
      { "specifications.color": pattern },
    ];
  }

  const [products, totalCount] = await Promise.all([
    Product.find(filter, LIST_PROJECTION)
      .populate("createdBy", SELLER_FIELDS)
      .sort(SEARCH_SORTS[sort] || SEARCH_SORTS.newest)
      .skip(skip)
      .limit(pageSize)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    count: products.length,
    totalCount,
    currentPage: pageNumber,
    totalPages: Math.ceil(totalCount / pageSize),
    products,
  });
});

export const getEcoZoneProducts = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const { pageNumber, pageSize, skip } = getPagination(page, limit, {
    defaultLimit: LIST_DEFAULT_LIMIT,
    maxLimit: LIST_MAX_LIMIT,
  });
  const filter = { ecoScore: { $gt: ECO_ZONE_MIN_SCORE } };

  const [products, totalCount] = await Promise.all([
    Product.find(filter, LIST_PROJECTION)
      .sort({ ecoScore: -1, _id: 1 })
      .skip(skip)
      .limit(pageSize)
      .populate("createdBy", SELLER_FIELDS)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    count: products.length,
    totalCount,
    products,
    pagination: buildPagination(pageNumber, pageSize, totalCount),
  });
});

export const getSingleecoProduct = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "product ID");

  const product = await Product.findById(req.params.id)
    .populate("createdBy", SELLER_FIELDS)
    .populate("productreviews.user", SELLER_FIELDS);

  if (!product || product.ecoScore <= ECO_ZONE_MIN_SCORE) {
    throw new HttpError(404, "Eco-friendly product not found");
  }

  return res.status(200).json({ success: true, product });
});

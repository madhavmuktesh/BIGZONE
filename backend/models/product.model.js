import mongoose from "mongoose";
import slugify from "slugify";
import { nanoid } from "nanoid";
import { getEcoScoresForProduct } from "../services/geminiService.js";

export const PRODUCT_CATEGORIES = [
  "Smartphones",
  "Electronics",
  "Clothing",
  "Books",
  "Home & Kitchen",
  "Beauty",
  "Sports",
  "Toys",
  "Automotive",
  "Health",
  "Jewelry",
  "Others",
];

const imageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, "Image URL is required"],
      validate: {
        validator: (v) => /^https?:\/\/.+/i.test(v),
        message: "Please provide a valid image URL",
      },
    },
    public_id: { type: String, required: [true, "Image public_id is required"] },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    review: {
      type: String,
      required: [true, "Review text is required"],
      trim: true,
      minlength: [10, "Review must be at least 10 characters long"],
      maxlength: [1000, "Review cannot exceed 1000 characters"],
    },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating cannot exceed 5"],
    },
    images: [imageSchema],
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
    },
    helpfulCount: { type: Number, default: 0, min: 0 },
    helpfulUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    productname: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [3, "Product name must be at least 3 characters long"],
      maxlength: [100, "Product name cannot exceed 100 characters"],
    },
    slug: { type: String, unique: true },
    sku: {
      type: String,
      unique: true,
      required: true,
      default: () => nanoid(10).toUpperCase(),
    },
    productprice: {
      type: Number,
      required: [true, "Product price is required"],
      min: [0, "Product price cannot be negative"],
    },
    originalPrice: {
      type: Number,
      validate: {
        validator: function (v) {
          return !v || v >= this.productprice;
        },
        message: "Original price should be greater than or equal to current price",
      },
    },
    productdescription: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      minlength: [10, "Product description must be at least 10 characters long"],
      maxlength: [5000, "Product description cannot exceed 5000 characters"],
    },
    images: {
      type: [imageSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0 && v.length <= 10,
        message: "Product must have between 1 and 10 images",
      },
    },
    specifications: {
      brand: { type: String, trim: true, maxlength: 50 },
      model: { type: String, trim: true, maxlength: 50 },
      color: { type: String, trim: true, maxlength: 30 },
      weight: { type: Number, min: 0 },
      dimensions: {
        length: { type: Number, min: 0 },
        width: { type: Number, min: 0 },
        height: { type: Number, min: 0 },
      },
      warranty: { type: String, maxlength: 100 },
    },
    productreviews: [reviewSchema],
    reviewStats: {
      averageRating: { type: Number, default: 0, min: 0, max: 5 },
      totalReviews: { type: Number, default: 0, min: 0 },
      ratingDistribution: {
        5: { type: Number, default: 0 },
        4: { type: Number, default: 0 },
        3: { type: Number, default: 0 },
        2: { type: Number, default: 0 },
        1: { type: Number, default: 0 },
      },
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: { values: PRODUCT_CATEGORIES, message: "Please select a valid category" },
      default: "Others",
    },
    subcategory: { type: String, trim: true, maxlength: 50 },
    tags: [{ type: String, trim: true, lowercase: true, maxlength: 20 }],
    stock: { quantity: { type: Number, default: 1, min: 0 } },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator reference is required"],
    },
    ecoScore: { type: Number, default: 0, min: 0, max: 100, index: true },
    co2SavedKg: { type: Number, default: 0, min: 0 },
    ecoAnalysisJustification: { type: String, trim: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const buildSlug = (name) =>
  `${slugify(name, { lower: true, strict: true, trim: true })}-${nanoid(6).toLowerCase()}`;

productSchema.pre("save", async function () {
  if (this.isModified("productname")) {
    this.slug = buildSlug(this.productname);
  }

  const scoringInputsChanged = ["productname", "productdescription", "category", "tags"].some(
    (path) => this.isModified(path)
  );
  if (!scoringInputsChanged) return;

  const scores = await getEcoScoresForProduct(this);
  if (scores) {
    this.ecoScore = scores.ecoScore;
    this.co2SavedKg = scores.co2SavedKg;
    this.ecoAnalysisJustification = scores.justification;
  }
});

productSchema.index({
  productname: "text",
  productdescription: "text",
  category: "text",
  subcategory: "text",
  "specifications.brand": "text",
  tags: "text",
});
productSchema.index({ createdAt: -1 });
productSchema.index({ createdBy: 1, createdAt: -1 });
productSchema.index({ category: 1, createdAt: -1 });
productSchema.index({ productprice: 1 });
productSchema.index({ "reviewStats.averageRating": -1, "reviewStats.totalReviews": -1 });

productSchema.virtual("isInStock").get(function () {
  return this.stock.quantity > 0;
});

productSchema.virtual("discountPercentage").get(function () {
  if (!this.originalPrice || this.originalPrice <= this.productprice) return 0;
  return Math.round(((this.originalPrice - this.productprice) / this.originalPrice) * 100);
});

productSchema.methods.calculateReviewStats = function () {
  const reviews = this.productreviews;
  const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    ratingDistribution[r.rating] += 1;
  });

  const totalReviews = reviews.length;
  const ratingSum = reviews.reduce((sum, r) => sum + r.rating, 0);

  this.reviewStats = {
    averageRating: totalReviews ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0,
    totalReviews,
    ratingDistribution,
  };
};

export const Product = mongoose.model("Product", productSchema);

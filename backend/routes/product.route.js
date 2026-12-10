import express from "express";
import {
  createProduct,
  createMultipleProducts,
  getAllProducts,
  getSingleProduct,
  getUserProducts,
  addProductReview,
  updateProductReview,
  deleteProductReview,
  markReviewHelpful,
  updateProduct,
  deleteProduct,
  getEcoZoneProducts,
  getSingleecoProduct,
  searchProducts,
  getMyProducts,
} from "../controllers/product.controller.js";

import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import upload, { bulkUpload, cleanupFiles, handleMulterError } from "../middlewares/multer.js";
import {
  validateReviewInput,
  validateProductInput,
  validateIdParam,
} from "../middlewares/validation.js";
import { uploadLimiter } from "../middlewares/rateLimiter.js";

const router = express.Router();

router.get("/search", searchProducts);
router.get("/ecozone", getEcoZoneProducts);
router.get("/ecozone/:id", validateIdParam(), getSingleecoProduct);
router.get("/", getAllProducts);

router.get("/my-products", isAuthenticated, getMyProducts);
router.get("/user/:userId", isAuthenticated, validateIdParam("userId"), getUserProducts);

router.post(
  "/create",
  isAuthenticated,
  uploadLimiter,
  upload.array("images", 10),
  handleMulterError,
  cleanupFiles,
  validateProductInput,
  createProduct
);

router.post(
  "/bulk-create",
  isAuthenticated,
  uploadLimiter,
  bulkUpload.any(),
  handleMulterError,
  cleanupFiles,
  createMultipleProducts
);

router.post("/:id/reviews", isAuthenticated, validateIdParam(), validateReviewInput, addProductReview);
router.put(
  "/:id/reviews/:reviewId",
  isAuthenticated,
  validateIdParam("id", "reviewId"),
  validateReviewInput,
  updateProductReview
);
router.delete(
  "/:id/reviews/:reviewId",
  isAuthenticated,
  validateIdParam("id", "reviewId"),
  deleteProductReview
);
router.post(
  "/:id/reviews/:reviewId/helpful",
  isAuthenticated,
  validateIdParam("id", "reviewId"),
  markReviewHelpful
);

router
  .route("/:id")
  .get(validateIdParam(), getSingleProduct)
  .put(
    isAuthenticated,
    uploadLimiter,
    validateIdParam(),
    upload.array("images", 10),
    handleMulterError,
    cleanupFiles,
    updateProduct
  )
  .delete(isAuthenticated, validateIdParam(), deleteProduct);

export default router;

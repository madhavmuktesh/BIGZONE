import { body, param, validationResult } from "express-validator";

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  return res.status(400).json({
    success: false,
    message: errors.array()[0].msg,
    errors: errors.array().map((err) => ({ field: err.path, message: err.msg })),
  });
};

const quantityRule = body("quantity")
  .notEmpty()
  .withMessage("Quantity is required")
  .isInt({ min: 1, max: 100 })
  .withMessage("Quantity must be an integer between 1 and 100");

export const validateProductInput = [
  body("productname")
    .trim()
    .notEmpty()
    .withMessage("Product name is required")
    .isLength({ min: 3, max: 100 })
    .withMessage("Product name must be between 3 and 100 characters"),
  body("productdescription")
    .trim()
    .notEmpty()
    .withMessage("Product description is required")
    .isLength({ min: 10, max: 5000 })
    .withMessage("Product description must be between 10 and 5000 characters"),
  body("productprice")
    .notEmpty()
    .withMessage("Product price is required")
    .isFloat({ min: 0.01, max: 999999 })
    .withMessage("Product price must be between 0.01 and 999,999"),
  body("category").trim().notEmpty().withMessage("Category is required"),
  body("stock")
    .optional()
    .isJSON()
    .withMessage("Stock must be a valid JSON object string")
    .custom((value) => {
      const { quantity } = JSON.parse(value);
      if (!Number.isInteger(quantity) || quantity < 0) {
        throw new Error("Stock quantity must be a non-negative integer.");
      }
      return true;
    }),
  handleValidationErrors,
];

export const validateReviewInput = [
  body("rating")
    .notEmpty()
    .withMessage("Rating is required")
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be an integer between 1 and 5"),
  body("review")
    .trim()
    .notEmpty()
    .withMessage("Review text is required")
    .isLength({ min: 10, max: 1000 })
    .withMessage("Review must be between 10 and 1000 characters"),
  handleValidationErrors,
];

export const validateCartInput = [
  body("productId")
    .notEmpty()
    .withMessage("Product ID is required")
    .isMongoId()
    .withMessage("Invalid product ID format"),
  quantityRule,
  handleValidationErrors,
];

export const validateUpdateQuantity = [quantityRule, handleValidationErrors];

export const validateIdParam = (...paramNames) => [
  ...(paramNames.length ? paramNames : ["id"]).map((name) =>
    param(name).isMongoId().withMessage(`Invalid ${name} format`)
  ),
  handleValidationErrors,
];

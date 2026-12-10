import express from "express";
import {
  addToCart,
  getCart,
  removeFromCart,
  clearCart,
  updateItemQuantity,
} from "../controllers/cart.controller.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import {
  validateCartInput,
  validateUpdateQuantity,
  validateIdParam,
} from "../middlewares/validation.js";

const router = express.Router();

router.use(isAuthenticated);

router.get("/", getCart);
router.delete("/", clearCart);
router.post("/items", validateCartInput, addToCart);
router.put("/items/:productId", validateIdParam("productId"), validateUpdateQuantity, updateItemQuantity);
router.delete("/items/:productId", validateIdParam("productId"), removeFromCart);

export default router;

import express from "express";
import {
  createOrderFromCart,
  createOrderFromBuyNow,
  getUserOrders,
  getSingleOrder,
  cancelOrder,
  searchOrdersByProductName,
  downloadInvoice,
  getSellerOrders,
  getSellerOrderSummary,
  updateOrderStatus,
} from "../controllers/orders.controller.js";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";

const router = express.Router();

router.use(isAuthenticated);

router.get("/seller-orders", getSellerOrders);
router.get("/seller-summary", getSellerOrderSummary);
router.get("/my-orders", getUserOrders);
router.get("/search", searchOrdersByProductName);

router.post("/create", createOrderFromCart);
router.post("/buy-now", createOrderFromBuyNow);

router.get("/:id/invoice", downloadInvoice);
router.post("/:id/cancel", cancelOrder);
router.patch("/:id/status", updateOrderStatus);
router.get("/:id", getSingleOrder);

export default router;

import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import { Order, ORDER_STATUSES } from "../models/orders.model.js";
import { Product } from "../models/product.model.js";
import { Cart } from "../models/cart.model.js";
import { User } from "../models/user.model.js";
import {
  asyncHandler,
  HttpError,
  validateObjectId,
  escapeRegex,
  getPagination,
  buildPagination,
} from "../utils/helpers.js";

const STATUS_FLOW = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const TAX_RATE = 0.18;
const FREE_SHIPPING_THRESHOLD = 500;
const FLAT_SHIPPING_FEE = 50;

const REQUIRED_ADDRESS_FIELDS = ["fullName", "mobile", "house", "area", "city", "state", "pincode"];

const PRODUCT_FIELDS = "productname productprice images createdBy";

const round2 = (n) => Math.round(n * 100) / 100;
const sameId = (a, b) => a?.toString() === b?.toString();

const populateOrder = (order) =>
  order.populate([
    { path: "userId", select: "fullname email phoneNumber" },
    { path: "products.product", select: PRODUCT_FIELDS },
    { path: "statusHistory.updatedBy", select: "fullname email" },
    { path: "cancelledBy", select: "fullname email" },
  ]);

const isBuyerOfOrder = (order, userId) => sameId(order.userId?._id ?? order.userId, userId);

const isSellerOfAnyProductInOrder = (order, userId) =>
  order.products.some((item) => sameId(item.product?.createdBy, userId));

const canAccessOrder = (order, userId) =>
  isBuyerOfOrder(order, userId) || isSellerOfAnyProductInOrder(order, userId);

const getSellerScopedOrderView = (orderDoc, sellerId) => {
  const order = orderDoc.toObject();
  const sellerItems = order.products.filter((item) => sameId(item.product?.createdBy, sellerId));
  if (sellerItems.length === 0) return null;

  const sellerSubtotal = sellerItems.reduce(
    (sum, item) => sum + item.priceAtPurchase * item.quantity,
    0
  );
  const orderSubtotal = order.costBreakdown?.subtotal || 0;
  const ratio = orderSubtotal > 0 ? sellerSubtotal / orderSubtotal : 0;

  const tax = round2((order.costBreakdown?.tax || 0) * ratio);
  const shipping = round2((order.costBreakdown?.shipping || 0) * ratio);
  const discount = round2((order.costBreakdown?.discount || 0) * ratio);

  return {
    ...order,
    products: sellerItems,
    items: sellerItems,
    sellerSubtotal,
    totalAmount: round2(sellerSubtotal + tax + shipping - discount),
    costBreakdown: { subtotal: sellerSubtotal, tax, shipping, discount },
  };
};

const assertShippingAddress = (address) => {
  if (!address || REQUIRED_ADDRESS_FIELDS.some((field) => !address[field])) {
    throw new HttpError(400, "Complete shipping address is required");
  }
};

const insufficientStock = (product) =>
  new HttpError(
    400,
    `Insufficient stock for ${product.productname}. Only ${product.stock?.quantity ?? 0} available.`
  );

const updateUserEcoStats = async (userId, orderItems) => {
  const ecoItems = orderItems.filter((item) => item.ecoScore > 0);
  if (ecoItems.length === 0) return;

  const avgScore = Math.round(
    ecoItems.reduce((sum, item) => sum + item.ecoScore, 0) / ecoItems.length
  );
  const totalCo2 = ecoItems.reduce((sum, item) => sum + item.co2SavedKg * item.quantity, 0);

  try {
    await User.findByIdAndUpdate(userId, {
      $inc: {
        "ecoStats.totalEcoScore": avgScore,
        "ecoStats.totalCo2SavedKg": round2(totalCo2),
        "ecoStats.ecoOrderCount": 1,
      },
      $set: { "ecoStats.lastUpdated": new Date() },
    });
  } catch (error) {
    console.error("Failed to update user eco stats:", error.message);
  }
};

/**
 * Places an order inside a transaction. Prices always come from the database and
 * stock is decremented atomically so concurrent orders cannot oversell.
 */
const readIdempotencyKey = (req) => {
  const key = req.get("Idempotency-Key");
  return key && key.length <= 64 ? key : undefined;
};

const findOrderByKey = (userId, idempotencyKey) =>
  idempotencyKey ? populateOrder(Order.findOne({ userId, idempotencyKey })).exec() : null;

const placeOrder = async ({ userId, shippingAddress, paymentMethod, loadLines, note, clearCart, idempotencyKey }) => {
  if (paymentMethod !== "COD") throw new HttpError(400, "Only COD is supported");
  assertShippingAddress(shippingAddress);

  const existing = await findOrderByKey(userId, idempotencyKey);
  if (existing) return existing;

  const session = await mongoose.startSession();
  let createdOrder;

  try {
    await session.withTransaction(async () => {
      const lines = await loadLines(session);

      const orderItems = [];
      let subtotal = 0;

      for (const { product, quantity } of lines) {
        const reserved = await Product.findOneAndUpdate(
          { _id: product._id, "stock.quantity": { $gte: quantity } },
          { $inc: { "stock.quantity": -quantity } },
          { session }
        );
        if (!reserved) throw insufficientStock(product);

        subtotal += product.productprice * quantity;
        orderItems.push({
          product: product._id,
          quantity,
          priceAtPurchase: product.productprice,
          ecoScore: product.ecoScore || 0,
          co2SavedKg: product.co2SavedKg || 0,
        });
      }

      const tax = round2(subtotal * TAX_RATE);
      const shipping = subtotal > FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;

      const [order] = await Order.create(
        [
          {
            userId,
            idempotencyKey,
            products: orderItems,
            totalCost: round2(subtotal + tax + shipping),
            costBreakdown: { subtotal, tax, shipping, discount: 0 },
            shippingAddress: { ...shippingAddress, country: shippingAddress.country || "India" },
            paymentMethod,
            statusHistory: [
              {
                previousStatus: null,
                status: "pending",
                updatedBy: userId,
                note,
              },
            ],
          },
        ],
        { session }
      );
      createdOrder = order;

      if (clearCart) {
        await Cart.findOneAndUpdate({ user: userId }, { items: [], totalPrice: 0 }, { session });
      }
    });
  } catch (error) {
    if (error.code === 11000 && idempotencyKey) {
      const duplicate = await findOrderByKey(userId, idempotencyKey);
      if (duplicate) return duplicate;
    }
    throw error;
  } finally {
    await session.endSession();
  }

  createdOrder.invoiceNumber = invoiceNumberFor(createdOrder);
  await createdOrder.save();
  await updateUserEcoStats(userId, createdOrder.products);
  await populateOrder(createdOrder);

  return createdOrder;
};

const invoiceNumberFor = (order) => `INV-${order._id.toString().slice(-8).toUpperCase()}`;

export const createOrderFromCart = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod = "COD" } = req.body;

  const order = await placeOrder({
    userId: req.id,
    shippingAddress,
    paymentMethod,
    note: "Order placed successfully",
    clearCart: true,
    idempotencyKey: readIdempotencyKey(req),
    loadLines: async (session) => {
      const cart = await Cart.findOne({ user: req.id }).populate("items.product").session(session);
      if (!cart || cart.items.length === 0) throw new HttpError(400, "Cart is empty");

      return cart.items.map((item) => {
        if (!item.product) throw new HttpError(400, "One or more products in cart no longer exist");
        return { product: item.product, quantity: item.quantity };
      });
    },
  });

  return res.status(201).json({ success: true, message: "Order created successfully", order });
});

export const createOrderFromBuyNow = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod = "COD", buyNowItem } = req.body;

  const quantity = Number(buyNowItem?.quantity);
  if (!buyNowItem?.productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw new HttpError(400, "A valid product and quantity are required");
  }
  validateObjectId(buyNowItem.productId, "product ID");

  const order = await placeOrder({
    userId: req.id,
    shippingAddress,
    paymentMethod,
    note: "Order placed via Buy Now",
    clearCart: false,
    idempotencyKey: readIdempotencyKey(req),
    loadLines: async (session) => {
      const product = await Product.findById(buyNowItem.productId).session(session);
      if (!product) throw new HttpError(404, "Product not found");
      return [{ product, quantity }];
    },
  });

  return res.status(201).json({ success: true, message: "Order placed successfully", order });
});

const emptyPagination = { currentPage: 1, totalPages: 0, totalOrders: 0, hasNextPage: false, hasPrevPage: false };

const parseStatusFilter = (status) => {
  if (!status) return undefined;
  if (!ORDER_STATUSES.includes(status)) throw new HttpError(400, "Invalid status filter");
  return status;
};

export const getUserOrders = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const filter = { userId: req.id };

  const statusFilter = parseStatusFilter(status);
  if (statusFilter) filter.orderStatus = statusFilter;

  const { pageNumber, pageSize, skip } = getPagination(page, limit);

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .select("-statusHistory")
      .populate("products.product", PRODUCT_FIELDS)
      .sort({ orderPlacedAt: -1 })
      .skip(skip)
      .limit(pageSize),
    Order.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    orders,
    pagination: buildPagination(pageNumber, pageSize, totalOrders, "totalOrders"),
  });
});

export const getSingleOrder = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "order ID");

  const order = await populateOrder(Order.findById(req.params.id)).exec();
  if (!order) throw new HttpError(404, "Order not found");
  if (!canAccessOrder(order, req.id)) {
    throw new HttpError(403, "Not authorized to view this order");
  }

  return res.status(200).json({ success: true, order });
});

const restoreStock = (order, session) => {
  const writes = order.products
    .filter((item) => item.product)
    .map((item) => ({
      updateOne: {
        filter: { _id: item.product._id },
        update: { $inc: { "stock.quantity": item.quantity } },
      },
    }));

  return writes.length ? Product.bulkWrite(writes, { session }) : Promise.resolve();
};

const transitionOrder = async ({ order, filterStatus, set, historyEntry, restore }) => {
  const session = await mongoose.startSession();
  let updated = null;

  try {
    await session.withTransaction(async () => {
      updated = await Order.findOneAndUpdate(
        { _id: order._id, orderStatus: filterStatus },
        { $set: set, $push: { statusHistory: historyEntry } },
        { new: true, session }
      );
      if (!updated) throw new HttpError(409, "This order was just updated. Please refresh and try again.");
      if (restore) await restoreStock(order, session);
    });
  } finally {
    await session.endSession();
  }

  return updated;
};

export const cancelOrder = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "order ID");
  const reason = req.body.reason?.trim() || "Order cancelled";

  const order = await Order.findById(req.params.id).populate("products.product", PRODUCT_FIELDS);
  if (!order) throw new HttpError(404, "Order not found");
  if (!canAccessOrder(order, req.id)) {
    throw new HttpError(403, "Not authorized to cancel this order");
  }
  if (!order.canBeCancelled) {
    throw new HttpError(400, `Cannot cancel order with status: ${order.orderStatus}`);
  }

  const now = new Date();
  const updated = await transitionOrder({
    order,
    filterStatus: order.orderStatus,
    set: {
      orderStatus: "cancelled",
      cancellationReason: reason,
      cancelledBy: req.id,
      cancelledAt: now,
    },
    historyEntry: {
      previousStatus: order.orderStatus,
      status: "cancelled",
      updatedAt: now,
      updatedBy: req.id,
      note: reason,
    },
    restore: true,
  });

  await populateOrder(updated);
  return res.status(200).json({ success: true, message: "Order cancelled successfully", order: updated });
});

export const searchOrdersByProductName = asyncHandler(async (req, res) => {
  const { name, page, limit } = req.query;

  if (!name || name.trim().length < 2) {
    throw new HttpError(400, "Search term must be at least 2 characters long");
  }

  const matchingProductIds = await Product.find({
    productname: new RegExp(escapeRegex(name.trim()), "i"),
  }).distinct("_id");

  const { pageNumber, pageSize, skip } = getPagination(page, limit, { defaultLimit: 20 });

  if (matchingProductIds.length === 0) {
    return res.status(200).json({ success: true, orders: [], searchTerm: name, pagination: emptyPagination });
  }

  const filter = { userId: req.id, "products.product": { $in: matchingProductIds } };

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .select("-statusHistory")
      .populate("products.product", PRODUCT_FIELDS)
      .sort({ orderPlacedAt: -1 })
      .skip(skip)
      .limit(pageSize),
    Order.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    orders,
    searchTerm: name,
    pagination: buildPagination(pageNumber, pageSize, totalOrders, "totalOrders"),
  });
});

const drawInvoice = (doc, order) => {
  const address = order.shippingAddress;
  const money = (n) => `Rs. ${(n || 0).toFixed(2)}`;

  doc.fontSize(22).text("INVOICE", { align: "center" }).moveDown();

  doc.fontSize(11);
  doc.text(`Invoice No: ${order.invoiceNumber || invoiceNumberFor(order)}`);
  doc.text(`Order ID: ${order._id}`);
  doc.text(`Date: ${new Date(order.orderPlacedAt || order.createdAt).toLocaleString("en-IN")}`);
  doc.text(`Customer: ${address.fullName}`);
  doc.text(`Mobile: ${address.mobile}`).moveDown();

  doc.text("Shipping Address:");
  doc.text(`${address.house}, ${address.area}`);
  doc.text(`${address.city}, ${address.state} - ${address.pincode}`);
  doc.text(address.country || "India").moveDown();

  doc.text(`Payment Method: ${order.paymentMethod}`);
  doc.text(`Payment Status: ${order.paymentStatus}`);
  doc.text(`Order Status: ${order.orderStatus}`).moveDown();

  doc.fontSize(14).text("Items").fontSize(11).moveDown(0.5);
  order.products.forEach((item, index) => {
    const name = item.product?.productname || "Product";
    const lineTotal = item.quantity * item.priceAtPurchase;
    doc.text(
      `${index + 1}. ${name}  |  Qty: ${item.quantity}  |  Price: ${money(item.priceAtPurchase)}  |  Total: ${money(lineTotal)}`
    );
  });

  const costs = order.costBreakdown || {};
  doc.moveDown();
  doc.text(`Subtotal: ${money(costs.subtotal)}`);
  doc.text(`Tax: ${money(costs.tax)}`);
  doc.text(`Shipping: ${money(costs.shipping)}`);
  doc.text(`Discount: ${money(costs.discount)}`);
  doc.fontSize(14).text(`Grand Total: ${money(order.totalCost)}`);
};

export const downloadInvoice = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "order ID");

  const order = await Order.findById(req.params.id).populate("products.product", PRODUCT_FIELDS);
  if (!order) throw new HttpError(404, "Order not found");
  if (!canAccessOrder(order, req.id)) throw new HttpError(403, "Not authorized");

  const fileName = `${order.invoiceNumber || invoiceNumberFor(order)}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

  const doc = new PDFDocument({ margin: 50 });
  doc.pipe(res);
  drawInvoice(doc, order);
  doc.end();
});

export const getSellerOrders = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;

  const sellerProductIds = await Product.find({ createdBy: req.id }).distinct("_id");
  if (!sellerProductIds.length) {
    return res.status(200).json({ success: true, orders: [], pagination: emptyPagination });
  }

  const filter = { "products.product": { $in: sellerProductIds } };
  const statusFilter = parseStatusFilter(status);
  if (statusFilter) filter.orderStatus = statusFilter;

  const { pageNumber, pageSize, skip } = getPagination(page, limit, { defaultLimit: 20, maxLimit: 100 });

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .select("-statusHistory")
      .populate("userId", "fullname email phoneNumber")
      .populate("products.product", PRODUCT_FIELDS)
      .sort({ orderPlacedAt: -1 })
      .skip(skip)
      .limit(pageSize),
    Order.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    orders: orders.map((order) => getSellerScopedOrderView(order, req.id)).filter(Boolean),
    pagination: buildPagination(pageNumber, pageSize, totalOrders, "totalOrders"),
  });
});

export const getSellerOrderSummary = asyncHandler(async (req, res) => {
  const sellerProductIds = await Product.find({ createdBy: req.id }).distinct("_id");
  if (!sellerProductIds.length) {
    return res.status(200).json({ success: true, summary: { total: 0, pending: 0, revenue: 0 } });
  }

  const [row] = await Order.aggregate([
    { $match: { "products.product": { $in: sellerProductIds } } },
    { $project: { orderStatus: 1, costBreakdown: 1, "products.product": 1, "products.priceAtPurchase": 1, "products.quantity": 1 } },
    { $unwind: "$products" },
    { $match: { "products.product": { $in: sellerProductIds } } },
    {
      $group: {
        _id: "$_id",
        orderStatus: { $first: "$orderStatus" },
        costBreakdown: { $first: "$costBreakdown" },
        sellerSubtotal: { $sum: { $multiply: ["$products.priceAtPurchase", "$products.quantity"] } },
      },
    },
    {
      $addFields: {
        share: {
          $cond: [
            { $gt: ["$costBreakdown.subtotal", 0] },
            { $divide: ["$sellerSubtotal", "$costBreakdown.subtotal"] },
            0,
          ],
        },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ["$orderStatus", "pending"] }, 1, 0] } },
        revenue: {
          $sum: {
            $cond: [
              { $eq: ["$orderStatus", "cancelled"] },
              0,
              {
                $add: [
                  "$sellerSubtotal",
                  {
                    $multiply: [
                      {
                        $subtract: [
                          { $add: ["$costBreakdown.tax", "$costBreakdown.shipping"] },
                          "$costBreakdown.discount",
                        ],
                      },
                      "$share",
                    ],
                  },
                ],
              },
            ],
          },
        },
      },
    },
  ]);

  return res.status(200).json({
    success: true,
    summary: { total: row?.total ?? 0, pending: row?.pending ?? 0, revenue: round2(row?.revenue ?? 0) },
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  validateObjectId(req.params.id, "order ID");
  const { status, trackingNumber, note, cancellationReason } = req.body;

  if (!ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, `Invalid status. Valid statuses: ${ORDER_STATUSES.join(", ")}`);
  }

  const order = await Order.findById(req.params.id)
    .populate("userId", "fullname email phoneNumber")
    .populate("products.product", PRODUCT_FIELDS);

  if (!order) throw new HttpError(404, "Order not found");
  if (!isSellerOfAnyProductInOrder(order, req.id)) {
    throw new HttpError(403, "Only the seller of products in this order can update the status");
  }

  const previousStatus = order.orderStatus;
  if (previousStatus === status) throw new HttpError(400, `Order is already ${status}`);
  if (!STATUS_FLOW[previousStatus].includes(status)) {
    throw new HttpError(400, `Invalid status transition from ${previousStatus} to ${status}`);
  }

  const tracking = typeof trackingNumber === "string" ? trackingNumber.trim() : "";
  const reason =
    (typeof cancellationReason === "string" && cancellationReason.trim()) ||
    (typeof note === "string" && note.trim()) ||
    "";

  if (status === "shipped" && !tracking) {
    throw new HttpError(400, "Tracking number is required when marking order as shipped");
  }
  if (status === "cancelled" && !reason) {
    throw new HttpError(400, "Cancellation reason is required when cancelling an order");
  }

  const now = new Date();
  const set = { orderStatus: status };
  if (tracking) set.trackingNumber = tracking;
  if (status === "confirmed") set.confirmedAt = order.confirmedAt || now;
  if (status === "shipped") set.shippedAt = order.shippedAt || now;
  if (status === "delivered") {
    set.deliveredAt = order.deliveredAt || now;
    set.actualDelivery = order.actualDelivery || now;
    set.paymentStatus = "completed";
  }
  if (status === "cancelled") {
    set.cancelledAt = now;
    set.cancelledBy = req.id;
    set.cancellationReason = reason;
  }

  const updated = await transitionOrder({
    order,
    filterStatus: previousStatus,
    set,
    historyEntry: {
      previousStatus,
      status,
      updatedAt: now,
      updatedBy: req.id,
      note: (typeof note === "string" && note.trim()) || (status === "cancelled" ? reason : `Order status updated to ${status}`),
    },
    restore: status === "cancelled",
  });

  await populateOrder(updated);
  return res
    .status(200)
    .json({ success: true, message: "Order status updated successfully", order: updated });
});

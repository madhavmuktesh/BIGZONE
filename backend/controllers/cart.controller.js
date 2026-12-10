import { Cart } from "../models/cart.model.js";
import { Product } from "../models/product.model.js";
import { asyncHandler, HttpError, validateObjectId } from "../utils/helpers.js";

const getOrCreateCart = async (userId) =>
  (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });

const parseQuantity = (value) => {
  const qty = Number(value);
  if (!Number.isInteger(qty) || qty <= 0) throw new HttpError(400, "A valid quantity is required.");
  return qty;
};

const loadProductAndCart = async (productId, userId) => {
  validateObjectId(productId, "product ID");

  const [product, cart] = await Promise.all([Product.findById(productId), getOrCreateCart(userId)]);
  if (!product) throw new HttpError(404, "Product not found.");
  return { product, cart };
};

const assertStock = (available, requested) => {
  if (available < requested) {
    throw new HttpError(400, `Not enough stock. Only ${available} available.`);
  }
};

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;
  const qty = parseQuantity(quantity);

  const { product, cart } = await loadProductAndCart(productId, req.id);

  const existingItem = cart.items.find((item) => item.product.equals(productId));
  assertStock(product.stock.quantity, (existingItem?.quantity || 0) + qty);

  if (existingItem) {
    existingItem.quantity += qty;
    existingItem.priceAtAddition = product.productprice;
  } else {
    cart.items.push({ product: productId, quantity: qty, priceAtAddition: product.productprice });
  }

  await cart.save();
  return res.status(200).json({ success: true, message: "Product added to cart.", cart });
});

export const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.id }).lean();

  if (!cart?.items.length) {
    return res.status(200).json({
      success: true,
      cart: { user: req.id, items: [], totalPrice: 0, validationIssues: 0 },
    });
  }

  const products = await Product.find({ _id: { $in: cart.items.map((item) => item.product) } })
    .select("productname images productprice stock ecoScore co2SavedKg")
    .lean();
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  let validationIssues = 0;
  let totalPrice = 0;

  const items = cart.items.map((item) => {
    const product = productMap.get(item.product.toString());
    let validationStatus = "OK";
    let itemTotal = 0;

    if (!product) {
      validationStatus = "PRODUCT_REMOVED";
      validationIssues++;
    } else {
      const currentStock = product.stock?.quantity ?? 0;

      if (currentStock === 0) {
        validationStatus = "OUT_OF_STOCK";
        validationIssues++;
      } else if (currentStock < item.quantity) {
        validationStatus = "INSUFFICIENT_STOCK";
        validationIssues++;
      } else if (product.productprice !== item.priceAtAddition) {
        validationStatus = "PRICE_CHANGED";
      }

      if (validationStatus !== "OUT_OF_STOCK") {
        itemTotal = product.productprice * item.quantity;
        totalPrice += itemTotal;
      }
    }

    return {
      ...item,
      productDetails: product
        ? {
            productname: product.productname,
            images: product.images,
            currentPrice: product.productprice,
            currentStock: product.stock?.quantity ?? 0,
            ecoScore: product.ecoScore,
            co2SavedKg: product.co2SavedKg,
          }
        : null,
      validationStatus,
      itemTotal,
    };
  });

  return res.status(200).json({
    success: true,
    cart: { ...cart, items, totalPrice, validationIssues },
  });
});

export const updateItemQuantity = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const qty = parseQuantity(req.body.quantity);

  const { product, cart } = await loadProductAndCart(productId, req.id);

  const item = cart.items.find((entry) => entry.product.equals(productId));
  if (!item) throw new HttpError(404, "Item not found in cart.");

  assertStock(product.stock.quantity, qty);

  item.quantity = qty;
  item.priceAtAddition = product.productprice;
  await cart.save();

  return res.status(200).json({ success: true, message: "Cart quantity updated.", cart });
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  validateObjectId(productId, "product ID");

  const cart = await getOrCreateCart(req.id);
  const initialCount = cart.items.length;
  cart.items = cart.items.filter((item) => !item.product.equals(productId));

  if (cart.items.length === initialCount) throw new HttpError(404, "Item not found in cart.");

  await cart.save();
  return res.status(200).json({ success: true, message: "Item removed from cart.", cart });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.id);
  cart.items = [];
  await cart.save();

  return res.status(200).json({ success: true, message: "Cart cleared.", cart });
});

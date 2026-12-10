import "./config/env.js";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import { apiLimiter } from "./middlewares/rateLimiter.js";

import userRoutes from "./routes/user.route.js";
import productRoutes from "./routes/product.route.js";
import orderRoutes from "./routes/orders.route.js";
import cartRoutes from "./routes/cart.route.js";
import addressRoutes from "./routes/address.route.js";

const REQUIRED_ENV = ["MONGODB_URI", "JWT_SECRET"];
const missingEnv = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missingEnv.length) {
  console.error(`Missing required environment variables: ${missingEnv.join(", ")}`);
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;
const API_PREFIX = "/api/v1";
const isProduction = process.env.NODE_ENV === "production";

const allowedOrigins = new Set([
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "https://bigzone-nu.vercel.app",
  "https://bigzone-git-main-mukteshmadhava-8668s-projects.vercel.app",
  ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(",").map((url) => url.trim()) : []),
]);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    const error = new Error(`Origin not allowed by CORS: ${origin}`);
    error.status = 403;
    return callback(error);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
};

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

app.get(`${API_PREFIX}/health`, (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    message: dbReady ? "Server is healthy" : "Database not connected",
  });
});

app.get("/", (_req, res) => {
  res.status(200).json({ success: true, message: "BIGZONE Backend API is running" });
});

morgan.token("safe-url", (req) => req.originalUrl.replace(/(reset-password\/)[^/?#]+/i, "$1[redacted]"));
const accessLogFormat = isProduction
  ? ':remote-addr ":method :safe-url HTTP/:http-version" :status :res[content-length] - :response-time ms'
  : ":method :safe-url :status :response-time ms";
app.use(morgan(accessLogFormat, { skip: (req) => req.path === `${API_PREFIX}/health` }));
app.use(cors(corsOptions));
app.use("/api/", apiLimiter);
app.use(compression());

app.use(express.json({ limit: "1mb" }));
app.use((req, _res, next) => {
  req.body ??= {};
  next();
});
app.use(cookieParser());

app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}/products`, productRoutes);
app.use(`${API_PREFIX}/orders`, orderRoutes);
app.use(`${API_PREFIX}/cart`, cartRoutes);
app.use(`${API_PREFIX}/addresses`, addressRoutes);

app.all("/api/{*splat}", (req, res) => {
  res.status(404).json({ success: false, message: `API endpoint ${req.originalUrl} not found` });
});

app.use((err, _req, res, _next) => {
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid ID format" });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "value";
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Malformed JSON body" });
  }

  const status = err.status || 500;
  if (status >= 500) console.error("Unhandled error:", err);

  const message = status >= 500 && isProduction ? "Internal server error" : err.message;
  res.status(status).json({ success: false, message: message || "Something went wrong" });
});

const SHUTDOWN_TIMEOUT_MS = 10000;

const start = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}${API_PREFIX}`);
  });
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 120000;

  let shuttingDown = false;
  const shutdown = (code = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    server.close(async () => {
      await mongoose.connection.close().catch(() => {});
      process.exit(code);
    });
  };

  process.on("SIGTERM", () => shutdown(0));
  process.on("SIGINT", () => shutdown(0));
  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled rejection:", reason);
    shutdown(1);
  });
  process.on("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
    shutdown(1);
  });
};

start();

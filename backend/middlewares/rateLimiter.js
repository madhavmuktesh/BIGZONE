import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const buildLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
  });

const isProduction = process.env.NODE_ENV === "production";

export const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 300 : 3000,
  message: "Too many requests from this IP, please try again later.",
});

export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 20 : 200,
  message: "Too many authentication attempts, please try again later.",
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isProduction ? 40 : 400,
  keyGenerator: (req) => (req.id ? `user:${req.id}` : ipKeyGenerator(req.ip)),
  message: { success: false, message: "Too many uploads. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

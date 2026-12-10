import rateLimit from "express-rate-limit";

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

import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

const unauthorized = (res, message) => res.status(401).json({ success: false, message });

const extractToken = (req) => {
  if (req.cookies?.token) return req.cookies.token;

  const authHeader = req.headers.authorization;
  return authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
};

export const isAuthenticated = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return unauthorized(res, "User not authenticated. No token provided.");

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

    const user = await User.findById(decoded.id).select("-password");
    if (!user) return unauthorized(res, "Invalid token. User not found.");
    if (!user.isActive) return unauthorized(res, "Account has been deactivated.");
    if ((decoded.tv ?? 0) !== (user.tokenVersion ?? 0)) {
      return unauthorized(res, "Your session has ended. Please sign in again.");
    }

    req.user = user;
    req.id = user._id;
    req.role = user.role;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return unauthorized(res, "Token has expired. Please sign in again.");
    }
    if (error.name === "JsonWebTokenError") {
      return unauthorized(res, "Invalid token. Please sign in again.");
    }
    next(error);
  }
};

export const requireRole =
  (...requiredRoles) =>
  (req, res, next) => {
    if (!req.role || !requiredRoles.includes(req.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: requires role ${requiredRoles.join(" or ")}.`,
      });
    }
    next();
  };

export default isAuthenticated;

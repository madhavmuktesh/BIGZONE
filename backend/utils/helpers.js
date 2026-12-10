import mongoose from "mongoose";

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

export const validateObjectId = (id, label = "ID") => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new HttpError(400, `Invalid ${label}`);
};

export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getPagination = (page, limit, { defaultLimit = 10, maxLimit = 50 } = {}) => {
  const pageNumber = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(maxLimit, Math.max(1, parseInt(limit, 10) || defaultLimit));
  return { pageNumber, pageSize, skip: (pageNumber - 1) * pageSize };
};

export const buildPagination = (pageNumber, pageSize, totalCount, countKey = "totalCount") => {
  const totalPages = Math.ceil(totalCount / pageSize);
  return {
    currentPage: pageNumber,
    totalPages,
    [countKey]: totalCount,
    hasNextPage: pageNumber < totalPages,
    hasPrevPage: pageNumber > 1,
  };
};

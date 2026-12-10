import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const uploadsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 10;
const MAX_BULK_FILES = 100;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.mimetype.startsWith("image/") && ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(null, true);
  }
  cb(new Error(`Invalid file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
});

const removeFile = (file) => {
  if (file?.path) fs.promises.unlink(file.path).catch(() => {});
};

export const cleanupFiles = (req, res, next) => {
  res.once("close", () => {
    if (req.file) removeFile(req.file);
    if (!req.files) return;
    const files = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();
    files.forEach(removeFile);
  });
  next();
};

export const handleMulterError = (error, _req, res, next) => {
  if (error instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: "File too large. Max size is 10MB.",
      LIMIT_FILE_COUNT: `Too many files. Max ${MAX_FILES} files allowed.`,
      LIMIT_UNEXPECTED_FILE: "Unexpected field name for file upload.",
    };
    return res
      .status(400)
      .json({ success: false, message: messages[error.code] || `Upload error: ${error.message}` });
  }

  if (error.message?.startsWith("Invalid file type")) {
    return res.status(400).json({ success: false, message: error.message });
  }

  next(error);
};

export const bulkUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_BULK_FILES },
});

export default upload;

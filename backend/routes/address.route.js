import express from "express";
import { isAuthenticated } from "../middlewares/isAuthenticated.js";
import { validateIdParam } from "../middlewares/validation.js";
import {
  addAddress,
  getAddresses,
  getAddressById,
  updateAddress,
  deleteAddress,
} from "../controllers/address.controller.js";

const router = express.Router();

router.use(isAuthenticated);

router.route("/").get(getAddresses).post(addAddress);
router
  .route("/:id")
  .get(validateIdParam(), getAddressById)
  .patch(validateIdParam(), updateAddress)
  .delete(validateIdParam(), deleteAddress);

export default router;

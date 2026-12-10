import "../config/env.js";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { Product } from "../models/product.model.js";
import { Order } from "../models/orders.model.js";
import { Cart } from "../models/cart.model.js";
import Address from "../models/Address.js";

/**
 * Brings the database indexes in line with the models.
 *
 *   npm run indexes                 dry run: print what would be created and dropped
 *   npm run indexes -- --apply      create missing indexes and drop the redundant ones below
 *
 * Only the indexes listed in REDUNDANT are ever dropped; each is a strict prefix of a
 * compound index the models now declare, so no query loses index support.
 * Rollback: re-create a dropped index with db.<collection>.createIndex(<key>).
 */

const REDUNDANT = {
  orders: ["userId_1", "orderStatus_1", "orderPlacedAt_1", "invoiceNumber_1", "orderStatus_1_orderPlacedAt_-1"],
};

const MODELS = { users: User, products: Product, orders: Order, carts: Cart, addresses: Address };

const apply = process.argv.includes("--apply");

const main = async () => {
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, serverSelectionTimeoutMS: 10000 });
  console.log(apply ? "Applying index changes" : "Dry run (pass --apply to make changes)");

  for (const [collection, model] of Object.entries(MODELS)) {
    const live = await model.collection.indexes().catch(() => []);
    const liveNames = new Set(live.map((index) => index.name));
    const wanted = model.schema.indexes().map(([key, options]) => ({ key, options }));

    const diff = await model.diffIndexes();
    const toCreate = diff.toCreate || [];
    const toDrop = (REDUNDANT[collection] || []).filter((name) => liveNames.has(name));

    console.log(`\n${collection}: ${live.length} live, ${wanted.length} declared`);
    toCreate.forEach((index) => console.log(`  + create ${JSON.stringify(index)}`));
    toDrop.forEach((name) => console.log(`  - drop   ${name}`));
    if (!toCreate.length && !toDrop.length) console.log("  up to date");

    if (!apply) continue;
    if (toCreate.length) await model.createIndexes();
    for (const name of toDrop) await model.collection.dropIndex(name);
  }

  await mongoose.disconnect();
};

main().catch((error) => {
  console.error("Index sync failed:", error.message);
  process.exit(1);
});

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
 * An index that conflicts with an existing one (e.g. a different text index) is reported and skipped.
 * Only the indexes listed in REDUNDANT are ever dropped: strict prefixes of compound indexes
 * the models declare, plus legacy single-field indexes that no current query can use.
 * Rollback: re-create a dropped index with db.<collection>.createIndex(<key>).
 */

const REDUNDANT = {
  orders: [
    "userId_1",
    "orderStatus_1",
    "orderPlacedAt_1",
    "invoiceNumber_1",
    "orderStatus_1_orderPlacedAt_-1",
    "products.product_1",
  ],
  products: [
    "category_1",
    "createdBy_1",
    "subcategory_1",
    "category_1_subcategory_1",
    "specifications.model_1",
    "specifications.brand_1",
    "specifications.brand_1_category_1",
    "productprice_1_category_1",
    "tags_1",
    "productname_text_productdescription_text_tags_text",
    "slug_1",
    "sku_1",
  ],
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
    for (const [key, options] of model.schema.indexes()) {
      if (!toCreate.some((missing) => JSON.stringify(missing) === JSON.stringify(key))) continue;
      try {
        await model.collection.createIndex(key, options);
      } catch (error) {
        if (![85, 86].includes(error.code)) throw error;
        console.log(`  ! skipped ${JSON.stringify(key)}: conflicts with an existing index (${error.codeName})`);
      }
    }
    for (const name of toDrop) await model.collection.dropIndex(name);
  }

  await mongoose.disconnect();
};

main().catch((error) => {
  console.error("Index sync failed:", error.message);
  process.exit(1);
});

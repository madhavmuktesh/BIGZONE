import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 5099;
const API = `http://127.0.0.1:${PORT}/api/v1`;
const PASSWORD = "Passw0rd!";
const ADDRESS = { fullName: "Test Buyer", mobile: "9876543210", house: "1", area: "Main Road", city: "Pune", state: "MH", pincode: "411001" };

let replSet;
let server;
let db;
let counter = 0;

const call = async (method, route, { body, cookie, headers } = {}) => {
  const response = await fetch(API + route, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  const setCookie = response.headers.get("set-cookie");
  return { status: response.status, data, cookie: setCookie ? setCookie.split(";")[0] : null, headers: response.headers };
};

const register = async (role = "user") => {
  counter += 1;
  const email = `user${counter}.${Date.now()}@test.dev`;
  const phoneNumber = String(7000000000 + counter * 7919 + (Date.now() % 100000));
  const res = await call("POST", "/users/register", { body: { fullname: `Test User ${counter}`, email, phoneNumber, password: PASSWORD, role } });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return { email, id: res.data.user._id ?? res.data.user.id, cookie: res.cookie };
};

const loginAs = async (email) => (await call("POST", "/users/login", { body: { email, password: PASSWORD } })).cookie;

const insertProduct = async (sellerId, { stock = 5, price = 999 } = {}) => {
  counter += 1;
  const _id = new mongoose.Types.ObjectId();
  await db.collection("products").insertOne({
    _id,
    productname: `Test Product ${counter}`,
    slug: `test-product-${counter}-${Date.now()}`,
    sku: `SKU${counter}${Date.now()}`,
    productprice: price,
    productdescription: "A product created by the automated test suite.",
    images: [{ url: "https://example.com/a.jpg", public_id: "a" }],
    category: "Others",
    stock: { quantity: stock },
    createdBy: new mongoose.Types.ObjectId(sellerId),
    ecoScore: 70,
    co2SavedKg: 1,
    reviewStats: { averageRating: 0, totalReviews: 0, ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
    productreviews: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return String(_id);
};

const stockOf = async (productId) =>
  (await db.collection("products").findOne({ _id: new mongoose.Types.ObjectId(productId) })).stock.quantity;

const buyNow = (cookie, productId, quantity = 1, headers) =>
  call("POST", "/orders/buy-now", {
    cookie,
    headers,
    body: { shippingAddress: ADDRESS, paymentMethod: "COD", buyNowItem: { productId, quantity } },
  });

const waitForServer = async () => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const res = await fetch(`${API}/health`);
      if (res.status === 200) return;
    } catch {
      /* server not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Server did not become healthy");
};

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = replSet.getUri("bigzone_test");

  server = spawn(process.execPath, ["server.js"], {
    cwd: backendDir,
    env: {
      ...process.env,
      MONGODB_URI: uri,
      JWT_SECRET: "test-only-secret-not-used-anywhere-else",
      PORT: String(PORT),
      NODE_ENV: "test",
      GEMINI_API_KEY: "",
      CLOUDINARY_CLOUD_NAME: "test",
      CLOUDINARY_API_KEY: "test",
      CLOUDINARY_API_SECRET: "test",
    },
    stdio: "ignore",
  });

  await mongoose.connect(uri);
  db = mongoose.connection.db;
  await waitForServer();
});

after(async () => {
  server?.kill();
  await mongoose.disconnect();
  await replSet?.stop();
});

describe("request validation", () => {
  it("serves health with security headers", async () => {
    const res = await call("GET", "/health");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  });

  it("rejects non-string credentials with 400, not 500", async () => {
    const operator = await call("POST", "/users/login", { body: { email: { $ne: null }, password: "x" } });
    const array = await call("POST", "/users/login", { body: { email: "a@b.co", password: ["x"] } });
    assert.equal(operator.status, 400);
    assert.equal(array.status, 400);
  });

  it("returns 400 for bodiless requests instead of crashing", async () => {
    for (const route of ["/users/login", "/users/register", "/users/forgot-password"]) {
      const res = await call("POST", route);
      assert.equal(res.status, 400, route);
    }
  });

  it("answers wrong passwords and unknown emails identically", async () => {
    const user = await register();
    const wrong = await call("POST", "/users/login", { body: { email: user.email, password: "WrongPass1" } });
    const unknown = await call("POST", "/users/login", { body: { email: "nobody@test.dev", password: "WrongPass1" } });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.data.message, unknown.data.message);
  });

  it("ignores a requested admin role at registration", async () => {
    const res = await call("POST", "/users/register", {
      body: { fullname: "Sneaky User", email: `sneaky${Date.now()}@test.dev`, phoneNumber: "9000000001", password: PASSWORD, role: "admin" },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.user.role, "user");
  });

  it("rejects requests from origins that are not allowed", async () => {
    const res = await call("POST", "/users/login", { body: { email: "a@b.co", password: "x" }, headers: { Origin: "https://evil.example" } });
    assert.equal(res.status, 403);
  });
});

describe("sessions", () => {
  it("ends other sessions when the password changes but keeps the current one", async () => {
    const user = await register();
    const first = await loginAs(user.email);
    const second = await loginAs(user.email);

    const change = await call("POST", "/users/change-password", { cookie: first, body: { currentPassword: PASSWORD, newPassword: "NewPassw0rd!" } });
    assert.equal(change.status, 200);

    assert.equal((await call("GET", "/users/profile", { cookie: second })).status, 401);
    assert.equal((await call("GET", "/users/profile", { cookie: change.cookie })).status, 200);
  });
});

describe("authorization", () => {
  it("stops buyers and other sellers from editing or deleting a seller's product", async () => {
    const owner = await register("seller");
    const otherSeller = await register("seller");
    const buyer = await register();
    const productId = await insertProduct(owner.id);

    for (const actor of [buyer, otherSeller]) {
      const edit = await call("PUT", `/products/${productId}`, { cookie: await loginAs(actor.email), body: { productname: "Hijacked name" } });
      const remove = await call("DELETE", `/products/${productId}`, { cookie: await loginAs(actor.email) });
      assert.equal(edit.status, 403);
      assert.equal(remove.status, 403);
    }
  });

  it("keeps an order private to its buyer and the sellers of its products", async () => {
    const seller = await register("seller");
    const outsider = await register("seller");
    const buyer = await register();
    const stranger = await register();
    const productId = await insertProduct(seller.id);

    const order = (await buyNow(await loginAs(buyer.email), productId)).data.order;
    const outsiderCookie = await loginAs(outsider.email);
    const strangerCookie = await loginAs(stranger.email);

    assert.equal((await call("GET", `/orders/${order._id}`, { cookie: await loginAs(seller.email) })).status, 200);
    for (const cookie of [outsiderCookie, strangerCookie]) {
      assert.equal((await call("GET", `/orders/${order._id}`, { cookie })).status, 403);
      assert.equal((await call("GET", `/orders/${order._id}/invoice`, { cookie })).status, 403);
      assert.equal((await call("POST", `/orders/${order._id}/cancel`, { cookie, body: {} })).status, 403);
      assert.equal((await call("PATCH", `/orders/${order._id}/status`, { cookie, body: { status: "confirmed" } })).status, 403);
    }
    assert.equal((await call("PATCH", `/orders/${order._id}/status`, { cookie: await loginAs(buyer.email), body: { status: "confirmed" } })).status, 403);
  });
});

describe("orders under concurrency", () => {
  it("never oversells the last unit", async () => {
    const seller = await register("seller");
    const productId = await insertProduct(seller.id, { stock: 1 });
    const buyers = await Promise.all(Array.from({ length: 6 }, () => register()));

    const results = await Promise.all(buyers.map((buyer) => buyNow(buyer.cookie, productId)));

    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.equal(await stockOf(productId), 0);
  });

  it("restores stock exactly once when a cancel is sent many times at once", async () => {
    const seller = await register("seller");
    const productId = await insertProduct(seller.id, { stock: 5 });
    const buyer = await register();

    const order = (await buyNow(buyer.cookie, productId, 2)).data.order;
    assert.equal(await stockOf(productId), 3);

    const results = await Promise.all(
      Array.from({ length: 8 }, () => call("POST", `/orders/${order._id}/cancel`, { cookie: buyer.cookie, body: { reason: "race" } }))
    );

    assert.equal(results.filter((r) => r.status === 200).length, 1);
    assert.equal(await stockOf(productId), 5);
  });

  it("creates one order when the same Idempotency-Key is replayed", async () => {
    const seller = await register("seller");
    const productId = await insertProduct(seller.id, { stock: 10 });
    const buyer = await register();
    const headers = { "Idempotency-Key": `key-${Date.now()}` };

    const results = await Promise.all([buyNow(buyer.cookie, productId, 1, headers), buyNow(buyer.cookie, productId, 1, headers), buyNow(buyer.cookie, productId, 1, headers)]);
    const ids = new Set(results.filter((r) => r.status < 300).map((r) => r.data.order._id));

    assert.equal(ids.size, 1);
    assert.equal(await stockOf(productId), 9);

    const another = await buyNow(buyer.cookie, productId, 1, { "Idempotency-Key": `other-${Date.now()}` });
    assert.equal(another.status, 201);
    assert.equal(await stockOf(productId), 8);
  });

  it("rejects invalid quantities", async () => {
    const seller = await register("seller");
    const productId = await insertProduct(seller.id);
    const buyer = await register();
    for (const quantity of [-1, 0, 0.5, "abc", 1e9, null, { $gt: 0 }]) {
      const res = await buyNow(buyer.cookie, productId, quantity);
      assert.equal(res.status, 400, JSON.stringify(quantity));
    }
  });
});

describe("seller views", () => {
  it("pages through my-products and matches the summary to the order list", async () => {
    const seller = await register("seller");
    const buyer = await register();
    const ids = [];
    for (let i = 0; i < 5; i += 1) ids.push(await insertProduct(seller.id, { stock: 20, price: 100 + i }));
    for (const id of ids.slice(0, 3)) await buyNow(buyer.cookie, id, 2);

    const cookie = await loginAs(seller.email);
    let page = 1;
    let collected = 0;
    let hasNext = true;
    while (hasNext) {
      const res = await call("GET", `/products/my-products?page=${page}&limit=2`, { cookie });
      collected += res.data.products.length;
      hasNext = res.data.pagination.hasNextPage;
      page += 1;
    }
    assert.equal(collected, 5);

    const orders = (await call("GET", "/orders/seller-orders?limit=100", { cookie })).data.orders;
    const summary = (await call("GET", "/orders/seller-summary", { cookie })).data.summary;
    assert.equal(summary.total, orders.length);
    assert.equal(summary.pending, orders.filter((o) => o.orderStatus === "pending").length);
    const expected = orders.filter((o) => o.orderStatus !== "cancelled").reduce((sum, o) => sum + o.totalAmount, 0);
    assert.ok(Math.abs(summary.revenue - expected) < 0.01, `${summary.revenue} vs ${expected}`);
  });
});

describe("public catalogue", () => {
  it("keeps list responses lean and bounded", async () => {
    const seller = await register("seller");
    await insertProduct(seller.id);
    const res = await call("GET", "/products?limit=999999");
    assert.equal(res.status, 200);
    assert.ok(res.data.products.length <= 200);
    for (const product of res.data.products) {
      assert.equal(product.productdescription, undefined);
      assert.ok(product.images.length <= 1);
    }
  });

  it("returns only the requested products for an id list and ignores malformed ids", async () => {
    const seller = await register("seller");
    const a = await insertProduct(seller.id);
    const b = await insertProduct(seller.id);
    const res = await call("GET", `/products?ids=${a},${b},not-an-id,000000000000000000000abc`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.data.products.map((p) => p._id).sort(), [a, b].sort());
  });

  it("survives hostile query strings", async () => {
    for (const query of ["category[$ne]=x", "q[$ne]=a", "minPrice[$gt]=1", "page=-5&limit=abc", "q=%28%28%28%28"]) {
      const res = await call("GET", `/products/search?${query}`);
      assert.ok(res.status < 500, `${query} -> ${res.status}`);
    }
  });
});

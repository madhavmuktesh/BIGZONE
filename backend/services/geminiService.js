import "../config/env.js";
import crypto from "crypto";
import { GoogleGenerativeAI } from "@google/generative-ai";

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const MAX_CACHE_ENTRIES = 500;

const PROMPT_TEMPLATE = `
You are an expert sustainability analyst for an e-commerce platform. Based on the product details provided in the JSON input, calculate an "ecoScore" from 0 to 100 and estimate the "co2SavedKg" compared to a conventional alternative.

Rules:
1. Analyze holistically: consider the product's name, category, description, and tags to infer its material, purpose, and potential environmental impact. A "bamboo toothbrush" in "Health" is highly positive. A "disposable plastic plate" is negative.
2. Score logic:
   - High scores (70-100) for reusable, biodegradable, or recycled/sustainable materials (bamboo, organic cotton, etc.).
   - Mid-range scores (40-69) for durable goods with a long lifespan (stainless steel pan, etc.).
   - Low scores (0-39) for single-use items or virgin plastics.
3. CO2 estimation: provide a rough estimate in kilograms. For non-eco-friendly products, this must be 0.
4. Justification: provide a brief, one-sentence justification.

Respond with a JSON object: {"ecoScore": number, "co2SavedKg": number, "justification": string}.
`;

const scoreCache = new Map();

let model = null;
if (process.env.GEMINI_API_KEY) {
  model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: { responseMimeType: "application/json" },
  });
} else {
  console.warn("GEMINI_API_KEY is not set: eco-scoring is disabled.");
}

const createProductHash = (product) =>
  crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        name: product.productname,
        desc: product.productdescription,
        cat: product.category,
        subcat: product.subcategory,
        tags: product.tags,
        brand: product.specifications?.brand,
      })
    )
    .digest("hex");

const remember = (key, value) => {
  if (scoreCache.size >= MAX_CACHE_ENTRIES) scoreCache.delete(scoreCache.keys().next().value);
  scoreCache.set(key, value);
};

export async function getEcoScoresForProduct(product) {
  if (!model) return null;

  const hash = createProductHash(product);
  if (scoreCache.has(hash)) return scoreCache.get(hash);

  try {
    const details = {
      productName: product.productname,
      category: `${product.category} > ${product.subcategory || ""}`,
      description: product.productdescription,
      tags: product.tags?.length ? product.tags.join(", ") : "None",
      specifications: `Brand: ${product.specifications?.brand || "N/A"}, Model: ${
        product.specifications?.model || "N/A"
      }`,
    };

    const result = await model.generateContent([PROMPT_TEMPLATE, JSON.stringify(details)]);
    const parsed = JSON.parse(result.response.text());

    if (!Number.isFinite(parsed.ecoScore) || !Number.isFinite(parsed.co2SavedKg)) {
      throw new Error("Malformed eco-score response");
    }

    const scores = {
      ecoScore: Math.min(100, Math.max(0, Math.round(parsed.ecoScore))),
      co2SavedKg: Math.max(0, Number(parsed.co2SavedKg.toFixed(2))),
      justification: String(parsed.justification || "").slice(0, 500),
    };

    remember(hash, scores);
    return scores;
  } catch (error) {
    console.error("Eco-score generation failed:", error.message);
    return null;
  }
}

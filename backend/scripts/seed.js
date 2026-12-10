import "../config/env.js";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { Product, buildSlug } from "../models/product.model.js";
import { Order } from "../models/orders.model.js";
import { Cart } from "../models/cart.model.js";
import Address from "../models/Address.js";
import { nanoid } from "nanoid";

/**
 * Populates the database with randomized demo data.
 *
 *   npm run seed              add demo data (replaces any previous demo data)
 *   npm run seed -- --clean   only remove previous demo data
 *   npm run seed -- --yes     required when the target database is not on localhost
 *
 * Everything created here uses the @demo.bigzone.dev email domain, so a re-run
 * (or --clean) never touches real accounts. Set SEED=<number> for repeatable output.
 */

const DEMO_DOMAIN = "demo.bigzone.dev";
const DEMO_PASSWORD = "Demo@1234";
const COUNTS = { sellers: 4, buyers: 14, reviewsPerProductMax: 8, orders: 110 };

const seedValue = Number(process.env.SEED) || Math.floor(Math.random() * 2 ** 31);
let state = seedValue;
const random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const int = (min, max) => Math.floor(random() * (max - min + 1)) + min;
const pick = (list) => list[int(0, list.length - 1)];
const chance = (p) => random() < p;
const sample = (list, count) => {
  const pool = [...list];
  const out = [];
  while (out.length < count && pool.length) out.push(pool.splice(int(0, pool.length - 1), 1)[0]);
  return out;
};
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000 - int(0, 86_400_000));
const round2 = (n) => Math.round(n * 100) / 100;

const FIRST_NAMES = ["Aarav", "Ananya", "Vihaan", "Diya", "Arjun", "Ishita", "Kabir", "Meera", "Rohan", "Saanvi", "Aditya", "Kavya", "Rahul", "Neha", "Siddharth", "Priya", "Karan", "Tanvi", "Nikhil", "Riya"];
const LAST_NAMES = ["Sharma", "Verma", "Reddy", "Iyer", "Nair", "Patel", "Gupta", "Mehta", "Singh", "Rao", "Kulkarni", "Das", "Chopra", "Bose", "Menon"];
const SELLER_BRANDS = ["GreenLeaf Traders", "Earthly Goods", "Urban Kart", "Nature's Nest", "Trendline Retail", "EcoCraft Studio"];

const LOCATIONS = [
  { city: "Hyderabad", state: "Telangana", pincode: "500081", area: "Madhapur" },
  { city: "Bengaluru", state: "Karnataka", pincode: "560034", area: "Koramangala" },
  { city: "Mumbai", state: "Maharashtra", pincode: "400053", area: "Andheri West" },
  { city: "Pune", state: "Maharashtra", pincode: "411045", area: "Baner" },
  { city: "Chennai", state: "Tamil Nadu", pincode: "600042", area: "Velachery" },
  { city: "Delhi", state: "Delhi", pincode: "110017", area: "Saket" },
  { city: "Kolkata", state: "West Bengal", pincode: "700091", area: "Salt Lake" },
  { city: "Ahmedabad", state: "Gujarat", pincode: "380015", area: "Satellite" },
  { city: "Jaipur", state: "Rajasthan", pincode: "302017", area: "Malviya Nagar" },
  { city: "Kochi", state: "Kerala", pincode: "682016", area: "Edappally" },
];

// [name, category, subcategory, brand, tags, [minEco, maxEco], [minPrice, maxPrice], description]
const PRODUCT_TEMPLATES = [
  ["Bamboo Toothbrush Set (4 pack)", "Health", "Oral Care", "BambooBliss", ["bamboo", "biodegradable", "plastic-free"], [82, 96], [149, 299], "Biodegradable bamboo handles with soft charcoal-infused bristles. Comes in plastic-free packaging."],
  ["Stainless Steel Water Bottle 1L", "Home & Kitchen", "Drinkware", "HydroPure", ["reusable", "steel", "bpa-free"], [74, 90], [599, 1199], "Double-wall vacuum insulated bottle that keeps drinks cold for 24 hours and hot for 12."],
  ["Organic Cotton Tote Bag", "Clothing", "Bags", "ThreadCo", ["organic", "cotton", "reusable"], [78, 93], [199, 499], "Sturdy GOTS-certified organic cotton tote with reinforced handles, built to replace hundreds of plastic bags."],
  ["Solar Power Bank 20000mAh", "Electronics", "Chargers", "SunVolt", ["solar", "renewable", "portable"], [64, 80], [1499, 2999], "Dual-USB power bank with a solar panel for off-grid charging and an LED flashlight."],
  ["Beeswax Food Wraps (3 pack)", "Home & Kitchen", "Storage", "WaxWell", ["beeswax", "reusable", "compostable"], [80, 94], [349, 699], "Reusable alternative to cling film, made from organic cotton, beeswax and jojoba oil."],
  ["Recycled Paper Notebook A5", "Books", "Stationery", "PaperLoop", ["recycled", "paper", "stationery"], [70, 88], [129, 349], "160 pages of 100% post-consumer recycled paper with a lay-flat stitched binding."],
  ["Compostable Phone Case", "Smartphones", "Accessories", "EarthShell", ["compostable", "plant-based", "protective"], [66, 84], [499, 999], "Plant-based phone case that fully composts in under two years, with raised edges for drop protection."],
  ["Wireless Earbuds Pro", "Electronics", "Audio", "SonicWave", ["wireless", "bluetooth", "audio"], [18, 38], [1999, 4999], "Bluetooth 5.3 earbuds with active noise cancellation and a 28-hour battery case."],
  ["Smart LED Desk Lamp", "Electronics", "Lighting", "LumiTech", ["led", "energy-saving", "smart"], [48, 66], [999, 2499], "Energy-efficient LED lamp with five colour temperatures and touch dimming."],
  ["Men's Hemp Casual Shirt", "Clothing", "Menswear", "HempHaus", ["hemp", "sustainable", "breathable"], [68, 86], [899, 1799], "Breathable hemp-cotton blend shirt that gets softer with every wash and needs far less water to produce."],
  ["Women's Linen Kurta", "Clothing", "Womenswear", "Indigo Loom", ["linen", "handloom", "natural-dye"], [62, 82], [1099, 2299], "Handloom linen kurta dyed with natural indigo. Lightweight and perfect for summer."],
  ["Running Shoes Air Lite", "Sports", "Footwear", "StrideX", ["running", "lightweight", "mesh"], [22, 44], [1799, 3999], "Lightweight running shoes with a breathable mesh upper and responsive cushioning."],
  ["Cork Yoga Mat", "Sports", "Yoga", "ZenGrip", ["cork", "yoga", "non-slip"], [72, 90], [1299, 2499], "Natural cork surface that grips better with sweat, on a renewable tree-rubber base."],
  ["Adjustable Dumbbell Pair", "Sports", "Strength", "IronPeak", ["fitness", "strength", "home-gym"], [26, 42], [2499, 5499], "Pair of adjustable dumbbells from 2 to 12 kg per hand with a quick-lock mechanism."],
  ["Wooden Building Blocks (100 pcs)", "Toys", "Construction", "PlayRoot", ["wooden", "non-toxic", "kids"], [70, 88], [699, 1499], "Sustainably sourced rubberwood blocks finished with child-safe water-based paint."],
  ["Plush Panda Soft Toy", "Toys", "Plush", "CuddleCo", ["plush", "soft", "gift"], [28, 46], [349, 899], "Super-soft panda made from recycled-PET fibre filling. Safe for babies above one year."],
  ["Neem Wood Comb", "Beauty", "Hair Care", "Veda Naturals", ["neem", "wooden", "anti-static"], [76, 92], [149, 349], "Handcrafted neem wood comb that reduces static and distributes scalp oils evenly."],
  ["Organic Aloe Vera Gel 200ml", "Beauty", "Skin Care", "PureRoots", ["organic", "aloe", "cruelty-free"], [66, 84], [199, 449], "Cold-pressed aloe vera gel in a recyclable glass jar. Free from parabens and artificial fragrance."],
  ["Shampoo Bar - Hibiscus", "Beauty", "Hair Care", "BareBar", ["zero-waste", "vegan", "plastic-free"], [84, 97], [249, 449], "Concentrated shampoo bar that replaces three plastic bottles. Vegan and sulphate-free."],
  ["Reusable Silicone Food Bags", "Home & Kitchen", "Storage", "SnapSeal", ["silicone", "reusable", "zero-waste"], [68, 86], [399, 899], "Airtight, freezer-safe silicone bags that replace single-use zip-lock bags."],
  ["Copper Cookware Set (3 pc)", "Home & Kitchen", "Cookware", "Tamra", ["copper", "durable", "cookware"], [46, 64], [2999, 5999], "Tri-ply copper-bottom pans with stay-cool handles, built to last decades."],
  ["Compost Bin 5L Countertop", "Home & Kitchen", "Waste", "LoopBin", ["compost", "kitchen", "zero-waste"], [78, 94], [799, 1599], "Odour-filtering countertop compost bin with a removable steel liner."],
  ["Handmade Silver Jhumka Earrings", "Jewelry", "Earrings", "Zariya", ["silver", "handmade", "ethnic"], [44, 62], [799, 2499], "Hand-finished 92.5 sterling silver jhumkas with oxidised detailing."],
  ["Recycled Glass Bead Necklace", "Jewelry", "Necklaces", "Reborn Beads", ["recycled", "glass", "artisan"], [64, 82], [499, 1299], "Artisan necklace made from upcycled glass beads strung on organic cotton thread."],
  ["Car Seat Cushion Memory Foam", "Automotive", "Interior", "DriveEase", ["comfort", "memory-foam", "car"], [20, 38], [699, 1599], "Ergonomic memory-foam cushion that reduces lower-back pressure on long drives."],
  ["Reusable Car Microfibre Cloths (6)", "Automotive", "Cleaning", "ShineWorks", ["microfibre", "reusable", "waterless"], [58, 76], [299, 699], "Lint-free microfibre cloths that clean without chemical sprays. Machine washable."],
  ["Yoga & Meditation Cushion", "Health", "Wellness", "Calmora", ["meditation", "buckwheat", "organic"], [62, 80], [899, 1899], "Organic cotton zafu filled with buckwheat hulls for stable, comfortable seating."],
  ["Herbal Tulsi Green Tea (100 bags)", "Health", "Nutrition", "Ayurvana", ["herbal", "organic", "tea"], [60, 78], [249, 549], "Organic tulsi and green tea in plastic-free, compostable tea bags."],
  ["The Zero Waste Home Handbook", "Books", "Lifestyle", "GreenPage Press", ["book", "sustainability", "lifestyle"], [62, 80], [299, 599], "A practical guide to cutting household waste with hundreds of simple swaps."],
  ["Beginner's Guide to Organic Gardening", "Books", "Gardening", "GreenPage Press", ["book", "gardening", "organic"], [64, 82], [349, 699], "Step-by-step projects for growing food on a balcony, terrace or tiny plot."],
  ["Bluetooth Speaker Mini", "Electronics", "Audio", "SonicWave", ["bluetooth", "portable", "speaker"], [20, 40], [1299, 2999], "Pocket-sized speaker with 12 hours of playtime and an IPX6 water-resistance rating."],
  ["Flagship Smartphone X12 128GB", "Smartphones", "Android", "NovaMobile", ["smartphone", "5g", "amoled"], [14, 32], [24999, 44999], "6.6-inch AMOLED display, 50MP camera system and a two-day battery. Refurbished-parts program included."],
  ["Refurbished Smartphone 64GB", "Smartphones", "Refurbished", "ReNew Tech", ["refurbished", "certified", "circular"], [70, 88], [8999, 15999], "Certified refurbished handset with a new battery and 12 month warranty — extends device life."],
  ["Disposable Plastic Cups (100 pcs)", "Others", "Party", "QuickServe", ["disposable", "plastic", "party"], [3, 14], [99, 249], "Convenient single-use cups for parties and events."],
  ["Jute Storage Basket", "Home & Kitchen", "Storage", "Rustic Roots", ["jute", "handwoven", "storage"], [74, 90], [399, 999], "Handwoven jute basket with cotton lining. Biodegradable and made by rural artisan cooperatives."],
  ["Terracotta Planter Set (3)", "Home & Kitchen", "Garden", "Kumhar Craft", ["terracotta", "handmade", "planter"], [76, 92], [499, 1199], "Breathable terracotta pots with drainage holes — fired, never plastic-coated."],
  ["Eco Kids Backpack", "Clothing", "Bags", "TrailTots", ["recycled", "kids", "backpack"], [62, 80], [799, 1599], "Backpack woven from recycled PET bottles with padded straps and a water-resistant finish."],
  ["Soy Wax Scented Candle", "Home & Kitchen", "Decor", "Glowmade", ["soy-wax", "candle", "handpoured"], [58, 76], [349, 849], "Hand-poured soy candle with cotton wick and essential-oil fragrance. 40-hour burn time."],
  ["Bamboo Cutlery Travel Kit", "Home & Kitchen", "Dining", "BambooBliss", ["bamboo", "travel", "plastic-free"], [80, 95], [199, 449], "Fork, knife, spoon, chopsticks and a straw in a cotton pouch. Replaces disposable cutlery on every trip."],
  ["Cast Iron Skillet 10 inch", "Home & Kitchen", "Cookware", "Tamra", ["cast-iron", "durable", "pre-seasoned"], [52, 70], [1499, 2799], "Pre-seasoned skillet that moves from stove to oven and lasts for generations with basic care."],
  ["Glass Meal Prep Containers (5 pack)", "Home & Kitchen", "Storage", "SnapSeal", ["glass", "reusable", "microwave-safe"], [66, 84], [899, 1799], "Borosilicate glass containers with leak-proof snap lids. Oven, microwave and dishwasher safe."],
  ["Stainless Steel Lunch Box 3-Tier", "Home & Kitchen", "Drinkware", "HydroPure", ["steel", "lunchbox", "leak-proof"], [72, 88], [699, 1399], "Three stackable compartments with a carry handle. A plastic-free tiffin for office and school."],
  ["Coconut Coir Scrub Pads (6 pack)", "Home & Kitchen", "Cleaning", "Rustic Roots", ["coir", "compostable", "kitchen"], [82, 96], [149, 299], "Natural coir scrubbers that cut through grease and break down in compost at end of life."],
  ["Linen Bed Sheet Set - Queen", "Home & Kitchen", "Bedding", "ThreadCo", ["linen", "bedding", "breathable"], [58, 78], [2499, 4999], "Pre-washed European flax linen. Stays cool in summer and softens with every wash."],
  ["Organic Cotton Bath Towels (2 pack)", "Home & Kitchen", "Bath", "ThreadCo", ["organic", "cotton", "absorbent"], [64, 84], [899, 1799], "600 GSM towels that are thick, absorbent and quick drying, in GOTS-certified organic cotton."],
  ["Hemp Yoga Joggers", "Clothing", "Activewear", "HempHaus", ["hemp", "activewear", "unisex"], [66, 84], [999, 1899], "Stretch hemp-cotton joggers with a drawcord waist and deep pockets, made for the studio and the street."],
  ["Recycled Polyester Rain Jacket", "Clothing", "Outerwear", "TrailTots", ["recycled", "waterproof", "packable"], [56, 74], [1999, 3999], "Lightweight waterproof shell made from recycled bottles. Folds into its own pocket."],
  ["Organic Cotton Baby Romper", "Clothing", "Kidswear", "Indigo Loom", ["organic", "baby", "hypoallergenic"], [72, 90], [499, 999], "Soft, snap-button romper dyed without harsh chemicals. Gentle on newborn skin."],
  ["Handloom Cotton Saree", "Clothing", "Womenswear", "Indigo Loom", ["handloom", "cotton", "traditional"], [60, 80], [1799, 4299], "Hand-woven cotton saree with a contrast zari border, supporting weaver cooperatives."],
  ["Canvas Sneakers Low Top", "Clothing", "Footwear", "StrideX", ["canvas", "casual", "everyday"], [38, 58], [1299, 2499], "Classic low-top sneakers with an organic canvas upper and a natural rubber sole."],
  ["Noise-Cancelling Headphones 40H", "Electronics", "Audio", "SonicWave", ["headphones", "anc", "bluetooth"], [16, 34], [3999, 8999], "Over-ear headphones with hybrid noise cancelling, multipoint pairing and 40 hours of battery."],
  ["Smart Fitness Band 7", "Electronics", "Wearables", "NovaMobile", ["fitness", "wearable", "amoled"], [20, 40], [1999, 3999], "1.47-inch AMOLED band tracking heart rate, SpO2 and sleep with a 14-day battery."],
  ["65W GaN Fast Charger", "Electronics", "Chargers", "SunVolt", ["gan", "fast-charging", "compact"], [34, 52], [1299, 2499], "Compact three-port charger that powers a laptop, phone and earbuds at once."],
  ["Rechargeable AA Batteries (4 pack)", "Electronics", "Batteries", "SunVolt", ["rechargeable", "nimh", "reusable"], [76, 92], [599, 1199], "Pre-charged NiMH cells that replace up to 500 disposable batteries."],
  ["4K Action Camera Waterproof", "Electronics", "Cameras", "LumiTech", ["camera", "4k", "waterproof"], [18, 36], [3999, 7999], "Shock-proof 4K/60 camera with image stabilisation, waterproof to 10 m without a case."],
  ["Mid-Range Smartphone 6GB/128GB", "Smartphones", "Android", "NovaMobile", ["smartphone", "5g", "fast-charging"], [18, 36], [12999, 22999], "6.7-inch 120Hz display, 64MP camera and 5000mAh battery with 33W fast charging."],
  ["Phone Stand & Wireless Charger", "Smartphones", "Accessories", "EarthShell", ["wireless-charging", "stand", "desk"], [40, 58], [999, 1999], "15W Qi charging stand with a bamboo base that holds the phone in portrait or landscape."],
  ["Tempered Glass Screen Guard (2 pack)", "Smartphones", "Accessories", "ShieldPro", ["screen-guard", "9h", "anti-scratch"], [24, 42], [299, 699], "9H tempered glass with oleophobic coating and an easy-install alignment frame."],
  ["Resistance Bands Set (5 levels)", "Sports", "Fitness", "IronPeak", ["resistance", "home-workout", "latex-free"], [48, 66], [499, 1199], "Five natural-fibre resistance bands with a door anchor, handles and a carry bag."],
  ["Stainless Steel Sports Bottle 750ml", "Sports", "Hydration", "HydroPure", ["steel", "sports", "insulated"], [70, 88], [549, 1099], "One-hand flip cap, powder-coated grip and 18 hours of cold retention."],
  ["Badminton Racquet Pro Series", "Sports", "Racquet Sports", "StrideX", ["badminton", "graphite", "lightweight"], [24, 42], [1299, 2999], "Graphite racquet with an isometric head and a 3U weight for fast net play."],
  ["Cycling Helmet - Urban", "Sports", "Cycling", "TrailTots", ["helmet", "cycling", "ventilated"], [34, 52], [1499, 2999], "In-mould helmet with 18 vents, adjustable fit dial and a removable visor."],
  ["Wooden Puzzle Map of India", "Toys", "Puzzles", "PlayRoot", ["puzzle", "wooden", "educational"], [68, 86], [599, 1199], "Hand-finished state-by-state puzzle that teaches geography. Ages 4 and up."],
  ["Stacking Rings Baby Toy", "Toys", "Infant", "CuddleCo", ["infant", "non-toxic", "wooden"], [70, 88], [349, 799], "Smooth beechwood rings in soft colours, sanded and finished with food-safe paint."],
  ["Remote Control Monster Truck", "Toys", "Vehicles", "PlayRoot", ["rc", "kids", "rechargeable"], [18, 36], [1499, 2999], "All-terrain 2.4GHz RC truck with a rechargeable pack and 40 minutes of play per charge."],
  ["Vitamin C Face Serum 30ml", "Beauty", "Skin Care", "PureRoots", ["vitamin-c", "serum", "cruelty-free"], [52, 72], [449, 999], "10% stabilised vitamin C with hyaluronic acid in a UV-protected glass bottle."],
  ["Bamboo Fibre Face Towels (10 pack)", "Beauty", "Skin Care", "BambooBliss", ["bamboo", "reusable", "soft"], [76, 92], [399, 799], "Soft reusable cloths that replace single-use wipes and cotton pads."],
  ["Natural Kajal - Ayurvedic", "Beauty", "Makeup", "Veda Naturals", ["kajal", "ayurvedic", "smudge-proof"], [60, 80], [199, 449], "Pure kohl in a refillable case. Free from lead and synthetic dyes."],
  ["Whey Protein Isolate 1kg", "Health", "Nutrition", "Ayurvana", ["protein", "fitness", "gluten-free"], [26, 44], [2199, 3999], "25g protein per serving with added digestive enzymes. Lab-tested for purity."],
  ["Digital Thermometer Infrared", "Health", "Devices", "CareWell", ["thermometer", "infrared", "contactless"], [24, 42], [799, 1599], "Contactless forehead thermometer with a one-second reading and fever alarm."],
  ["Cold-Pressed Coconut Oil 500ml", "Health", "Nutrition", "Ayurvana", ["coconut", "cold-pressed", "organic"], [66, 84], [299, 649], "Single-origin virgin coconut oil, extracted without heat and bottled in glass."],
  ["Silver Plated Anklet Pair", "Jewelry", "Anklets", "Zariya", ["anklet", "silver", "handmade"], [42, 60], [599, 1499], "Pair of hand-finished anklets with tiny ghungroo bells and an adjustable clasp."],
  ["Brass Temple Diya Set (4 pcs)", "Jewelry", "Decor", "Kumhar Craft", ["brass", "handcrafted", "festive"], [58, 76], [499, 1199], "Hand-cast brass diyas that last for decades, for festivals and everyday use."],
  ["Microfibre Dash Cleaning Kit", "Automotive", "Cleaning", "ShineWorks", ["car-care", "microfibre", "kit"], [50, 68], [499, 1099], "Dash brush, detailing swabs and two cloths for vents, screens and trim."],
  ["Portable Tyre Inflator 12V", "Automotive", "Tools", "DriveEase", ["inflator", "12v", "portable"], [22, 40], [1299, 2499], "Digital inflator with auto shut-off at the target pressure and a built-in LED light."],
  ["Bamboo Pen Stand Organiser", "Others", "Stationery", "PaperLoop", ["bamboo", "desk", "organiser"], [72, 90], [299, 699], "Three-compartment bamboo organiser for pens, notes and a phone."],
  ["Reusable Cotton Face Pads (12 pack)", "Others", "Personal Care", "BareBar", ["reusable", "cotton", "zero-waste"], [78, 94], [249, 549], "Washable pads with a mesh laundry bag. One pack replaces about 3,600 disposables."],
];

const REVIEW_SNIPPETS = {
  positive: [
    "Excellent quality and exactly as described. Would happily buy again.",
    "Packaging was minimal and plastic-free, which I really appreciated.",
    "Great value for the price. Delivery was quicker than I expected.",
    "Feels premium and well made. My family loves it.",
    "Arrived well packed and works perfectly. Good value for the quality.",
    "Better than the big-brand version I was using before. Very happy with it.",
    "Genuinely makes my daily routine more sustainable. Highly recommended.",
    "Bought this as a gift and it was a hit. Lovely finish and sturdy build.",
  ],
  neutral: [
    "Decent product overall, though delivery took a little longer than promised.",
    "Does the job. Quality is fine for the price but nothing extraordinary.",
    "Good idea and mostly well executed. Could use slightly better packaging.",
  ],
  negative: [
    "Quality was lower than I hoped for. It works, but I expected more.",
    "Arrived with minor scratches. Support replied quickly, but still disappointing.",
  ],
};

const CATEGORY_PHOTOS = {
  Smartphones: ["1511707171634-5f897ff02aa9"],
  Electronics: ["1498049794561-7780e7231661"],
  Clothing: ["1525507119028-ed4c629a60a3"],
  Books: ["1524578271613-d550eacf6090"],
  "Home & Kitchen": ["1556909114-f6e7ad7d3136", "1556911220-bff31c812dba", "1584622650111-993a426fbf0a"],
  Beauty: ["1596462502278-27bfdc403348"],
  Sports: ["1517649763962-0c623066013b"],
  Toys: ["1566576912321-d58ddd7a6088"],
  Automotive: ["1605810230434-7631ac76ec81"],
  Health: ["1505751172876-fa1923c5c528"],
  Jewelry: ["1515562141207-7a88fb7ce338"],
  Others: ["1472851294608-062f824d29cc"],
};

const productImages = (category, count) => {
  const photos = CATEGORY_PHOTOS[category] || CATEGORY_PHOTOS.Others;
  return Array.from({ length: count }, (_, i) => {
    const photo = photos[i % photos.length];
    const focus = `fp-x=${(0.3 + random() * 0.4).toFixed(2)}&fp-y=${(0.3 + random() * 0.4).toFixed(2)}&fp-z=${(1 + random() * 0.8).toFixed(2)}`;
    return {
      url: `https://images.unsplash.com/photo-${photo}?w=900&h=900&fit=crop&crop=focalpoint&${focus}&q=80`,
      public_id: `demo/${photo}-${nanoid(6)}`,
    };
  });
};

const STATUS_WEIGHTS = [
  ["delivered", 45],
  ["shipped", 14],
  ["processing", 10],
  ["confirmed", 10],
  ["pending", 11],
  ["cancelled", 10],
];

const weightedStatus = () => {
  let roll = int(1, 100);
  for (const [status, weight] of STATUS_WEIGHTS) {
    roll -= weight;
    if (roll <= 0) return status;
  }
  return "pending";
};

const STATUS_PATH = ["pending", "confirmed", "processing", "shipped", "delivered"];

const phoneNumber = (used) => {
  let phone;
  do phone = `${pick(["9", "8", "7", "6"])}${String(int(0, 999999999)).padStart(9, "0")}`;
  while (used.has(phone));
  used.add(phone);
  return phone;
};

const slugName = (name) => name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "");

const removeDemoData = async () => {
  const demoUsers = await User.find({ email: new RegExp(`@${DEMO_DOMAIN.replace(/\./g, "\\.")}$`) }).select("_id");
  const ids = demoUsers.map((u) => u._id);
  if (!ids.length) return 0;

  const productIds = await Product.find({ createdBy: { $in: ids } }).distinct("_id");
  await Promise.all([
    Order.deleteMany({ $or: [{ userId: { $in: ids } }, { "products.product": { $in: productIds } }] }),
    Cart.deleteMany({ user: { $in: ids } }),
    Address.deleteMany({ user: { $in: ids } }),
    Product.deleteMany({ createdBy: { $in: ids } }),
    User.deleteMany({ _id: { $in: ids } }),
  ]);
  return ids.length;
};

const createUsers = async () => {
  const usedPhones = new Set(await User.distinct("phoneNumber"));
  const usedNames = new Set();

  const makeUser = (role, fullname) => ({
    fullname,
    email: `${slugName(fullname)}.${nanoid(3).toLowerCase().replace(/[^a-z0-9]/g, "x")}@${DEMO_DOMAIN}`,
    phoneNumber: phoneNumber(usedPhones),
    password: DEMO_PASSWORD,
    role,
    isVerified: true,
    lastLogin: daysAgo(int(0, 14)),
  });

  const uniqueName = () => {
    let name;
    do name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    while (usedNames.has(name));
    usedNames.add(name);
    return name;
  };

  const admin = makeUser("admin", "Demo Admin");
  admin.email = `admin@${DEMO_DOMAIN}`;
  const sellers = SELLER_BRANDS.slice(0, COUNTS.sellers).map((brand) => {
    const seller = makeUser("seller", brand);
    seller.email = `${slugName(brand)}@${DEMO_DOMAIN}`;
    return seller;
  });
  const buyers = Array.from({ length: COUNTS.buyers }, () => makeUser("user", uniqueName()));
  buyers[0].email = `buyer@${DEMO_DOMAIN}`;

  // Passwords must be hashed by the model hook, so create sequentially via save().
  const created = [];
  for (const data of [admin, ...sellers, ...buyers]) created.push(await User.create(data));

  return {
    admin: created[0],
    sellers: created.slice(1, 1 + sellers.length),
    buyers: created.slice(1 + sellers.length),
  };
};

const createAddresses = async (buyers) => {
  const docs = [];

  for (const buyer of buyers) {
    const count = int(1, 2);

    for (let i = 0; i < count; i++) {
      const place = pick(LOCATIONS);
      const mobile = buyer.phoneNumber;
      docs.push({
        user: buyer._id,
        country: "India",
        fullName: buyer.fullname,
        mobile,
        location: `Near ${pick(["City Mall", "Metro Station", "Central Park", "Temple Road"])}`,
        house: `${int(1, 99)}-${int(1, 40)}, ${pick(["Lakeview Residency", "Palm Grove", "Sunrise Heights", "Orchid Enclave", "Green Meadows"])}`,
        area: place.area,
        pincode: place.pincode,
        city: place.city,
        state: place.state,
        makeDefault: i === 0,
      });
    }

    buyer.profile.bio = pick([
      "Trying to make every purchase count for the planet.",
      "Minimalist, plant parent and weekend cyclist.",
      "Love finding sustainable alternatives to everyday things.",
      "",
    ]);
    await buyer.save();
  }

  return Address.insertMany(docs);
};

const createProducts = async (sellers) => {
  const docs = [];

  PRODUCT_TEMPLATES.forEach(([name, category, subcategory, brand, tags, eco, price, description], index) => {
    const seller = sellers[index % sellers.length];
    const productprice = Math.max(price[0], Math.round(int(price[0], price[1]) / 10) * 10 - 1);
    const hasDiscount = chance(0.55);
    const ecoScore = int(eco[0], eco[1]);
    const imageCount = int(2, 4);

    docs.push({
      productname: name,
      slug: buildSlug(name),
      sku: nanoid(10).toUpperCase(),
      productprice,
      originalPrice: hasDiscount ? Math.round((productprice * (1 + int(8, 35) / 100)) / 10) * 10 - 1 : undefined,
      productdescription: description,
      images: productImages(category, imageCount),
      specifications: {
        brand,
        color: pick(["Natural", "Forest Green", "Charcoal", "Sand", "Ocean Blue", "Terracotta"]),
        weight: round2(random() * 2 + 0.1),
        warranty: ecoScore > 60 ? "6 months" : "1 year",
      },
      category,
      subcategory,
      tags,
      stock: { quantity: chance(0.08) ? 0 : int(5, 150) },
      createdBy: seller._id,
      ecoScore,
      co2SavedKg: ecoScore > 60 ? round2(random() * 18 + 0.5) : 0,
      ecoAnalysisJustification:
        ecoScore > 60
          ? "Made from renewable or recycled materials, durable, and designed to replace single-use alternatives."
          : "Conventional materials with limited recyclability; durable use extends its lifetime.",
      reviewStats: { averageRating: 0, totalReviews: 0, ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
    });
  });

  return Product.insertMany(docs);
};

const addReviews = async (products, buyers) => {
  for (const product of products) {
    const reviewers = sample(buyers, int(0, COUNTS.reviewsPerProductMax));

    for (const reviewer of reviewers) {
      const rating = chance(0.65) ? pick([5, 5, 4]) : chance(0.7) ? pick([3, 4]) : pick([1, 2]);
      const bucket = rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative";
      const helpfulUsers = sample(buyers.filter((b) => b._id !== reviewer._id), int(0, 4)).map((b) => b._id);

      product.productreviews.push({
        user: reviewer._id,
        rating,
        review: pick(REVIEW_SNIPPETS[bucket]),
        helpfulUsers,
        helpfulCount: helpfulUsers.length,
      });
    }

    product.calculateReviewStats();
    await product.save({ validateBeforeSave: false });
  }
};

const createOrders = async (products, buyers) => {
  const addresses = await Address.find({ user: { $in: buyers.map((b) => b._id) } });
  const addressesByUser = new Map();
  addresses.forEach((a) => addressesByUser.set(a.user.toString(), [...(addressesByUser.get(a.user.toString()) || []), a]));

  const ecoTotals = new Map();
  const orders = [];

  for (let i = 0; i < COUNTS.orders; i++) {
    const buyer = pick(buyers);
    const address = pick(addressesByUser.get(buyer._id.toString()));
    const lineProducts = sample(products, int(1, 3));
    const placedAt = daysAgo(int(0, 75));
    const status = weightedStatus();

    const items = lineProducts.map((product) => ({
      product: product._id,
      quantity: int(1, 3),
      priceAtPurchase: product.productprice,
      ecoScore: product.ecoScore,
      co2SavedKg: product.co2SavedKg,
    }));

    const subtotal = items.reduce((sum, item) => sum + item.priceAtPurchase * item.quantity, 0);
    const tax = round2(subtotal * 0.18);
    const shipping = subtotal > 500 ? 0 : 50;

    const reached = status === "cancelled" ? [pick(["pending", "confirmed"])] : STATUS_PATH.slice(0, STATUS_PATH.indexOf(status) + 1);
    const history = reached.map((step, index) => ({
      previousStatus: index === 0 ? null : reached[index - 1],
      status: step,
      updatedAt: new Date(placedAt.getTime() + index * int(4, 30) * 3_600_000),
      updatedBy: index === 0 ? buyer._id : lineProducts[0].createdBy,
      note: index === 0 ? "Order placed successfully" : `Order status updated to ${step}`,
    }));
    if (status === "cancelled") {
      history.push({
        previousStatus: reached[0],
        status: "cancelled",
        updatedAt: new Date(placedAt.getTime() + 6 * 3_600_000),
        updatedBy: buyer._id,
        note: "Ordered by mistake",
      });
    }

    const stampOf = (step) => history.find((h) => h.status === step)?.updatedAt ?? null;

    orders.push({
      userId: buyer._id,
      products: items,
      orderStatus: status,
      paymentMethod: "COD",
      paymentStatus: status === "delivered" ? "completed" : "pending",
      totalCost: round2(subtotal + tax + shipping),
      costBreakdown: { subtotal, tax, shipping, discount: 0 },
      shippingAddress: {
        fullName: address.fullName,
        mobile: address.mobile,
        house: address.house,
        area: address.area,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        country: "India",
      },
      trackingNumber: ["shipped", "delivered"].includes(status) ? `BZ${int(10_000_000, 99_999_999)}IN` : "",
      orderPlacedAt: placedAt,
      confirmedAt: stampOf("confirmed"),
      shippedAt: stampOf("shipped"),
      deliveredAt: stampOf("delivered"),
      actualDelivery: stampOf("delivered"),
      cancelledAt: stampOf("cancelled"),
      cancellationReason: status === "cancelled" ? "Ordered by mistake" : "",
      cancelledBy: status === "cancelled" ? buyer._id : null,
      estimatedDelivery: new Date(placedAt.getTime() + 5 * 86_400_000),
      statusHistory: history,
    });

    if (status !== "cancelled") {
      const eco = items.filter((item) => item.ecoScore > 0);
      if (eco.length) {
        const totals = ecoTotals.get(buyer._id.toString()) || { score: 0, co2: 0, count: 0 };
        totals.score += Math.round(eco.reduce((s, item) => s + item.ecoScore, 0) / eco.length);
        totals.co2 += eco.reduce((s, item) => s + item.co2SavedKg * item.quantity, 0);
        totals.count += 1;
        ecoTotals.set(buyer._id.toString(), totals);
      }
    }
  }

  const created = [];
  for (const data of orders) created.push(await Order.create(data));

  await Promise.all(
    created.map((order) => {
      order.invoiceNumber = `INV-${order._id.toString().slice(-8).toUpperCase()}`;
      return order.save({ validateBeforeSave: false });
    })
  );

  await Promise.all(
    [...ecoTotals].map(([userId, totals]) =>
      User.findByIdAndUpdate(userId, {
        ecoStats: {
          totalEcoScore: totals.score,
          totalCo2SavedKg: round2(totals.co2),
          ecoOrderCount: totals.count,
          lastUpdated: new Date(),
        },
      })
    )
  );

  return created.length;
};

const createCarts = async (products, buyers) => {
  const inStock = products.filter((p) => p.stock.quantity > 3);
  const carts = sample(buyers, 4).map((buyer) => ({
    user: buyer._id,
    items: sample(inStock, int(1, 3)).map((product) => ({
      product: product._id,
      quantity: int(1, 2),
      priceAtAddition: product.productprice,
    })),
  }));

  for (const cart of carts) await Cart.create(cart);
  return carts.length;
};

const main = async () => {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set.");

  await mongoose.connect(process.env.MONGODB_URI);
  const { name: dbName, host } = mongoose.connection;

  const isLocal = ["localhost", "127.0.0.1"].includes(host);
  if (!isLocal && !process.argv.includes("--yes")) {
    throw new Error(`Target database "${dbName}" is on ${host}. Re-run with --yes to confirm.`);
  }

  const removed = await removeDemoData();
  if (removed) console.log(`Removed previous demo data (${removed} demo users) from "${dbName}".`);
  if (process.argv.includes("--clean")) return;

  const { admin, sellers, buyers } = await createUsers();
  await createAddresses(buyers);
  const products = await createProducts(sellers);
  await addReviews(products, buyers);
  const orderCount = await createOrders(products, buyers);
  const cartCount = await createCarts(products, buyers);

  console.log(`\nSeeded "${dbName}" (SEED=${seedValue}):`);
  console.log(`  users    : ${1 + sellers.length + buyers.length} (1 admin, ${sellers.length} sellers, ${buyers.length} buyers)`);
  console.log(`  products : ${products.length}`);
  console.log(`  orders   : ${orderCount}`);
  console.log(`  carts    : ${cartCount}`);
  console.log(`\nDemo logins (password for all: ${DEMO_PASSWORD})`);
  console.log(`  admin  : ${admin.email}`);
  console.log(`  seller : ${sellers[0].email}`);
  console.log(`  buyer  : ${buyers[0].email}`);
};

main()
  .catch((error) => {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());

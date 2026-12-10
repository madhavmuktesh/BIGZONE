# 🛍️ BIGZONE — Eco-Friendly E-Commerce Platform

[![Live Demo](https://img.shields.io/badge/Live-bigzone--nu.vercel.app-blue)](https://bigzone-nu.vercel.app)

> A full-stack **MERN e-commerce application** with an integrated **EcoZone** — a dedicated section for sustainable and eco-friendly products powered by **Google Gemini AI** for automatic eco-scoring.
>
> ## 🛠️ Tech Stack

<p align="center">
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" height="45">
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" height="45">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" height="45">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" height="45">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" height="45">
  <img src="https://img.shields.io/badge/Gemini_API-4285F4?style=for-the-badge&logo=google&logoColor=white" height="45">
  <img src="https://img.shields.io/badge/Multer-FF6F00?style=for-the-badge" height="45">
  <img src="https://img.shields.io/badge/Cloudinary-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white" height="45">
</p>

---

## 🌟 Features

### 🛒 Core E-Commerce
- ✅ User registration, login, and JWT-based authentication
- ✅ Role-based access control: `user`, `seller`, `admin`
- ✅ Product listing with search, filtering, and category browsing
- ✅ Product detail pages with image gallery and reviews
- ✅ Shopping cart with quantity management
- ✅ Checkout with order placement (Cash on Delivery)
- ✅ Order tracking with status history (pending → confirmed → processing → shipped → delivered)
- ✅ Address management (add, edit, delete multiple addresses)
- ✅ Wishlist saved per user on the device

### 🌿 EcoZone (AI-Powered Sustainability)
- 🤖 Dedicated eco-friendly product section
- 🤖 **Google Gemini AI** (`gemini-2.5-flash` by default, configurable with `GEMINI_MODEL`) automatically analyzes each product and generates:
  - **EcoScore** (0–100): Rates sustainability of materials and manufacturing
  - **CO₂ Saved (kg)**: Estimates carbon savings vs. conventional alternatives
  - **Justification**: One-sentence qualitative explanation
- ⚡ Results are cached via SHA-256 hashing to avoid redundant API calls

### 👤 User Features
- 📝 Profile management with photo upload
- 🎨 Seller Dashboard for managing own product listings
- 📄 Order history with PDF invoice generation (PDFKit)
- 🌱 Eco stats tracking per user (total eco score, CO₂ saved, eco orders)

### 🔐 Security
- 🔒 Password hashing with `bcryptjs`
- 🎟️ JWT token authentication (HTTP-only cookies)
- 🔑 Password reset tokens (SHA-256 hashed, 10-min expiry; the link is logged in development, wire up an email provider for production)
- 🛡️ Rate limiting with `express-rate-limit`
- 🪖 HTTP security headers via `helmet`
- 🌐 CORS configured for dev and production origins

---

## 🏗️ Tech Stack

### Backend
| Technology | Purpose |
|-----------|----------|
| Node.js + Express 5 | REST API server |
| MongoDB + Mongoose | Database & ODM |
| JWT + bcryptjs | Auth & password security |
| Cloudinary + Multer | Image upload & storage |
| **Google Gemini AI** | 🤖 Eco score generation |
| PDFKit | PDF invoice generation |
| Helmet, CORS, Rate-Limit | Security middleware |
| Morgan | Request logging |
| Nodemon | Dev hot-reloading |

### Frontend
| Technology | Purpose |
|-----------|----------|
| React 19 + Vite 7 | UI framework & build tool |
| React Router DOM v7 | Client-side routing |
| Font Awesome 6 + Inter | Icons and typography |
| Context API + localStorage | Auth, cart and wishlist state |
| React Hot Toast | Notifications |
| Context API | Auth & Cart global state |

---

## 📁 Project Structure

```
BIGZONE/
├── backend/
│   ├── config/                    # env loader, MongoDB, Cloudinary
│   ├── controllers/               # user, product, orders, cart, address
│   ├── middlewares/               # auth, multer, rate limiting, validation
│   ├── models/                    # User, Product, Order, Cart, Address
│   ├── routes/
│   ├── scripts/seed.js            # randomized demo data
│   ├── services/geminiService.js  # AI eco-score service
│   ├── utils/helpers.js           # asyncHandler, pagination, regex escaping
│   └── server.js                  # app entry point
└── frontend1/
    └── src/
        ├── styles/                # design-system.css (tokens + primitives), site.css, per-area CSS
        ├── components/
        │   ├── layout/            # Header, Footer
        │   ├── ui/                # Stars, Price, Modal, Pagination, EmptyState, ...
        │   ├── product/ seller/   # product detail and seller dashboard parts
        │   └── ProductCard.jsx, ProductGrid.jsx
        ├── context/               # Auth and Cart providers
        ├── hooks/                 # useAddToCart
        ├── pages/                 # home, search, ecozone, orders, user, seller
        ├── services/api.js        # apiRequest + auth/cart helpers
        ├── constants.js, config.js, utils/format.js
        └── App.jsx                # routes and providers
```

---

## 🔌 API Endpoints

All routes are prefixed with `/api/v1`. Authentication uses an HTTP-only `token` cookie (a `Bearer` header also works).

### Users — `/users`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/register` | Register (role `user` or `seller`) | Public |
| POST | `/login` | Login | Public |
| POST | `/logout` | Clear auth cookie | Public |
| POST | `/forgot-password` | Create a password reset token | Public |
| POST | `/reset-password/:token` | Reset password | Public |
| GET | `/profile` (`/me`) | Current user | Protected |
| PUT | `/profile` | Update name, phone, bio | Protected |
| PUT | `/profile-photo` | Upload profile photo | Protected |
| POST | `/change-password` | Change password | Protected |
| DELETE | `/account` | Delete own account | Protected |
| GET | `/` | List users | Admin |

### Products — `/products`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/` | Paginated product list | Public |
| GET | `/search?query=&category=&sort=&minPrice=&maxPrice=&inStock=&page=&limit=` | Search, filter and sort | Public |
| GET | `/ecozone`, `/ecozone/:id` | Products with eco score > 60 | Public |
| GET | `/:id` | Product details | Public |
| GET | `/my-products` | Own listings | Protected |
| POST | `/create`, `/bulk-create` | Create products (eco score generated server-side) | Protected |
| PUT / DELETE | `/:id` | Update or delete (owner or admin) | Protected |
| POST / PUT / DELETE | `/:id/reviews[/:reviewId]` | Manage own review | Protected |
| POST | `/:id/reviews/:reviewId/helpful` | Mark a review helpful | Protected |

### Orders — `/orders`
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/create` | Order from cart | Protected |
| POST | `/buy-now` | Order a single product | Protected |
| GET | `/my-orders` | Buyer's orders | Protected |
| GET | `/search?name=` | Search own orders by product | Protected |
| GET | `/seller-orders` | Orders containing your products | Protected |
| GET | `/seller-summary` | Order count, pending count and revenue for your products | Protected |
| GET | `/:id` | Order details (buyer or seller) | Protected |
| POST | `/:id/cancel` | Cancel before shipping | Protected |
| PATCH | `/:id/status` | Advance status (seller of the order) | Protected |
| GET | `/:id/invoice` | PDF invoice, generated on demand | Protected |

### Cart — `/cart`
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Cart with live stock and price validation |
| POST | `/items` | Add item `{ productId, quantity }` |
| PUT | `/items/:productId` | Set quantity |
| DELETE | `/items/:productId` | Remove item |
| DELETE | `/` | Clear cart |

### Addresses — `/addresses`
`GET /`, `POST /`, `GET|PATCH|DELETE /:id` (all protected). Setting `makeDefault` clears the flag on the other addresses.

---

## ⚙️ Environment Variables

Copy `.env.example` to `backend/.env` (the backend also reads a `.env` in the repo root):

```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

`MONGODB_URI` and `JWT_SECRET` are required; the server exits on start if they are missing. Orders use MongoDB transactions, so the database must be a replica set (MongoDB Atlas works out of the box).

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** (local or MongoDB Atlas)
- **Cloudinary** account ([Sign up here](https://cloudinary.com/))
- **Google Gemini API** key ([Get one here](https://aistudio.google.com/app/apikey))

### 1. Clone the Repository
```bash
git clone https://github.com/madhavmuktesh/BIGZONE.git
cd BIGZONE
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../frontend1
npm install
```

### 4. Configure Environment Variables
Copy `.env.example` to `backend/.env` and fill in the values (see above section).

### 5. (Optional) Load Demo Data
```bash
cd backend
npm run seed          # random users, ~77 products, reviews, ~110 orders and carts
npm run seed:clean    # remove only the demo records
```
Demo records use the `@demo.bigzone.dev` email domain, so real accounts are never touched. Seeding a non-local database requires `--yes`. Set `SEED=<number>` for repeatable output. Every demo account uses the password `Demo@1234`; try `buyer@demo.bigzone.dev`, `admin@demo.bigzone.dev` or any seller printed by the script. Demo product photos are category-matched Unsplash images.

### Database indexes
New indexes are created automatically on startup unless `MONGO_AUTO_INDEX=false`. To review or apply index changes explicitly (including dropping the redundant single-field order indexes), run:
```bash
cd backend
npm run indexes              # dry run, prints what would change
npm run indexes -- --apply   # create missing indexes and drop the redundant ones
```

### Tests
```bash
cd backend
npm test
```
The suite starts a throwaway in-memory MongoDB replica set and a separate copy of the API, so it never touches your configured database. The first run downloads a MongoDB binary. It covers input validation, session revocation, authorization, overselling, concurrent cancels, order idempotency and the seller summary.

Order creation accepts an optional `Idempotency-Key` header (up to 64 characters). Replaying the same key returns the original order instead of creating a second one; the checkout page sends one per checkout attempt.

### 6. Run the Development Servers

**Backend** (from `backend/` directory):
```bash
npm run dev
# Server runs on http://localhost:5000/api/v1
```

**Frontend** (from `frontend1/` directory):
```bash
npm run dev
# App runs on http://localhost:5173
```

### 7. Access the Application
Open your browser and navigate to:
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/v1/health`

---

## 📊 Data Models

### User Model
- **Identity**: `fullname`, `email`, `phoneNumber`
- **Auth**: `password` (bcrypt hashed), `role` (user/seller/admin), `isVerified`
- **Profile**: `profilePhoto` (Cloudinary URL), bio, addresses array
- **Eco Stats**: `totalEcoScore`, `totalCo2SavedKg`, `ecoOrderCount`
- **Methods**: `comparePassword()`, `generateAuthToken()`, `createPasswordResetToken()`

### Product Model
- **Info**: `productname`, `slug`, `sku` (auto-generated), `productprice`, `originalPrice`, `productdescription`
- **Media**: `images[]` (url + public_id from Cloudinary)
- **Specs**: brand, model, color, weight, dimensions, warranty
- **Reviews**: `productreviews[]`, `reviewStats` (averageRating, totalReviews)
- **Category**: Smartphones, Electronics, Clothing, Home & Kitchen, Books, Toys, Sports, Beauty, etc.
- **Inventory**: `stock.quantity`
- **🌱 Eco Fields**: `ecoScore`, `co2SavedKg`, `ecoAnalysisJustification` (auto-generated by Gemini AI)
- **Virtuals**: `isInStock`, `discountPercentage`

### Order Model
- **Status Lifecycle**: `pending` → `confirmed` → `processing` → `shipped` → `delivered` / `cancelled`
- **Payment**: method (`COD`), status (`pending/completed/failed/refunded`)
- **Items**: Product references with quantity, price, and eco data
- **Tracking**: Full status history with timestamps for audit trail

---

## 🌱 EcoZone — How It Works

1. 📦 A seller uploads a product with name, description, category, and tags.
2. 🤖 The backend calls **Google Gemini AI** with a sustainability analysis prompt.
3. 📊 Gemini returns a JSON response with:
   - `ecoScore` (0-100)
   - `co2SavedKg` (kilograms)
   - `justification` (one-sentence explanation)
4. ⚡ Results are **cached** using a SHA-256 hash of product details to prevent redundant API calls.
5. 🌍 Products with eco scores are displayed in the **EcoZone** section of the storefront.
6. 💰 Users accumulate eco stats with every eco-friendly purchase.

---

## 👥 User Roles

| Role | Capabilities |
|------|-------------|
| **user** | Browse products, add to cart, purchase, review products, manage profile & orders |
| **seller** | All user capabilities + upload/edit/delete own products, access seller dashboard |
| **admin** | All seller capabilities + list users, edit or delete any product or review |

---

## 🛠️ Development Scripts

### Backend
```bash
npm run dev         # Start with nodemon (hot-reload)
npm start           # Start production server
npm run seed        # Load demo data
npm run seed:clean  # Remove demo data
```

### Frontend
```bash
npm run dev      # Start Vite dev server
npm run lint     # ESLint
npm run build    # Build for production
npm run preview  # Preview production build
```

---

## 🚀 Deployment

### Backend (Node.js)
Deploy to platforms like:
- **Render** / **Railway** / **Fly.io** / **Heroku**
- Set environment variables in platform dashboard
- Connect MongoDB Atlas for production database

### Frontend (React)
Deploy to:
- **Vercel** (recommended for React + Vite)
- **Netlify**
- **Cloudflare Pages**

**Current Deployment**: [https://bigzone-nu.vercel.app](https://bigzone-nu.vercel.app)

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature-name`
5. Open a Pull Request

---


## 👨‍💻 Author

**Madhav Muktesh**  
🔗 [GitHub](https://github.com/madhavmuktesh)  
🌐 [Live Demo](https://bigzone-nu.vercel.app)

---

## 💖 Acknowledgments

- **Google Gemini AI** for powering the EcoZone sustainability feature
- **Cloudinary** for seamless image management
- **MongoDB Atlas** for cloud database hosting
- **Vercel** for frontend deployment

---

<div align="center">
  <strong>Built with ❤️ using the MERN stack and powered by Google Gemini AI</strong>
</div>

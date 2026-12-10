# BIGZONE frontend

React 19 + Vite storefront. See the [root README](../README.md) for setup.

```bash
npm install
npm run dev    # http://localhost:5173, proxies /api to http://localhost:5000
npm run lint
npm run build
```

Set `VITE_API_URL` to call an API on another origin; by default requests go to `/api/v1` through the Vite proxy (dev) or the Vercel rewrite (production).

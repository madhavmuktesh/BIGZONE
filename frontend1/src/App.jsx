import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";

import Homepage from "./pages/HomePage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import LoadingScreen from "./components/LoadingScreen.jsx";
import Header from "./components/Header/Headermain.jsx";
import Footer from "./components/Footer/Footer.jsx";

import "./index.css";

const ProductDetailPage = lazy(() => import("./pages/ecozone/ProductDetailPage.jsx"));
const EcohomePage = lazy(() => import("./pages/ecozone/EcohomePage.jsx"));
const ProductUploadForm = lazy(() => import("./pages/form.jsx"));
const SignIn = lazy(() => import("./pages/user/signin.jsx"));
const RegisterPage = lazy(() => import("./pages/user/registerpage.jsx"));
const ForgotPassword = lazy(() => import("./pages/user/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("./pages/user/ResetPassword.jsx"));
const ProfilePage = lazy(() => import("./pages/user/profilepage.jsx"));
const EditProfile = lazy(() => import("./pages/user/profileedit.jsx"));
const Cart = lazy(() => import("./pages/orders/cart.jsx"));
const CheckoutPage = lazy(() => import("./pages/orders/CheckoutPage.jsx"));
const OrdersPage = lazy(() => import("./pages/orders/Orderpage.jsx"));
const OrderDetailsPage = lazy(() => import("./pages/orders/OrderDetailsPage.jsx"));
const Productmain = lazy(() => import("./pages/productdetailmain.jsx"));
const SearchResults = lazy(() => import("./pages/SearchResults.jsx"));
const AddAddressPage = lazy(() => import("./pages/AddAddress.jsx"));
const AddressPage = lazy(() => import("./pages/Addresspage.jsx"));
const SellerDashboard = lazy(() => import("./pages/SellerDashboard.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, gcTime: 10 * 60 * 1000, refetchOnWindowFocus: false },
  },
});

const BARE_LAYOUT_ROUTES = ["/login", "/register", "/forgot-password"];

function AuthGate({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

function Layout() {
  const { pathname } = useLocation();
  const hideLayout =
    BARE_LAYOUT_ROUTES.includes(pathname) || pathname.startsWith("/reset-password/");

  return (
    <div className="App">
      <Toaster position="top-center" toastOptions={{ duration: 3000 }} />
      {!hideLayout && <Header />}

      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/ecozone" element={<EcohomePage />} />
          <Route path="/products/:id" element={<Productmain />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/ecozone/products/:id" element={<ProductDetailPage />} />

          <Route path="/login" element={<AuthGate><SignIn /></AuthGate>} />
          <Route path="/register" element={<AuthGate><RegisterPage /></AuthGate>} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/form" element={<ProductUploadForm />} />
            <Route path="/edit-product/:productId" element={<ProductUploadForm />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/editprofile" element={<EditProfile />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailsPage />} />
            <Route path="/address" element={<AddressPage />} />
            <Route path="/addaddress" element={<AddAddressPage />} />
            <Route path="/address/edit/:id" element={<AddAddressPage />} />
            <Route path="/sellerdashboard" element={<SellerDashboard />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

      {!hideLayout && <Footer />}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <CartProvider>
            <Layout />
          </CartProvider>
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  );
}

export default App;

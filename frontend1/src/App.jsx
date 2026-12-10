import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { WishlistProvider } from "./context/WishlistContext.jsx";

import Homepage from "./pages/HomePage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import LoadingScreen from "./components/LoadingScreen.jsx";
import Header from "./components/layout/Header.jsx";
import Footer from "./components/layout/Footer.jsx";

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
const WishlistPage = lazy(() => import("./pages/WishlistPage.jsx"));

import { useFocusFirstInvalid } from "./hooks/useFocusFirstInvalid.js";

import "./index.css";

const BARE_LAYOUT_ROUTES = ["/login", "/register", "/forgot-password"];

function EcoProductRedirect() {
  const { id } = useParams();
  return <Navigate to={`/products/${id}`} replace />;
}

function AuthGate({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

function Layout() {
  const { pathname } = useLocation();
  useFocusFirstInvalid();
  const hideLayout =
    BARE_LAYOUT_ROUTES.includes(pathname) || pathname.startsWith("/reset-password/");

  return (
    <div className="App">
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: "#1d1d1f",
            color: "#f5f5f7",
            borderRadius: "999px",
            padding: "10px 18px",
            fontSize: "0.9rem",
            fontWeight: 500,
            boxShadow: "0 12px 32px rgba(0,0,0,0.28)",
          },
          success: { iconTheme: { primary: "#3ddc97", secondary: "#1d1d1f" } },
          error: { iconTheme: { primary: "#ff6b6b", secondary: "#1d1d1f" } },
        }}
        containerStyle={{ top: 76 }}
      />
      {!hideLayout && <Header />}

        <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/ecozone" element={<EcohomePage />} />
          <Route path="/products/:id" element={<Productmain />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/ecozone/products/:id" element={<EcoProductRedirect />} />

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
    <Router>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <Layout />
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

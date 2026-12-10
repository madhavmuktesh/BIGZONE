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

import ProductDetailPage from "./pages/ecozone/ProductDetailPage.jsx";
import EcohomePage from "./pages/ecozone/EcohomePage.jsx";
import ProductUploadForm from "./pages/form.jsx";
import SignIn from "./pages/user/signin.jsx";
import RegisterPage from "./pages/user/registerpage.jsx";
import ForgotPassword from "./pages/user/ForgotPassword.jsx";
import ResetPassword from "./pages/user/ResetPassword.jsx";
import ProfilePage from "./pages/user/profilepage.jsx";
import EditProfile from "./pages/user/profileedit.jsx";
import Cart from "./pages/orders/cart.jsx";
import CheckoutPage from "./pages/orders/CheckoutPage.jsx";
import OrdersPage from "./pages/orders/Orderpage.jsx";
import OrderDetailsPage from "./pages/orders/OrderDetailsPage.jsx";
import Productmain from "./pages/productdetailmain.jsx";
import SearchResults from "./pages/SearchResults.jsx";
import AddAddressPage from "./pages/AddAddress.jsx";
import AddressPage from "./pages/Addresspage.jsx";
import SellerDashboard from "./pages/SellerDashboard.jsx";
import NotFound from "./pages/NotFound.jsx";

import "./index.css";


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

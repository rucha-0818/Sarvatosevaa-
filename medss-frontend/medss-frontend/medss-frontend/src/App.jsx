import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { CartProvider } from "./context/CartContext";
import ActiveOrderPopup from "./components/ActiveOrderPopup";
import Navbar from "./components/Navbar";

import LandingPage from "./pages/LandingPage";

// USER
import UserLogin from "./pages/User/Login";
import Register from "./pages/User/Register";
import Home from "./pages/User/Home";
import CategoryPage from "./pages/User/CategoryPage";
import MyOrders from "./pages/User/MyOrders";
import Profile from "./pages/User/Profile";
import OrderTracking from "./pages/User/OrderTracking";
import CartPage from "./pages/User/CartPage";
import CheckoutPage from "./pages/User/CheckoutPage";
import InvoicePage from "./pages/User/Invoice";
import AddressPage from "./pages/User/AddressPage"; 
import LegalInfo from "./pages/User/LegalInfo";
// STAFF
import StaffLogin from "./pages/StaffLogin";

// ADMIN
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminPharmacists from "./pages/AdminPharmacists";
import AdminDeliveryBoys from "./pages/AdminDeliveryBoys";
import AdminUsers from "./pages/AdminUsers";

// PHARMACIST
import PharmacistDashboard from "./pages/PharmacistDashboard";

// DELIVERY
import DeliveryLogin from "./pages/DeliveryLogin";
import DeliveryDashboard from "./pages/DeliveryDashboard";
import DeliveryProfile from "./delivery/DeliveryProfile";
import DeliveryHistory from "./delivery/DeliveryHistory";
import DeliveryTrack from "./pages/DeliveryTrack";
import Wallet from "./delivery/Wallet";

function LayoutWithNavbar() {
  const location = useLocation();

  const showNavbar = location.pathname === "/";
  const isUserPath = location.pathname.startsWith("/user");
  const showActivePopupOnPage = location.pathname === "/user/home";

  // ❌ Hide popup on tracking & invoice pages
  const hideActivePopup =
    location.pathname.startsWith("/user/track") ||
    location.pathname.startsWith("/user/invoice");

  return (
    <>
      {showNavbar && <Navbar />}

      {isUserPath && showActivePopupOnPage && !hideActivePopup && <ActiveOrderPopup />}

      <Routes>
        {/* LANDING */}
        <Route path="/" element={<LandingPage />} />

        {/* USER */}
        <Route path="/user" element={<Navigate to="/user/login" />} />
        <Route path="/user/login" element={<UserLogin />} />
        <Route path="/user/register" element={<Register />} />
        <Route path="/user/home" element={<Home />} />
        <Route path="/user/category/:categoryName" element={<CategoryPage />} />
        <Route path="/user/orders" element={<MyOrders />} />
        <Route path="/user/profile" element={<Profile />} />
        <Route path="/user/cart" element={<CartPage />} />
        <Route path="/user/checkout" element={<CheckoutPage />} />
         <Route path="/user/track/:orderId" element={<OrderTracking />} />
        <Route path="/user/invoice/:orderId" element={<InvoicePage />} />
        <Route path="/user/address" element={<AddressPage />} />
        <Route path="/user/legal" element={<LegalInfo />} />
        {/* STAFF */}
        <Route path="/staff" element={<Navigate to="/staff/login" />} />
        <Route path="/staff/login" element={<StaffLogin />} />

        {/* ADMIN */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/pharmacists" element={<AdminPharmacists />} />
        <Route path="/admin/delivery-boys" element={<AdminDeliveryBoys />} />
        <Route path="/admin/users" element={<AdminUsers />} />

        {/* PHARMACIST */}
        <Route path="/pharmacist" element={<PharmacistDashboard />} />

        {/* DELIVERY */}
        <Route path="/delivery/login" element={<DeliveryLogin />} />
        <Route path="/delivery" element={<DeliveryDashboard />} />
        <Route path="/delivery/dashboard" element={<DeliveryDashboard />} />
        <Route path="/delivery/profile" element={<DeliveryProfile />} />
        <Route path="/delivery/history" element={<DeliveryHistory />} />
        <Route path="/delivery/track/:orderId" element={<DeliveryTrack />} />
        <Route path="/delivery/wallet" element={<Wallet />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <CartProvider>
      <Router>
        <ToastContainer position="top-right" autoClose={3000} theme="colored" />
        <LayoutWithNavbar />
      </Router>
    </CartProvider>
  );
}

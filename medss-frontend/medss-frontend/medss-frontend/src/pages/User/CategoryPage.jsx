import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import "./Home.css";

import AddressBar from "../../components/AddressBar";
import LocationPopup from "../../components/LocationPopup";
import AddToCartModal from "../../components/AddToCartModal";
import { useCart } from "../../context/CartContext";

import all from "../../assets/all.jpg";

export default function CategoryPage() {
  const { categoryName } = useParams();
  const navigate = useNavigate();
  const { addItem, clearCart } = useCart();
  const supportPhoneDigits = (
    import.meta.env.VITE_SUPPORT_PHONE || "919420295152"
  )
    .trim()
    .replace(/\D/g, "");

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);
  const [coords, setCoords] = useState({ lat: null, lng: null });

  /* ================= LOCATION ================= */
  useEffect(() => {
    const role = (localStorage.getItem("role") || "").toLowerCase();
    if (role && role !== "user") {
      if (role === "pharmacist") {
        navigate("/pharmacist/dashboard");
      } else if (role === "admin") {
        navigate("/admin/dashboard");
      } else if (role === "delivery") {
        navigate("/delivery/dashboard");
      } else {
        navigate("/user/login");
      }
      return;
    }

    const lat = Number(localStorage.getItem("userLat"));
    const lng = Number(localStorage.getItem("userLng"));
    const isDefault =
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat - 20.5937) < 0.0001 &&
      Math.abs(lng - 78.9629) < 0.0001;
    const isZeroZero =
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) < 0.0001 &&
      Math.abs(lng) < 0.0001;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || isDefault || isZeroZero) {
      setCoords({ lat: 20.5937, lng: 78.9629 });
    } else {
      setCoords({ lat, lng });
    }
  }, [navigate]);

  /* ================= FETCH MEDICINES ================= */
  useEffect(() => {
    const fetchMedicinesByCategory = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");

        if (!token) {
          toast.error("Please login again");
          navigate("/user/login");
          return;
        }
        const lat = coords.lat;
        const lng = coords.lng;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          setCoords({ lat: 20.5937, lng: 78.9629 });
          setLoading(false);
          return;
        }

        const res = await axios.get(
          `http://localhost:5000/api/medicines?lat=${lat}&lng=${lng}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        
        const data = Array.isArray(res.data) ? res.data : [];

        const decodedCategory = decodeURIComponent(categoryName);
        const filtered = data.filter(
          (m) => (m.category || "General") === decodedCategory
        );

        setMedicines(filtered);

        const fetchedZone = data[0]?.zone;
        if (fetchedZone) {
          localStorage.setItem("userZone", fetchedZone);
          localStorage.setItem("cartZone", fetchedZone);
        }
      } catch (err) {
        console.error("Medicine fetch error:", err);
        toast.error("Failed to load medicines");
      } finally {
        setLoading(false);
      }
    };

    fetchMedicinesByCategory();
  }, [categoryName, navigate, coords.lat, coords.lng]);

  /* ================= CART ================= */
  const handleOrderClick = (product) => {
    setActiveProduct(product);
    setModalVisible(true);
  };

  const handleModalAdd = (product, qty) => {
    if (!product?._id) {
      toast.error("Invalid product data");
      return;
    }

    const medicineIdToUse = product.medicineId || product._id;

    const added = addItem(
      {
        _id: product._id,
        medicineId: medicineIdToUse,
        name: product.name,
        price: Number(product.price) || 0,
        img: product.imageUrl || all,
        zone: product.zone,
      },
      qty
    );

    if (!added) {
      toast.error("Location changed. Cart cleared. Please add items again.");
      setModalVisible(false);
      return;
    }

    setModalVisible(false);
    toast.success("Added to cart");
  };

  const handleLocationSelect = (coords) => {
    const scope = (localStorage.getItem("userEmail") || "guest").trim().toLowerCase();
    const currentAddress =
      localStorage.getItem(`userAddress:${scope}`) ||
      localStorage.getItem("userAddress");

    localStorage.setItem("userLat", coords.lat);
    localStorage.setItem("userLng", coords.lng);
    localStorage.setItem("userCoords", JSON.stringify(coords));
    localStorage.setItem(`userCoords:${scope}`, JSON.stringify(coords));
    if (currentAddress) {
      localStorage.setItem("userAddress", currentAddress);
      localStorage.setItem(`userAddress:${scope}`, currentAddress);
    }
    clearCart();
    localStorage.removeItem("cartZone");
    localStorage.removeItem("userZone");
    setCoords({ lat: coords.lat, lng: coords.lng });
    toast.success("Location updated");
    setShowLocationPopup(false);
  };

  const decodedCategory = decodeURIComponent(categoryName);
  const supportWhatsappUrl = supportPhoneDigits
    ? `https://api.whatsapp.com/send?phone=${supportPhoneDigits}&text=${encodeURIComponent(
        `Hi, I need help with medicines in ${decodedCategory} category.`
      )}`
    : "";

  return (
    <div className="web-home">
      <LocationPopup
        visible={showLocationPopup}
        onClose={() => setShowLocationPopup(false)}
        onSelect={handleLocationSelect}
      />

      {/* HEADER */}
      <header className="web-header">
        <div className="header-inner">
          <div className="logo">💊 <span>Medss</span></div>

          <div className="header-actions">
            <button className="btn ghost" onClick={() => navigate("/user/home")}>
              Home
            </button>
            <button className="btn ghost" onClick={() => navigate("/user/orders")}>
              My Orders
            </button>
            <button className="btn ghost" onClick={() => navigate("/user/profile")}>
              Profile
            </button>
            <button className="btn primary" onClick={() => navigate("/user/cart")}>
              Cart
            </button>
            <button
              className="btn danger"
              onClick={() => {
                [
                  "token",
                  "role",
                  "cart",
                  "cartZone",
                  "userZone",
                  "userEmail",
                  "userName",
                  "userArea",
                  "userAddress",
                  "userCoords",
                  "userLat",
                  "userLng",
                ].forEach((key) => localStorage.removeItem(key));
                navigate("/");
              }}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <AddressBar />

      {/* BACK BUTTON */}
      <section className="container" style={{ marginTop: "20px" }}>
        <div className="category-action-row" style={{ marginBottom: "20px" }}>
          <button
            className="btn back-home-btn"
            onClick={() => navigate("/user/home")}
          >
            &larr; Back to Home
          </button>

          {supportWhatsappUrl ? (
            <a
              href={supportWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn support-btn"
            >
              Help & Support
            </a>
          ) : null}
        </div>
      </section>

      {/* MEDICINES */}
      <main className="container">
        <h2>{decodedCategory} Medicines</h2>

        {loading ? (
          <p>Loading medicines...</p>
        ) : medicines.length === 0 ? (
          <p style={{ textAlign: "center", padding: "40px" }}>
            No medicines found in this category.
          </p>
        ) : (
          <div className="medicine-grid">
            {medicines.map((med) => (
              <article
                className="medicine-card"
                key={med._id}
              >
                <img src={med.imageUrl || all} alt={med.name} />

                <h3>{med.name}</h3>

                <p className="med-category">{med.category}</p>

                {/* DESCRIPTION */}
                <p className="med-description">
                  {med.description && med.description.trim() !== ""
                    ? med.description
                    : "No description available"}
                </p>

                <div className="med-meta">
                  <span>₹{med.price}</span>
                  <span className={med.quantity > 0 ? "in" : "out"}>
                    {med.quantity > 0 ? "In Stock" : "Out of Stock"}
                  </span>
                </div>

                <button
                  className="btn primary"
                  disabled={med.quantity <= 0}
                  onClick={() => handleOrderClick(med)}
                >
                  Order Now
                </button>
              </article>
            ))}
          </div>
        )}
      </main>

      <AddToCartModal
        visible={modalVisible}
        product={activeProduct}
        onClose={() => setModalVisible(false)}
        onAdd={handleModalAdd}
      />
    </div>
  );
}


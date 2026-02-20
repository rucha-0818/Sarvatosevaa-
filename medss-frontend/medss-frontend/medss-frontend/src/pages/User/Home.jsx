// src/pages/User/Home.jsx
import React, { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "react-toastify";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Home.css";

import AddressBar from "../../components/AddressBar";
import LocationPopup from "../../components/LocationPopup";
import { useCart } from "../../context/CartContext";

import all from "../../assets/all.jpg";

const FALLBACK_AD_BANNERS = [
  
];

export default function Home() {
  const navigate = useNavigate();
  const { addItem, clearCart } = useCart();

  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [randomMedicines, setRandomMedicines] = useState([]);
  const [adBanners, setAdBanners] = useState(FALLBACK_AD_BANNERS);

  const [uploading, setUploading] = useState(false);
  const [showLocationPopup, setShowLocationPopup] = useState(false);
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // ================= LOCATION =================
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

  // ================= FETCH MEDICINES =================
  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          toast.error("Please login again");
          navigate("/");
          return;
        }

        const lat = coords.lat;
        const lng = coords.lng;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          setCoords({ lat: 20.5937, lng: 78.9629 });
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

        console.log("📊 Medicines fetched from API:", {
          totalCount: data.length,
          firstTwo: data.slice(0, 2).map(m => ({
            _id: m._id,
            medicineId: m.medicineId,
            inventoryId: m.inventoryId,
            name: m.name,
            category: m.category,
            price: m.price,
            quantity: m.quantity,
          })),
        });
        
        // Log any items with Unknown names
        const unknownItems = data.filter(m => !m.name || m.name === "Unknown" || m.name.includes("Unknown"));
        if (unknownItems.length > 0) {
          console.warn(`⚠️ ${unknownItems.length} medicines with unknown names:`, unknownItems);
        }
        
        // Extract unique categories safely
        const uniqueCategories = [
          ...new Set(data.map((m) => m.category || "General")),
        ];

        setMedicines(data);
        setCategories(uniqueCategories);
        setRandomMedicines(
          [...data]
            .sort(() => Math.random() - 0.5)
            .slice(0, Math.min(10, data.length))
        );

        const fetchedZone = data[0]?.zone;
        if (fetchedZone) {
          localStorage.setItem("userZone", fetchedZone);
          localStorage.setItem("cartZone", fetchedZone);
        }
      } catch (err) {
        console.error("Medicine fetch error:", err);
        toast.error("Failed to load medicines");
      }
    };

    fetchMedicines();
  }, [navigate, coords.lat, coords.lng]);

  // ================= FETCH DAILY AD BANNERS =================
  useEffect(() => {
    const fetchAdBanners = async () => {
      try {
        const res = await axios.get("http://localhost:5000/api/ad-banners?count=3");
        const data = Array.isArray(res.data?.banners) ? res.data.banners : [];
        if (data.length > 0) {
          setAdBanners(data);
        }
      } catch (err) {
        console.error("Ad banner fetch error:", err);
      }
    };

    fetchAdBanners();
  }, []);

  // ================= PRESCRIPTION UPLOAD =================
  const handleFileUpload = useCallback(
    async (e) => {
      const file = e.target.files[0];
      if (!file || uploading) return;

      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      const contactNumber =
        localStorage.getItem("userContact") ||
        localStorage.getItem("userPhone") ||
        "";
      formData.append("contactNumber", contactNumber);

      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error();

        await axios.post(
          "http://localhost:5000/api/prescriptions/upload",
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );
        toast.success("Prescription uploaded");
      } catch (err) {
        console.error("Upload error:", err);
        toast.error("Upload failed");
      }

      setUploading(false);
      e.target.value = "";
    },
    [uploading]
  );

  // ================= CART =================
  const handleQuickOrder = (product) => {
    if (!product?._id) {
      toast.error("Invalid product data");
      return;
    }

    if (Number(product.quantity) <= 0) {
      toast.error("Item is out of stock");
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
      1
    );

    if (!added) {
      toast.error("Location changed. Cart cleared. Please add items again.");
      return;
    }

    toast.success("Added to cart");
    navigate("/user/cart");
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

      {/* UPLOAD */}
      <div className="upload-section">
        <h3>Upload Prescription</h3>
        <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
          <button
            className="btn ghost"
            type="button"
            disabled={uploading}
            onClick={() => galleryInputRef.current?.click()}
          >
            Upload File
          </button>
          <button
            className="btn primary"
            type="button"
            disabled={uploading}
            onClick={() => cameraInputRef.current?.click()}
          >
            Open Camera
          </button>
        </div>
        <input
          ref={galleryInputRef}
          type="file"
          accept=".pdf,image/*"
          disabled={uploading}
          onChange={handleFileUpload}
          style={{ display: "none" }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          disabled={uploading}
          onChange={handleFileUpload}
          style={{ display: "none" }}
        />
      </div>

      {/* SHOP BY CATEGORY */}
      <section className="container">
        <h2>Shop by Category</h2>
        <div className="category-grid">
          {categories.map((cat, index) => (
            <div
              key={`${cat}-${index}`}
              className="category-card"
              onClick={() => navigate(`/user/category/${encodeURIComponent(cat)}`)}
              style={{ cursor: "pointer" }}
            >
              <img src={all} alt={cat} />
              <p>{cat}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container ads-banner-section">
        <div className="ads-banner-grid">
          {adBanners.map((banner, index) => (
            <article
              key={banner.id || `${banner.title}-${index}`}
              className="ads-banner-card"
            >
              <p className="ads-banner-tag">{banner.tag || "Special Offer"}</p>
              <h3>{banner.title || "Today's offer"}</h3>
              <p>{banner.description || "Check out new deals on Medss."}</p>
              {banner.ctaText && banner.ctaLink ? (
                <a
                  href={banner.ctaLink}
                  className="ads-banner-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {banner.ctaText}
                </a>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section className="container medicine-section">
        <h2>Medicines</h2>
        {randomMedicines.length === 0 ? (
          <p>No medicines available right now.</p>
        ) : (
          <div className="medicine-grid">
            {randomMedicines.map((med, index) => (
              <div
                key={med.inventoryId || med._id || `${med.name}-${index}`}
                className="medicine-card"
              >
                <div className="medicine-media">
                  <img src={med.imageUrl || all} alt={med.name || "Medicine"} />
                </div>
                <div className="medicine-body">
                  <h3 className="med-title">{med.name || "Unknown Medicine"}</h3>
                  <p className="med-desc">{med.description || "No description available."}</p>
                  <div className="med-meta">
                    <span>₹{med.price ?? 0}</span>
                    <span>{med.category || "General"}</span>
                  </div>
                  <div className="card-actions">
                    <button
                      className="btn primary med-shop-btn"
                      onClick={() => handleQuickOrder(med)}
                      disabled={Number(med.quantity) <= 0}
                    >
                      {Number(med.quantity) > 0 ? "Order Now" : "Out of Stock"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="container dietician-support-section">
        <h2>Dietician Support</h2>
        <p className="dietician-support-text">Coming soon.</p>
      </section>
    </div>
  );
}


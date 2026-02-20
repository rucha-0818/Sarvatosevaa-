import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AddAddressPopup from "./AddAddressPopup";

export default function AddressPage() {
  const [popupOpen, setPopupOpen] = useState(false);
  const navigate = useNavigate();

  const handleSave = (addressObj) => {
    // 1. Validate object structure
    if (!addressObj?.fullAddress || !addressObj?.lat || !addressObj?.lng) {
      toast.error("Invalid address. Please select from the dropdown.");
      return;
    }

    // 2. Save selected address as current location in shared keys
    const coords = { lat: addressObj.lat, lng: addressObj.lng };
    const scope = (localStorage.getItem("userEmail") || "guest").trim().toLowerCase();
    localStorage.setItem("userAddress", addressObj.fullAddress);
    localStorage.setItem("userCoords", JSON.stringify(coords));
    localStorage.setItem("userLat", String(addressObj.lat));
    localStorage.setItem("userLng", String(addressObj.lng));
    localStorage.setItem(`userAddress:${scope}`, addressObj.fullAddress);
    localStorage.setItem(`userCoords:${scope}`, JSON.stringify(coords));

    toast.success("Address saved successfully");

    // 3. Navigate to checkout
    setPopupOpen(false);
    setTimeout(() => navigate("/user/checkout"), 500); 
  };

  return (
    <div style={{ maxWidth: 420, margin: "100px auto", padding: 20, textAlign: 'center' }}>
      <h2>Delivery Address</h2>
      <p style={{ color: '#666' }}>Please select your delivery location to see available payment methods.</p>

      <button
        onClick={() => setPopupOpen(true)}
        style={{
          width: "100%",
          padding: 15,
          background: "#2563eb",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          cursor: "pointer",
          fontSize: '1rem',
          fontWeight: 'bold'
        }}
      >
        Add / Change Address
      </button>

      <AddAddressPopup
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}

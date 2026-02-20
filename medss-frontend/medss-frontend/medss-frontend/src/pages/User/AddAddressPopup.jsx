import React, { useEffect, useState } from "react";
import "./AddAddressPopup.css";

const getUserScope = () =>
  (localStorage.getItem("userEmail") || "guest").trim().toLowerCase();

const scopedKey = (base) => `${base}:${getUserScope()}`;

export default function AddAddressPopup({ open, onClose, onSave }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!query) {
      setSuggestions([]);
      return;
    }

    if (!window.google?.maps?.places) {
      return;
    }

    const service = new window.google.maps.places.AutocompleteService();
    service.getPlacePredictions({ input: query }, (predictions) => {
      setSuggestions(predictions || []);
    });
  }, [query]);

  const handleSelectSuggestion = (place) => {
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ placeId: place.place_id }, (results) => {
      if (!results?.[0]) {
        setError("Unable to fetch address details");
        return;
      }

      const result = results[0];
      const lat = result.geometry.location.lat();
      const lng = result.geometry.location.lng();

      let area = "General";
      for (const component of result.address_components) {
        if (
          component.types.includes("sublocality") ||
          component.types.includes("sublocality_level_1") ||
          component.types.includes("locality")
        ) {
          area = component.long_name;
          break;
        }
      }

      const addressObj = {
        fullAddress: result.formatted_address,
        area,
        lat,
        lng,
      };

      setSelectedAddress(addressObj);
      setQuery(addressObj.fullAddress);
      setSuggestions([]);
      setError("");
    });
  };

  const handleSave = () => {
    if (!selectedAddress?.fullAddress || !selectedAddress?.lat || !selectedAddress?.lng) {
      setError("Please select a valid address from suggestions");
      return;
    }

    const coords = { lat: selectedAddress.lat, lng: selectedAddress.lng };
    const addressText = selectedAddress.fullAddress;

    localStorage.setItem("userAddress", addressText);
    localStorage.setItem("userCoords", JSON.stringify(coords));
    localStorage.setItem("userLat", String(selectedAddress.lat));
    localStorage.setItem("userLng", String(selectedAddress.lng));
    localStorage.setItem("userArea", selectedAddress.area);

    localStorage.setItem(scopedKey("userAddress"), addressText);
    localStorage.setItem(scopedKey("userCoords"), JSON.stringify(coords));

    const entry = {
      coords,
      address: addressText,
      area: selectedAddress.area,
    };

    const scopedSavedKey = scopedKey("savedAddresses");
    const saved = JSON.parse(localStorage.getItem(scopedSavedKey) || "[]");
    const nextSaved = [entry, ...saved.filter((item) => item.address !== entry.address)];
    localStorage.setItem(scopedSavedKey, JSON.stringify(nextSaved.slice(0, 10)));
    localStorage.setItem("savedAddresses", JSON.stringify(nextSaved.slice(0, 10)));

    const scopedRecentKey = scopedKey("recentLocations");
    const recent = JSON.parse(localStorage.getItem(scopedRecentKey) || "[]");
    const nextRecent = [entry, ...recent.filter((item) => item.address !== entry.address)];
    localStorage.setItem(scopedRecentKey, JSON.stringify(nextRecent.slice(0, 5)));
    localStorage.setItem("recentLocations", JSON.stringify(nextRecent.slice(0, 5)));

    onSave(selectedAddress);
    setQuery("");
    setSelectedAddress(null);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="address-overlay">
      <div className="address-box">
        <div className="address-header">
          <h3>Add Delivery Address</h3>
          <button className="close-btn" onClick={onClose} type="button">
            ✕
          </button>
        </div>

        <input
          className="address-input"
          placeholder="Type your area, landmark, or house name..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedAddress(null);
            setError("");
          }}
          autoFocus
        />

        {error && (
          <p style={{ color: "red", fontSize: "0.85rem", marginTop: "5px" }}>{error}</p>
        )}

        {suggestions.length > 0 && (
          <div className="suggestions-list">
            {suggestions.map((s) => (
              <div
                key={s.place_id}
                className="suggestion-item"
                onClick={() => handleSelectSuggestion(s)}
              >
                <span className="pin-icon">📍</span> {s.description}
              </div>
            ))}
          </div>
        )}

        <button
          className="save-btn"
          onClick={handleSave}
          disabled={!selectedAddress}
          style={{
            marginTop: "20px",
            backgroundColor: selectedAddress ? "#2563eb" : "#ccc",
            color: "#fff",
            padding: "12px",
            border: "none",
            borderRadius: "6px",
            width: "100%",
            fontWeight: "bold",
            cursor: selectedAddress ? "pointer" : "not-allowed",
          }}
        >
          Confirm Delivery Location
        </button>
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from "react";
import "./ManualLocationPopup.css";

const MAP_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export default function ManualLocationSearch({ open, onClose, onSelect }) {
  const autoCompleteRef = useRef(null);
  const inputRef = useRef(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;

    loadGooglePlaces().then(() => {
      const autocomplete = new window.google.maps.places.Autocomplete(
        inputRef.current,
        {
          types: ["geocode"],
          componentRestrictions: { country: "in" },
        }
      );

      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();

        if (!place.geometry) return;

        const coords = {
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng(),
        };

        onSelect(coords, place.formatted_address);
      });

      setLoading(false);
    });
  }, [open]);

  const loadGooglePlaces = () => {
    return new Promise((resolve, reject) => {
      if (window.google && window.google.maps) return resolve();

      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${MAP_KEY}&libraries=places`;
      script.async = true;

      script.onload = resolve;
      script.onerror = reject;

      document.head.appendChild(script);
    });
  };

  if (!open) return null;

  return (
    <div className="manual-overlay">
      <div className="manual-box">
        <div className="manual-header">
          <h3>Enter Location</h3>
          <button onClick={onClose}>✖</button>
        </div>

        <input
          ref={inputRef}
          type="text"
          className="manual-input"
          placeholder="Search your location…"
        />

        {loading && <p className="manual-loading">Loading…</p>}
      </div>
    </div>
  );
}

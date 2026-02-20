import React, { useEffect, useRef, useState } from "react";
import "./LocationPopup.css";

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export default function LocationPopup({ visible, onClose, onSelect }) {
  const mapRef = useRef(null);
  const mapObj = useRef(null);
  const markerRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const DEFAULT_LAT = 20.5937;
  const DEFAULT_LNG = 78.9629;

  // ------------------------------
  // Load Google Maps Script
  // ------------------------------
  const loadMaps = () => {
    return new Promise((resolve) => {
      if (window.google && window.google.maps) return resolve();

      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_API_KEY}`;
      script.async = true;
      script.onload = resolve;
      document.body.appendChild(script);
    });
  };

  // ------------------------------
  // Initialize map (default: India)
  // ------------------------------
  const initMap = (lat = DEFAULT_LAT, lng = DEFAULT_LNG) => {
    mapObj.current = new google.maps.Map(mapRef.current, {
      center: { lat, lng },
      zoom: 15,
      disableDefaultUI: true,
    });

    markerRef.current = new google.maps.Marker({
      position: { lat, lng },
      map: mapObj.current,
      draggable: true,
    });
  };

  // ------------------------------
  // Show map when popup visible
  // ------------------------------
  useEffect(() => {
    if (!visible) return;

    loadMaps().then(() => {
      const savedLat = Number(localStorage.getItem("userLat"));
      const savedLng = Number(localStorage.getItem("userLng"));

      if (savedLat && savedLng) initMap(savedLat, savedLng);
      else initMap();
    });
  }, [visible]);

  // ------------------------------
  // Enable Device Location
  // ------------------------------
 
  const handleEnableLocation = () => {
  if (!navigator.geolocation) {
    alert("Geolocation not supported");
    return;
  }

  setLoading(true);

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      setLoading(false);
      const { latitude, longitude } = pos.coords;

      mapObj.current.setCenter({ lat: latitude, lng: longitude });
      markerRef.current.setPosition({ lat: latitude, lng: longitude });

      // ✅ Save real location
      localStorage.setItem("userLat", latitude);
      localStorage.setItem("userLng", longitude);

      onSelect({ lat: latitude, lng: longitude });
      onClose();
    },
    (err) => {
      setLoading(false);
      alert("Please enable location permission from browser settings.");
      console.log(err);
    },
    { enableHighAccuracy: true }
  );
};

  // ------------------------------
  // Select manually (draggable pin)
  // ------------------------------
  const handleManualSelect = () => {
    const pos = markerRef.current.getPosition();
    const lat = pos.lat();
    const lng = pos.lng();

    const isDefault =
      Math.abs(lat - DEFAULT_LAT) < 0.0001 &&
      Math.abs(lng - DEFAULT_LNG) < 0.0001;
    const isZeroZero = Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001;
    if (isDefault || isZeroZero) {
      alert("Please pick a location on the map.");
      return;
    }

    onSelect({ lat, lng });
    onClose();
  };

  if (!visible) return null;

  return (
    <div className="loc-popup-overlay">
      <div className="loc-popup-card">
        <h2 className="loc-title">Location permission not enabled</h2>
        <p className="loc-sub">Enable your location for better delivery experience</p>

        {/* Map Area */}
        <div ref={mapRef} className="loc-map-box"></div>

        <button className="loc-btn green" onClick={handleEnableLocation}>
          {loading ? "Getting location..." : "Enable device location"}
        </button>

        <button className="loc-btn outline" onClick={handleManualSelect}>
          Select location manually
        </button>

        <button className="loc-close" onClick={onClose}>✖</button>
      </div>
    </div>
  );
}

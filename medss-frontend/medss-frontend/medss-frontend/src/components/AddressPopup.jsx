import React, { useEffect, useRef, useState } from "react";
import "./AddressPopup.css";

/**
 * AddressPopup (robust)
 * - Dynamically loads Google Maps JS if needed
 * - Waits for window.google to be available before init
 * - Shows friendly error if script fails
 *
 * Props:
 *  - open: boolean
 *  - onClose: fn()
 *  - onSave: fn({ lat, lng }, address)
 */

const MAP_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "YOUR_GOOGLE_MAPS_API_KEY";

function loadGoogleMapsScript(key) {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));

    // already loaded
    if (window.google && window.google.maps) {
      return resolve(window.google);
    }

    // If a script is already being added by another instance, wait for it
    const existing = document.getElementById("gmaps-script");
    if (existing) {
      existing.addEventListener("load", () => {
        if (window.google && window.google.maps) resolve(window.google);
        else reject(new Error("Google script loaded but window.google missing"));
      });
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Maps script")));
      return;
    }

    const script = document.createElement("script");
    script.id = "gmaps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&libraries=places`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (window.google && window.google.maps) resolve(window.google);
      else reject(new Error("Google Maps loaded but window.google missing"));
    };
    script.onerror = () => reject(new Error("Failed to load Google Maps script"));

    document.head.appendChild(script);
  });
}

export default function AddressPopup({ open, onClose, onSave }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const marker = useRef(null);

  const [coords, setCoords] = useState(null);
  const [address, setAddress] = useState("Fetching location...");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // initialize: when popup opens, ensure maps script loaded and create map
  useEffect(() => {
    if (!open) return;

    setError("");
    setLoading(true);

    // Try to get browser geolocation first
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const initial = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(initial);

        try {
          // load script (if not loaded)
          await loadGoogleMapsScript(MAP_KEY);
          initMap(initial);
          reverseGeocode(initial);
        } catch (err) {
          console.error("Maps script error:", err);
          setError("Failed to load Google Maps. Please check your API key and network.");
          setLoading(false);
        }
      },
      async (err) => {
        console.warn("Geolocation failed:", err);
        // fallback: still attempt to load map centered on a default location
        try {
          await loadGoogleMapsScript(MAP_KEY);
          // Change line 92 in AddressPopup.jsx
const defaultPos = { lat: 16.69, lng: 74.24 }; // Default to Kolhapur instead of Nagpur
// India center fallback
          setCoords(defaultPos);
          initMap(defaultPos);
          setAddress("Location permission not granted");
        } catch (e) {
          console.error("Maps script error (fallback):", e);
          setError("Failed to load Google Maps. Please check your API key and network.");
        } finally {
          setLoading(false);
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
    );

    // cleanup when closing
    return () => {
      // remove listeners if needed (marker events are GC'd with marker)
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // initialize the google map + draggable marker
  const initMap = (position) => {
    if (!window.google || !window.google.maps) {
      setError("Google Maps is not available.");
      setLoading(false);
      return;
    }

    // create map if not present
    mapInstance.current = new window.google.maps.Map(mapRef.current, {
      center: position,
      zoom: 16,
      disableDefaultUI: true,
    });

    marker.current = new window.google.maps.Marker({
      position,
      map: mapInstance.current,
      draggable: true,
    });

    // open marker drag listener
    marker.current.addListener("dragend", () => {
      const p = marker.current.getPosition();
      const newCoords = { lat: p.lat(), lng: p.lng() };
      setCoords(newCoords);
      reverseGeocode(newCoords);
    });

    setLoading(false);
  };

  // reverse geocode (uses BigDataCloud free reverse geocode; replace if you prefer)
  const reverseGeocode = async ({ lat, lng }) => {
    setAddress("Updating address...");
    try {
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
      );
      const data = await res.json();
      const full = `${data.locality || data.principalSubdivision || ""}${
        data.city ? ", " + data.city : ""
      }${data.principalSubdivision ? ", " + data.principalSubdivision : ""}`.replace(/^,|,,/g, "").trim();

      setAddress(full || "Unknown location");
    } catch (err) {
      console.warn("Reverse geocode failed", err);
      setAddress("Unable to fetch address");
    }
  };

  // Save button handler
const handleSave = () => {
  if (!coords) return;
  
  localStorage.setItem("userCoords", JSON.stringify(coords));
  localStorage.setItem("userAddress", address);
  
  // ADD THESE TWO LINES to sync with your checkout state
  localStorage.setItem("userLat", coords.lat);
  localStorage.setItem("userLng", coords.lng);

  if (typeof onSave === "function") onSave(coords, address);
};


  if (!open) return null;

  return (
    <div className="addr-overlay">
      <div className="addr-sheet">
        <div className="sheet-header">
          <h3>Select Delivery Location</h3>
          <button className="close-btn" onClick={onClose}>✖</button>
        </div>

        {error ? (
          <div style={{ padding: 12, color: "crimson", marginBottom: 12 }}>{error}</div>
        ) : null}

        <div className="map-box">
          {/* map container */}
          <div ref={mapRef} className="map-container" />
        </div>

        <div className="addr-box">
          <p><b>Selected Location</b></p>
          <p className="addr-text">{loading ? "Loading..." : address}</p>
        </div>

        <button className="save-btn" onClick={handleSave}>
          Save & Continue
        </button>
      </div>
    </div>
  );
}

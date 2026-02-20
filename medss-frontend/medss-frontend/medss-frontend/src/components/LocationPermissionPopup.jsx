import React from "react";
import "./LocationPermissionPopup.css";

export default function LocationPermissionPopup({ open, onEnable, onManual }) {
  if (!open) return null;

  return (
    <div className="lp-overlay">
      <div className="lp-box">

        {/* Blinkit-style icon */}
        <div className="lp-icon">
          <span role="img" aria-label="gps">🎯</span>
        </div>

        <h2 className="lp-title">Location permission not enabled</h2>

        <p className="lp-sub">
          Enable your location permission for a better delivery experience
        </p>

        <button className="lp-enable" onClick={onEnable}>
          ⚡ Enable device location
        </button>

        <button className="lp-manual" onClick={onManual}>
          🔍 Enter location manually
        </button>

      </div>
    </div>
  );
}

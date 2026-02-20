import React from "react";
import "./OutOfServiceModal.css";

export default function OutOfServiceModal({
  open,
  onClose,
  whatsappUrl,
}) {
  if (!open) return null;

  return (
    <div className="oos-overlay">
      <div className="oos-box">
        <h3>Service not available in your area</h3>

        <p>
          We’re expanding rapidly 🚀  
          Meanwhile, you can place your order directly on WhatsApp.
        </p>

        <div className="oos-actions">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="whatsapp-btn"
          >
            👉 Order via WhatsApp
          </a>

          <button className="cancel-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

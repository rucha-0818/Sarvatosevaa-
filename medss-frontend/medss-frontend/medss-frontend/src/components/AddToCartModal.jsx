// src/components/AddToCartModal.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AddToCartModal.css";

export default function AddToCartModal({ visible, onClose, product, onAdd }) {
  const [qty, setQty] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    if (visible) setQty(1);
  }, [visible]);

  if (!visible || !product) return null;

  return (
    <div className="actm-backdrop">
      <div className="actm-modal">
        <button className="actm-close" onClick={onClose}>✕</button>

        <div className="actm-body">
          <div style={{ display: "flex", gap: 12 }}>
            <img
              src={product.img}
              alt={product.name}
              style={{ width: 80, height: 80, borderRadius: 8 }}
            />

            <div>
              <h3 style={{ margin: 0 }}>{product.name}</h3>
              <p style={{ margin: "6px 0" }}>₹{product.price}</p>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
                <span style={{ minWidth: 30, textAlign: "center" }}>{qty}</span>
                <button onClick={() => setQty(q => q + 1)}>+</button>
              </div>
            </div>
          </div>

          {/* ✅ CORRECT ACTION BUTTONS */}
          <div
            style={{
              marginTop: 20,
              display: "flex",
              gap: 10,
              justifyContent: "flex-end",
            }}
          >
            {/* ADD TO CART */}
            <button
              className="btn primary"
              onClick={() => {
                onAdd(product, qty);
                onClose();
              }}
            >
              Add to Cart
            </button>

            {/* CONTINUE SHOPPING */}
            <button className="btn primary" onClick={onClose}>
              Continue Shopping
            </button>

            {/* OPTIONAL: GO TO CART */}
            <button
              className="btn primary"
              onClick={() => {
                onAdd(product, qty);
                navigate("/user/cart");
              }}
            >
              Go to Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

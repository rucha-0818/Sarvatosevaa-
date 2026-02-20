// src/pages/User/CartPage.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { toast } from "react-toastify";

/* =============================
   CONFIG (INDUSTRY STANDARD)
============================= */
const HANDLING_FEE = 3;
const TAX_RATE = 0.05;

/* Delivery charge slabs */
const getDeliveryCharge = (subtotal) => {
  if (subtotal < 10) return 40;
  if (subtotal < 30) return 40;
  if (subtotal < 100) return 25;
  if (subtotal < 300) return 15;
  return 0;
};

/* Peak hour logic */
const isPeakHour = () => {
  const hour = new Date().getHours();
  return (hour >= 7 && hour <= 10) || (hour >= 18 && hour <= 22);
};

export default function CartPage() {
  const { cart, increment, decrement, removeItem, subtotal } = useCart();
  const navigate = useNavigate();

  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // ✅ LAST ORDER ID (for invoice)
  const lastOrderId = localStorage.getItem("lastOrderId");

  /* =============================
     CALCULATIONS
  ============================= */
  const deliveryCharge = getDeliveryCharge(subtotal);
  const peakSurcharge = isPeakHour() ? 5 : 0;
  const taxAmount = subtotal * TAX_RATE;

  const grossTotal =
    subtotal + deliveryCharge + HANDLING_FEE + peakSurcharge + taxAmount;

  const finalTotal = Math.max(grossTotal - discount, 0);

  /* =============================
     COUPON HANDLER
  ============================= */
  const applyCoupon = () => {
    if (!coupon) return toast.error("Enter a coupon code");

    if (coupon === "FREESHIP") {
      setDiscount(deliveryCharge);
      setAppliedCoupon("FREESHIP");
      toast.success("Free delivery applied");
    } else if (coupon === "MEDFREE") {
      setDiscount(deliveryCharge + peakSurcharge);
      setAppliedCoupon("MEDFREE");
      toast.success("Free delivery + peak charges waived");
    } else {
      setDiscount(0);
      setAppliedCoupon(null);
      toast.error("Invalid coupon code");
    }
  };

  return (
    <div style={{ padding: 20, maxWidth: 900, margin: "0 auto" }}>
      <h2>Your Cart</h2>

      {/* EMPTY CART */}
      {cart.length === 0 && (
        <div>
          <p>Your cart is empty.</p>
          <button className="btn primary" onClick={() => navigate("/user/home")}>
            Continue Shopping
          </button>
        </div>
      )}

      {/* CART ITEMS */}
      {cart.map((item) => (
        <div
          key={item._id}
          style={{
            display: "flex",
            gap: 16,
            alignItems: "center",
            marginBottom: 16,
            borderBottom: "1px solid #eee",
            paddingBottom: 16,
          }}
        >
          <img
            src={item.img}
            alt={item.name}
            style={{ width: 80, height: 80, borderRadius: 8 }}
          />

          <div style={{ flex: 1 }}>
            <h4>{item.name}</h4>
            <p>₹{item.price}</p>

            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => decrement(item._id)}>-</button>
              <div>{item.qty}</div>
              <button onClick={() => increment(item._id)}>+</button>

              <button className="btn danger" onClick={() => removeItem(item._id)}>
                Remove
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* PRICE BREAKDOWN */}
      {cart.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <div>
            <div>Subtotal: ₹{subtotal.toFixed(2)}</div>
            <div>Delivery: ₹{deliveryCharge.toFixed(2)}</div>
            <div>Handling: ₹{HANDLING_FEE.toFixed(2)}</div>
            {peakSurcharge > 0 && <div>Peak Hour: ₹{peakSurcharge}</div>}
            <div>Tax: ₹{taxAmount.toFixed(2)}</div>

            <div style={{ fontSize: 18, marginTop: 10 }}>
              <b>Total: ₹{finalTotal.toFixed(2)}</b>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button className="btn primary" onClick={() => navigate("/user/home")}>
              Continue Shopping
            </button>

            <button
              className="btn primary"
              onClick={() => navigate("/user/checkout")}
            >
              Proceed to Checkout
            </button>
          </div>

          {/* 🧾 INVOICE BUTTON */}
          <div style={{ marginTop: 16 }}>
            <button
              className="btn secondary"
              disabled={!lastOrderId}
              onClick={() => {
                if (!lastOrderId) {
                  toast.info("Invoice available after placing an order");
                  return;
                }
                navigate(`/user/invoice/${lastOrderId}`);
              }}
            >
              🧾 View Invoice
            </button>

            {!lastOrderId && (
              <p style={{ fontSize: 12, color: "#777", marginTop: 4 }}>
                Invoice will be available after checkout
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

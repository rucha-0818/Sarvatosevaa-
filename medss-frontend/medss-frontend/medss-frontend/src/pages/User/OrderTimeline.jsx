// src/pages/User/OrderTimeline.jsx
import React from "react";
import "./orderTracking.css";

const steps = [
  { key: "PLACED", label: "Order Placed" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "PACKED", label: "Packed" },
  { key: "PICKED", label: "Picked up" },
  { key: "OUT_FOR_DELIVERY", label: "On the way" },
  { key: "DELIVERED", label: "Delivered" },
];

export default function OrderTimeline({ currentStatus = "PLACED" }) {
  const idx = steps.findIndex((s) => s.key === currentStatus);
  const currentIndex = idx === -1 ? 0 : idx;
  return (
    <div className="timeline-wrap">
      {steps.map((s, i) => {
        const active = i <= currentIndex;
        return (
          <div className="timeline-step" key={s.key}>
            <div className={`circle ${active ? "active" : ""}`} />
            <div className={`label ${active ? "active" : ""}`}>{s.label}</div>
            {i < steps.length - 1 && (
              <div className={`bar ${i < currentIndex ? "filled" : ""}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

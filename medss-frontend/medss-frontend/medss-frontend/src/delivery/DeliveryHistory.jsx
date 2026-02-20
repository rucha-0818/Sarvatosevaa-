import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./delivery1.css";

export default function DeliveryOrderHistory() {
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();

  const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("deliveryToken")}`,
  });

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/api/delivery/history",
          { headers: headers() }
        );
        setHistory(res.data.history);
      } catch (err) {
        console.error("Failed to load history", err);
      }
    };
    loadHistory();
  }, []);

  return (
    <div className="dd-container">
      {/* BACK TO DASHBOARD */}
      <button
        className="dd-back-btn"
        onClick={() => navigate("/delivery/dashboard")}
        style={{
          padding: "10px 18px",
          background: "#007bff",
          color: "white",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          marginBottom: "15px",
        }}
      >
        ⬅ Back to Dashboard
      </button>

      <h2>Order History</h2>

      {history.length === 0 ? (
        <p>No delivered or rejected orders</p>
      ) : (
        history.map((o) => (
          <div key={o._id} className="dd-order-card">
            <h3>Order #{o._id.slice(-6)}</h3>

            <p>
              <b>User:</b> {o.userName}
            </p>

            <p>
              <b>Order Time:</b>{" "}
              {o.createdAt
                ? new Date(o.createdAt).toLocaleString()
                : "—"}
            </p>

            {o.deliveryTimeline?.deliveredAt && (
              <p>
                <b>Delivered At:</b>{" "}
                {new Date(
                  o.deliveryTimeline.deliveredAt
                ).toLocaleString()}
              </p>
            )}

            <p>
              <b>Items Delivered:</b> {o.items?.length || 0}
            </p>

            <ul style={{ marginLeft: "18px" }}>
              {o.items?.map((item, index) => (
                <li key={index}>
                  {item.name} × {item.quantity}
                </li>
              ))}
            </ul>

            <p>
              <b>Total:</b> ₹{o.totalAmount}
            </p>

            <p>
              <b>Status:</b>{" "}
              <span
                style={{
                  color:
                    o.deliveryStatus === "DELIVERED"
                      ? "green"
                      : "red",
                  fontWeight: "bold",
                }}
              >
                {o.deliveryStatus}
              </span>
            </p>
          </div>
        ))
      )}
    </div>
  );
}

// ✅ File: src/pages/User/MyOrders.jsx
import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";
import "react-toastify/dist/ReactToastify.css";
import "./MyOrders.css";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();

  const userEmail = localStorage.getItem("userEmail");
  const userArea = (localStorage.getItem("userArea") || "")
  .trim()
  .toLowerCase();


  useEffect(() => {
    if (!userEmail) {
      window.location.href = "/user/login";
      return;
    }

    // ✅ Fetch Orders + Prescriptions
    axios
      .get(
        `http://localhost:5000/api/user/orders/all/${encodeURIComponent(
          userEmail
        )}`
      )
      .then((res) => {
        setOrders(res.data.orders || []);
        setPrescriptions(res.data.prescriptions || []);
      })
      .catch(() =>
        toast.error("Failed to fetch orders. Please try again.")
      );

    // 🔌 Socket setup
    const socket = io("http://localhost:5000", {
      query: {
        area: userArea || null,
        email: userEmail.toLowerCase(),
      },
      transports: ["websocket"],
    });

    socket.on("updateOrder", (updatedOrder) => {
      if (
        updatedOrder.userEmail?.toLowerCase() ===
        userEmail.toLowerCase()
      ) {
        setOrders((prev) => {
          const exists = prev.some((o) => o._id === updatedOrder._id);
          return exists
            ? prev.map((o) =>
                o._id === updatedOrder._id ? updatedOrder : o
              )
            : [updatedOrder, ...prev];
        });

        if (updatedOrder.status === "Accepted")
          toast.success("💊 Order accepted");
        if (updatedOrder.status === "Rejected")
          toast.error("❌ Order rejected");
        if (updatedOrder.status === "Completed")
          toast.success("✅ Order delivered");
      }
    });

    return () => socket.disconnect();
  }, [userEmail, userArea]);

  useEffect(() => {
    if (location.hash === "#prescriptions") {
      const el = document.getElementById("prescription-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [location.hash]);

  return (
    <div className="orders-page">
      <ToastContainer position="top-right" autoClose={4000} theme="colored" />

      {/* HEADER */}
      <header className="orders-header">
        <h1>📦 My Orders</h1>
        <div className="orders-actions">
          <button onClick={() => navigate("/user/home")}>🏠 Home</button>
          <button
            onClick={() => {
              [
                "token",
                "role",
                "cart",
                "cartZone",
                "userZone",
                "userEmail",
                "userName",
                "userArea",
                "userAddress",
                "userCoords",
                "userLat",
                "userLng",
              ].forEach((key) => localStorage.removeItem(key));
              navigate("/user/login");
            }}
          >
            🚪 Logout
          </button>
        </div>
      </header>

      {/* ================= ORDERS ================= */}
      {orders.length === 0 ? (
        <p className="no-orders">🕊 No orders found.</p>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <div key={order._id} className="order-card">
              <div className="order-top">
                <h3>🧾 Order ID: {order._id.slice(-6)}</h3>
                <span className={`status-badge ${order.status.toLowerCase()}`}>
                  {order.status}
                </span>
              </div>

              <div className="order-details">
                <p>
                  <b>Total:</b> ₹{order.totalAmount}
                </p>
                <p>
                  <b>Address:</b> {order.address}
                </p>
                <p>
                  <b>Payment:</b> {order.paymentMode}
                </p>
              </div>

              <div className="order-items">
                <h4>🛍 Items</h4>
                <ul>
                  {order.items.map((item, i) => (
                    <li key={i}>
                      {item.name} — ₹{item.price} × {item.quantity}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="order-date">
                📅 {new Date(order.createdAt).toLocaleString()}
              </p>

              {/* ✅ INVOICE BUTTON */}
              <div className="order-actions">
                <button
                  className="btn secondary"
                  onClick={() =>
                    navigate(`/user/invoice/${order._id}`)
                  }
                >
                  🧾 View Invoice
                </button>

                {order.deliveryStatus === "OUT_FOR_DELIVERY" && (
                  <button
                    className="btn primary"
                    onClick={() =>
                      navigate(`/user/track/${order._id}`)
                    }
                  >
                    🚚 Track Order
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= PRESCRIPTIONS ================= */}
      <section id="prescription-section" className="prescription-section">
        <h2>📄 My Prescriptions</h2>

        {prescriptions.length === 0 ? (
          <p>🕊 No prescriptions uploaded.</p>
        ) : (
          prescriptions.map((p) => (
            <div key={p._id} className="prescription-card">
              <p>
                <b>{p.userName}</b> ({p.userEmail})
              </p>
              <p>
                Uploaded:{" "}
                {new Date(p.uploadedAt).toLocaleString()}
              </p>
              <a
                href={`http://localhost:5000${p.fileUrl}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                🔗 View / Download Prescription
              </a>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

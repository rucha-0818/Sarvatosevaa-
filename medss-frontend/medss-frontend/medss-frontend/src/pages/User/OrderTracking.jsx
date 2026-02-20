// src/pages/User/OrderTracking.jsx
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";
import OrderTimeline from "./OrderTimeline";
import "./orderTracking.css";

const SERVER = import.meta.env.VITE_API_SERVER || "http://localhost:5000";

export default function OrderTracking() {
  // Use the `orderId` route param set in App routes
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [eta, setEta] = useState("");
  const [statusText, setStatusText] = useState("");

  const mapRef = useRef(null);
  const mapObj = useRef(null);
  const userMarker = useRef(null);
  const riderMarker = useRef(null);
  const routePolyline = useRef(null);
  const socketRef = useRef(null);

  const userLocation = useRef(null);
  const lastRiderPos = useRef(null);

  /* ---------- Fetch Order ---------- */
  useEffect(() => {
    if (!orderId || orderId === "undefined") return;

    const fetchOrder = async () => {
      try {
        const res = await axios.get(
          `${SERVER}/api/user/orders/${orderId}`,
          { withCredentials: true }
        );

        const o = res.data.order;

        setOrder(o);
        setStatusText(o.deliveryStatus || o.status);

        if (o?.location?.lat && o?.location?.lng) {
          userLocation.current = {
            lat: Number(o.location.lat),
            lng: Number(o.location.lng),
          };
        }
      } catch (err) {
        console.error(
          "Order fetch failed:",
          err.response?.data?.message || err.message
        );
      }
    };

    fetchOrder();
  }, [orderId]);

  /* ---------- Socket ---------- */
  useEffect(() => {
    if (!orderId || orderId === "undefined") return;

    socketRef.current = io(SERVER);

    socketRef.current.on("connect", () => {
      socketRef.current.emit("joinOrderRoom", orderId);
    });

    socketRef.current.on("riderLocation", (data) => {
      if (data.orderId !== orderId) return;
      updateRiderOnMap(data.lat, data.lng);

      if (userLocation.current) {
        computeETA(
          { lat: data.lat, lng: data.lng },
          userLocation.current
        );
      }
    });

    socketRef.current.on("updateOrder", (updated) => {
      if (updated._id === orderId) {
        setOrder(updated);
        setStatusText(updated.deliveryStatus || updated.status);
      }
    });

    return () => socketRef.current.disconnect();
  }, [orderId]);

  /* ---------- Compute ETA ---------- */
  const computeETA = async (from, to) => {
    try {
      const res = await axios.get(`${SERVER}/api/maps/distancematrix`, {
        params: {
          origins: `${from.lat},${from.lng}`,
          destinations: `${to.lat},${to.lng}`,
        },
      });

      const el = res.data?.rows?.[0]?.elements?.[0];
      if (el?.duration) {
        setEta(el.duration.text);
      }
    } catch (error) {
      console.warn("ETA calculation failed");
    }
  };

  /* ---------- Placeholder (map logic assumed elsewhere) ---------- */
  const updateRiderOnMap = () => {
    // keep your existing map logic here
  };

  if (!order) return <div className="track-loading">Loading…</div>;

  return (
    <div className="track-container">
      {/* HEADER */}
      <div className="track-header">
        <div>
          <h2>Order is on the way</h2>
          <div className="track-sub">
            {order.items?.length} items · ₹{order.totalAmount}
          </div>
        </div>
        <div className="eta-box">
          <div className="eta-main">
            {eta ? `Arriving in ${eta}` : "Calculating ETA…"}
          </div>
          <div className="status-text">{statusText}</div>
        </div>
      </div>

      {/* MAP */}
      <div className="map-wrap">
        <div ref={mapRef} style={{ height: 420 }} />
      </div>

      {/* INVOICE */}
      <div className="invoice-action">
        <button
          className="invoice-btn"
          onClick={() => navigate(`/user/invoice/${orderId}`)}
        >
          🧾 View Invoice
        </button>
      </div>

      {/* DETAILS */}
      <div className="track-bottom">
        <OrderTimeline currentStatus={order.deliveryStatus || order.status} />

        <div className="rider-card">
          <img
            src="/avatar-placeholder.png"
            alt="delivery partner"
            className="rider-avatar"
          />
          <div className="rider-meta">
            <div className="rider-name">
              {order.deliveryBoy?.name || "Delivery Partner"}
            </div>
            <div className="rider-role">Live on route</div>
          </div>
        </div>
      </div>
    </div>
  );
}

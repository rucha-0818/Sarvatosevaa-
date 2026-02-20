// DeliveryDashboard.jsx (FULL & FINAL)
import React, { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import "./delivery.css";

import {
  initDeliverySocket,
  startLocationTracking,
  stopLocationTracking,
} from "../delivery/deliveryLocationEmitter";

export default function DeliveryDashboard() {
  const navigate = useNavigate();
  const [deliveryBoy, setDeliveryBoy] = useState(null);
  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState([]);

  const API = "http://localhost:5000";

  /* ----------------------------
      LOAD DELIVERY PROFILE
  ----------------------------- */
  useEffect(() => {
    const token = localStorage.getItem("deliveryToken");
    const data = localStorage.getItem("deliveryData");

    if (!token || !data) {
      navigate("/delivery/login");
      return;
    }

    const profile = JSON.parse(data);
    setDeliveryBoy(profile);

    // Init GPS streaming socket
    initDeliverySocket(API, token);

    setLoading(false);
  }, []);

  const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("deliveryToken")}`,
  });

  /* ----------------------------
      FETCH ORDERS
  ----------------------------- */
 const fetchOrders = async () => {
  try {
    const res = await axios.get(
      `${API}/api/delivery-boys/orders`,
      { headers: headers() }
    );
    const list = Array.isArray(res.data.orders) ? res.data.orders : [];
    setOrders(list.filter((o) => o.deliveryStatus !== "UNASSIGNED"));
    setRequests(
      list
        .filter((o) => o.deliveryStatus === "UNASSIGNED")
        .map((o) => ({
          orderId: o._id,
          userName: o.userName,
          address: o.address,
          totalAmount: o.totalAmount,
        }))
    );
  } catch (err) {
    toast.error("Failed to fetch orders");
  }
};


  /* ---------------------------------------------------
     ⭐ NEW: NAVIGATION FUNCTION  
  --------------------------------------------------- */
const navigateToUser = (order) => {
  // If live coordinates exist (correct field: location)
  if (order.location?.lat && order.location?.lng) {
    const { lat, lng } = order.location;

    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
      "_blank"
    );
    return;
  }

  // Fallback → Use address
  const encoded = encodeURIComponent(order.address);
  window.open(
    `https://www.google.com/maps/search/?api=1&query=${encoded}`,
    "_blank"
  );
};

  /* ----------------------------
      SOCKET LISTENERS
  ----------------------------- */
  useEffect(() => {
    const token = localStorage.getItem("deliveryToken");

    if (!deliveryBoy || !token) return;

    fetchOrders();

    const socket = io(API, {
      auth: { token },
      query: {
        area: deliveryBoy.area,
        role: "delivery",
      },
      transports: ["websocket"],
    });

    socket.on("connect", () => {
      console.log("Delivery socket connected:", socket.id);
      socket.emit("joinDeliveryRoom", deliveryBoy.area);
    });

    socket.on("new-delivery-request", (payload) => {
      toast.info(`📦 New Delivery Request: Order #${payload.orderId.slice(-6)}`);

      setRequests((prev) =>
        prev.some((r) => r.orderId === payload.orderId)
          ? prev
          : [...prev, payload]
      );
    });

    socket.on("updateOrder", fetchOrders);

    return () => socket.disconnect();
  }, [deliveryBoy]);

  /* ----------------------------
      UPDATE ORDER STATUS
  ----------------------------- */
  const updateStatus = async (orderId, action) => {
    setBusy((p) => [...p, orderId]);

    const MAP = {
      accept: "accept",
      reject: "reject",
      picked: "picked",
      out: "out",
      delivered: "delivered",
    };

    try {
      const res = await axios.post(
        `${API}/api/delivery-boys/order/${MAP[action]}`,


        { orderId },
        { headers: headers() }
      );

      toast.success(res.data.message);

      if (action === "picked")
        startLocationTracking(orderId, deliveryBoy._id);

      if (action === "delivered") {
        stopLocationTracking();
        await axios.post(
          `${API}/api/wallet/order-delivered`,
          { orderId },
          { headers: headers() }
        );
      }

      if (["accept", "reject"].includes(action)) {
        setRequests((prev) =>
          prev.filter((r) => r.orderId !== orderId)
        );
      }

      fetchOrders();
    } catch {
      toast.error("Failed to update");
    } finally {
      setBusy((p) => p.filter((id) => id !== orderId));
    }
  };

  if (loading) return <div>Loading...</div>;

  /* ----------------------------
      UI
  ----------------------------- */
  return (
    <div className="dd-container">
      <div className="dd-header">
        <h1>Delivery Dashboard</h1>
        <button
          className="dd-logout"
          onClick={() => {
            stopLocationTracking();
            localStorage.clear();
            navigate("/delivery/login");
          }}
        >
          Logout
        </button>
      </div>

      <div className="dd-nav">
        <button onClick={() => navigate("/delivery/history")}>
          Order History
        </button>
        <button onClick={() => navigate("/delivery/profile")}>Profile</button>
        <button onClick={() => navigate("/delivery/wallet")}>Wallet</button>
      </div>

      <div className="dd-profile">
        <div className="dd-avatar">{deliveryBoy.name[0]}</div>
        <div>
          <p><b>Name:</b> {deliveryBoy.name}</p>
          <p><b>Phone:</b> {deliveryBoy.phone}</p>
          <p><b>Area:</b> {deliveryBoy.area}</p>
        </div>
      </div>

      <h2>New Delivery Requests</h2>
      {requests.length === 0 ? (
        <p>No new delivery requests</p>
      ) : (
        requests.map((r) => (
          <div key={r.orderId} className="dd-order-card">
            <h3>Order #{r.orderId.slice(-6)}</h3>
            <p><b>User:</b> {r.userName}</p>
            <p><b>Address:</b> {r.address}</p>
            <p><b>Total:</b> ₹{r.totalAmount}</p>

            <button disabled={busy.includes(r.orderId)}
              onClick={() => updateStatus(r.orderId, "accept")}>
              Accept
            </button>

            <button disabled={busy.includes(r.orderId)}
              onClick={() => updateStatus(r.orderId, "reject")}>
              Reject
            </button>
          </div>
        ))
      )}

      <h2>Assigned Orders</h2>
      {orders.length === 0 ? (
        <div>No active orders</div>
      ) : (
        orders.map((o) => (
          <div key={o._id} className="dd-order-card">
            <h3>Order #{o._id.slice(-6)}</h3>
            <p><b>User:</b> {o.userName}</p>
            <p><b>Address:</b> {o.address}</p>
            <p><b>Total:</b> ₹{o.totalAmount}</p>

            {/* Existing Track Button */}
            <button
              className="dd-track-btn"
              onClick={() => navigate(`/delivery/track/${o._id}`)}
            >
              📍 Track User Location
            </button>

            {/* ⭐ NEW NAVIGATE BUTTON */}
            <button
              className="dd-nav-btn"
              onClick={() => navigateToUser(o)}
              style={{ marginLeft: "10px", background: "#1a73e8", color: "white" }}
            >
              🧭 Navigate
            </button>

            <div className="dd-actions">
              {o.deliveryStatus === "ACCEPTED" && (
                <button
                  disabled={busy.includes(o._id)}
                  onClick={() => updateStatus(o._id, "picked")}
                >
                  Mark Picked
                </button>
              )}

              {o.deliveryStatus === "PICKED" && (
                <button
                  disabled={busy.includes(o._id)}
                  onClick={() => updateStatus(o._id, "out")}
                >
                  Out for Delivery
                </button>
              )}

              {o.deliveryStatus === "OUT_FOR_DELIVERY" && (
                <button
                  disabled={busy.includes(o._id)}
                  onClick={() => updateStatus(o._id, "delivered")}
                >
                  Delivered
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

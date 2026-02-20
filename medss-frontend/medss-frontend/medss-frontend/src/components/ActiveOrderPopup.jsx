import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useNavigate, useLocation } from "react-router-dom";

const ACTIVE_STATUSES = ["Pending", "Accepted"];
const ACTIVE_DELIVERY_STATUSES = ["ACCEPTED", "PICKED", "OUT_FOR_DELIVERY"];
const CLOSED_STATUSES = ["Delivered", "Cancelled", "Rejected"];
const CLOSED_DELIVERY_STATUSES = ["DELIVERED", "CANCELLED", "FAILED", "RETURNED"];

export default function ActiveOrderPopup() {
  const navigate = useNavigate();
  const location = useLocation();
  const hideOnPage =
    location.pathname.startsWith("/user/track") ||
    location.pathname.startsWith("/user/invoice");

  const [email] = useState(() => localStorage.getItem("userEmail"));
  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    if (!email) return;

    let socket;

    const loadOrders = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/user/orders/active/${email}`);
        if (!res.ok) throw new Error("Server error or route not found");

        const data = await res.json();
        const ordersArray = Array.isArray(data.orders) ? data.orders : [];

        const activeOrders = ordersArray
          .filter((order) => {
            const orderStatus = String(order?.status || "");
            const deliveryStatus = String(order?.deliveryStatus || "");

            if (CLOSED_STATUSES.includes(orderStatus)) return false;
            if (CLOSED_DELIVERY_STATUSES.includes(deliveryStatus)) return false;

            return (
              ACTIVE_STATUSES.includes(orderStatus) ||
              ACTIVE_DELIVERY_STATUSES.includes(deliveryStatus)
            );
          })
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

        setActiveOrder(activeOrders[0] || null);
      } catch (err) {
        console.error("Failed to load active orders", err);
        setActiveOrder(null);
      }
    };

    loadOrders();

    socket = io("http://localhost:5000", {
      query: { email },
      transports: ["websocket"],
    });

    socket.on("updateOrder", (order) => {
      if (!order || order.userEmail !== email) return;

      const orderStatus = String(order.status || "");
      const deliveryStatus = String(order.deliveryStatus || "");
      const stillActive =
        !CLOSED_STATUSES.includes(orderStatus) &&
        !CLOSED_DELIVERY_STATUSES.includes(deliveryStatus) &&
        (ACTIVE_STATUSES.includes(orderStatus) ||
          ACTIVE_DELIVERY_STATUSES.includes(deliveryStatus));

      setActiveOrder(stillActive ? order : null);
    });

    return () => {
      if (socket) socket.disconnect();
    };
  }, [email]);

  if (hideOnPage || !activeOrder) return null;

  return (
    <div style={styles.popup} onClick={() => navigate(`/user/track/${activeOrder._id}`)}>
      <div>
        <b>Order is on the way</b>
        <p style={{ margin: 0 }}>Tap to track your delivery partner</p>
      </div>

      <button
        style={styles.btn}
        onClick={(e) => {
          e.stopPropagation();
          navigate(`/user/track/${activeOrder._id}`);
        }}
      >
        Track
      </button>
    </div>
  );
}

const styles = {
  popup: {
    position: "fixed",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    width: "90%",
    maxWidth: "900px",
    background: "#fff",
    padding: "15px 20px",
    borderRadius: "12px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 9999,
    cursor: "pointer",
    border: "2px solid #1a73e8",
  },
  btn: {
    background: "#1a73e8",
    border: "none",
    color: "white",
    padding: "8px 16px",
    borderRadius: "6px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: 600,
  },
};

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { toast, ToastContainer } from "react-toastify";

/* ---------------- TOKEN DECODER ---------------- */
const decodeToken = (token) => {
  try {
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
};

const formatDateTime = (value) => {
  if (!value) return "N/A";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleString();
};

export default function PharmacistDashboard() {
  const [availableOrders, setAvailableOrders] = useState([]);
  const [activeOrders, setActiveOrders] = useState([]);
  const [orderHistory, setOrderHistory] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("pharmacistToken") || localStorage.getItem("token");
  const decoded = decodeToken(token);
  const pharmacistId = decoded?.id;

  /* 🔑 ZONE IDENTIFICATION */
  const zone = decoded?.zone?.toUpperCase()?.trim();


  /* ---------------- FETCH ORDERS ---------------- */
 const fetchOrders = useCallback(async () => {
  const currentToken = localStorage.getItem("pharmacistToken") || localStorage.getItem("token");
  if (!currentToken) {
    console.error("Token is missing, cannot fetch orders."); // Added log
    setLoading(false);
    return;
  }

  try {
    const res = await axios.get(
      "http://localhost:5000/api/pharmacist/orders",
      {
        headers: { Authorization: `Bearer ${currentToken}` },
      }
    );
    const rawAvailable = Array.isArray(res.data.availableOrders) ? res.data.availableOrders : [];
    const rawActive = Array.isArray(res.data.activeOrders) ? res.data.activeOrders : [];

    // Keep UI firm even if backend sends mixed buckets due race/timing.
    const promotedToActive = rawAvailable.filter((o) =>
      ["Accepted", "Processing"].includes(String(o?.status || ""))
    );

    const activeMap = new Map(
      [...rawActive, ...promotedToActive].map((o) => [o._id, o])
    );
    const normalizedActive = Array.from(activeMap.values())
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));

    const activeIds = new Set(normalizedActive.map((o) => o._id));
    const normalizedAvailable = rawAvailable.filter((o) => {
      const status = String(o?.status || "");
      const samePharmacist =
        o?.pharmacistId &&
        String(o.pharmacistId) === String(pharmacistId || "");
      return (
        !activeIds.has(o._id) &&
        ["Placed", "Pending"].includes(status) &&
        !samePharmacist
      );
    });

    setAvailableOrders(normalizedAvailable);
    setActiveOrders(normalizedActive);
    setOrderHistory(res.data.orderHistory || []);
    setPrescriptions(res.data.prescriptions || []);
  } catch (err) {
    console.error("Order fetch failed:", err);
    toast.error("Failed to load orders");
  } finally {
    setLoading(false);
  }
}, [pharmacistId]);


  /* ---------------- SOCKET CONNECTION ---------------- */
  useEffect(() => {
    if (!token || !zone) return;

    fetchOrders();

    const socket = io("http://localhost:5000", {
      auth: { token },
      transports: ["websocket"],
      reconnection: true,
    });

    socket.on("connect", () => {
      console.log(`🟢 Connected to Zone: ${zone}`);
    });

    socket.on("newOrder", (order) => {
      setAvailableOrders((prev) => [order, ...prev]);
      toast.success(`New order from ${order.area}!`);
    });

    socket.on("updateOrder", () => {
      fetchOrders();
    });

    socket.on("newPrescriptionUploaded", () => {
      fetchOrders();
      toast.info("New prescription uploaded in your zone");
    });

    return () => {
      socket.disconnect();
    };
  }, [token, zone, fetchOrders]);

  /* ---------------- ORDER ACTION ---------------- */
  const handleOrderAction = async (orderId, action) => {
  const status = action === "accept" ? "Accepted" : "Rejected";
  const currentToken = localStorage.getItem("pharmacistToken") || localStorage.getItem("token");

  if (!currentToken) { // Added log
    console.error("Token is missing, cannot update order.");
    toast.error("You are not authorized to perform this action.");
    return;
  }

  try {
    const selectedOrder = availableOrders.find((o) => o._id === orderId);

    await axios.put(
  `http://localhost:5000/api/pharmacist/orders/${orderId}`,

      { status },
      {
        headers: {
          Authorization: `Bearer ${currentToken}`,
        },
      }
    );

    toast.success(`Order ${status} successfully`);

    // Immediate UI move: accepted orders should appear below "My Active Orders"
    if (selectedOrder) {
      setAvailableOrders((prev) => prev.filter((o) => o._id !== orderId));

      if (action === "accept") {
        setActiveOrders((prev) => [
          { ...selectedOrder, status: "Accepted" },
          ...prev,
        ]);
      }
    }

    fetchOrders();
  } catch (err) {
    console.error("Order update failed:", err);
    toast.error("Failed to update order");
  }
};

  /* ---------------- UI ---------------- */
  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <ToastContainer />

      <header style={{ borderBottom: "2px solid #eee", marginBottom: "20px" }}>
        <h1>Pharmacist Dashboard</h1>
        <p>
          Logged in Zone:{" "}
          <strong>{zone?.toUpperCase() || "Checking..."}</strong>
        </p>
      </header>

      {loading ? (
        <div>Loading Orders...</div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "20px",
          }}
        >
          {/* AVAILABLE ORDERS */}
          <section style={sectionStyle}>
            <h2 style={{ color: "#2196F3" }}>🆕 Available Orders</h2>

            {availableOrders.length === 0 ? (
              <p>No new orders in {zone}.</p>
            ) : (
              availableOrders.map((order) => (
                <div key={order._id} style={cardStyle}>
                  <strong>{order.userName || "Customer"}</strong>

                  <p>
                    <strong>Address:</strong>{" "}
                    {order.address || order.area || "Not provided"}
                  </p>

                  <div>
                    <strong>Items:</strong>
                    <ul style={{ paddingLeft: "18px" }}>
                      {order.items?.length ? (
                        order.items.map((item, idx) => (
                          <li key={idx}>
                            {item.name} × {item.quantity}
                          </li>
                        ))
                      ) : (
                        <li>No item details</li>
                      )}
                    </ul>
                  </div>

                  <p>
                    <strong>Amount:</strong> ₹{order.totalAmount}
                  </p>
                  <p>
                    <strong>Created:</strong> {formatDateTime(order.createdAt)}
                  </p>

                  <div style={{ display: "flex", gap: "10px" }}>
                    <button
                      onClick={() =>
                        handleOrderAction(order._id, "accept")
                      }
                      style={acceptBtn}
                    >
                      Accept
                    </button>
                    <button
                      onClick={() =>
                        handleOrderAction(order._id, "reject")
                      }
                      style={rejectBtn}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>

          {/* ACTIVE ORDERS */}
          <section style={activeSectionStyle}>
            <h2 style={{ color: "#4caf50" }}>⏳ My Active Orders</h2>

            {activeOrders.length === 0 ? (
              <p>You have no active orders currently.</p>
            ) : (
              activeOrders.map((order) => (
                <div
                  key={order._id}
                  style={{
                    ...cardStyle,
                    borderLeft: "5px solid #4caf50",
                  }}
                >
                  <p>
                    <strong>Order #{order._id.slice(-6)}</strong>
                    <br />
                    Status:{" "}
                    <span style={{ fontWeight: "bold", color: "#2e7d32" }}>
                      {order.status}
                    </span>
                  </p>

                  <p>
                    <strong>Address:</strong>{" "}
                    {order.address || "Not provided"}
                  </p>
                  <p>
                    <strong>Created:</strong> {formatDateTime(order.createdAt)}
                  </p>
                  <p>
                    <strong>Updated:</strong> {formatDateTime(order.updatedAt)}
                  </p>

                  <div>
                    <strong>Items:</strong>
                    <ul style={{ paddingLeft: "18px" }}>
                      {order.items?.length ? (
                        order.items.map((item, idx) => (
                          <li key={idx}>
                            {item.name} × {item.quantity}
                          </li>
                        ))
                      ) : (
                        <li>No item details</li>
                      )}
                    </ul>
                  </div>
                </div>
              ))
            )}

            <div style={{ marginTop: "20px" }}>
              <h2 style={{ color: "#6a1b9a" }}>Prescriptions In My Zone</h2>
              {prescriptions.length === 0 ? (
                <p>No prescriptions found for {zone}.</p>
              ) : (
                prescriptions.map((p) => (
                  <div key={p._id} style={cardStyle}>
                    <p>
                      <strong>User:</strong> {p.userName || "Unknown"} ({p.userEmail || "N/A"})
                    </p>
                    <p>
                      <strong>Contact:</strong> {p.contactNumber || "N/A"}
                    </p>
                    <p>
                      <strong>Zone:</strong> {p.zone || p.area || "N/A"}
                    </p>
                    <p>
                      <strong>Uploaded:</strong>{" "}
                      {p.uploadedAt ? new Date(p.uploadedAt).toLocaleString() : "N/A"}
                    </p>
                    <a
                      href={`http://localhost:5000${p.fileUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Prescription
                    </a>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/* ---------------- STYLES ---------------- */
const sectionStyle = {
  background: "#f9f9f9",
  padding: "15px",
  borderRadius: "8px",
};

const activeSectionStyle = {
  background: "#e3f2fd",
  padding: "15px",
  borderRadius: "8px",
};

const cardStyle = {
  background: "#fff",
  padding: "15px",
  marginBottom: "15px",
  borderRadius: "6px",
  boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
};

const acceptBtn = {
  background: "#4CAF50",
  color: "white",
  border: "none",
  padding: "8px 15px",
  cursor: "pointer",
  borderRadius: "4px",
};

const rejectBtn = {
  background: "#f44336",
  color: "white",
  border: "none",
  padding: "8px 15px",
  cursor: "pointer",
  borderRadius: "4px",
};

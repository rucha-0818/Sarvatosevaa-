import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();
  const token = localStorage.getItem("adminToken");

  useEffect(() => {
    if (!token) {
      navigate("/admin/login");
      return;
    }

    const loadOrders = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/api/admin/orders",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setOrders(res.data.orders || []);
      } catch (err) {
        console.error("Failed to load admin orders", err);
      }
    };

    loadOrders();
  }, [navigate, token]);

  return (
    <div className="admin-dashboard">
      <h2>📦 All Orders</h2>

      {orders.length === 0 ? (
        <p>No orders found.</p>
      ) : (
        orders.map((o) => {
          const items = Array.isArray(o.items) ? o.items : [];
          const totalItems = items.reduce(
            (sum, item) => sum + item.quantity,
            0
          );

          return (
            <div key={o._id} className="log-card log-order">
              <h3>Order #{o._id.slice(-6)}</h3>

              <p><b>Customer:</b> {o.userName}</p>

              <p><b>Items ({totalItems}):</b></p>

              <ul>
                {items.map((item, idx) => (
                  <li key={idx}>
                    {item.name} × {item.quantity}
                  </li>
                ))}
              </ul>

              <p><b>Total:</b> ₹{o.totalAmount}</p>

              <p>
                <b>Status:</b> {o.deliveryStatus} / {o.status}
              </p>

              {o.deliveryBoy && (
                <p>
                  <b>Delivery Boy:</b> {o.deliveryBoy.name}
                </p>
              )}

              <p className="log-time">
                {new Date(o.createdAt).toLocaleString()}
              </p>
            </div>
          );
        })
      )}
    </div>
  );
}

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./delivery1.css";

export default function DeliveryProfile() {
  const [deliveryBoy, setDeliveryBoy] = useState(null);
  const [delivered, setDelivered] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [hoursWorked, setHoursWorked] = useState("0.00");

  const navigate = useNavigate();

  const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("deliveryToken")}`,
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/api/delivery/profile",
          { headers: headers() }
        );
        setDeliveryBoy(res.data.deliveryBoy);
      } catch (err) {
        console.error("Profile load failed", err);
      }
    };

    const loadOrderStats = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/api/delivery/history",
          { headers: headers() }
        );

        const history = res.data.history || [];
        setDelivered(
          history.filter(o => o.deliveryStatus === "DELIVERED").length
        );
        setRejected(
          history.filter(o => o.deliveryStatus === "REJECTED").length
        );
      } catch (err) {
        console.error("Failed to load order stats", err);
      }
    };

    const loadWorkStats = async () => {
      try {
        const res = await axios.get(
          "http://localhost:5000/api/delivery/work-stats",
          { headers: headers() }
        );
        setHoursWorked(res.data.hoursWorked);
      } catch (err) {
        console.error("Failed to load work stats", err);
      }
    };

    loadProfile();
    loadOrderStats();
    loadWorkStats();
  }, []);

  const handleLogout = async () => {
    try {
      // 🔴 END REAL WORK SESSION
      await axios.post(
        "http://localhost:5000/api/delivery/end-session",
        {},
        { headers: headers() }
      );
    } catch (err) {
      console.error("Failed to end work session", err);
    } finally {
      localStorage.clear();
      navigate("/delivery/login");
    }
  };

  if (!deliveryBoy) return <div>Loading profile...</div>;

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

      <h2>My Profile</h2>

      {/* PROFILE CARD */}
      <div className="dd-profile">
        <div className="dd-avatar">
          {deliveryBoy.name?.[0]?.toUpperCase()}
        </div>
        <div>
          <p><b>Name:</b> {deliveryBoy.name}</p>
          <p><b>Phone:</b> {deliveryBoy.phone}</p>
          <p><b>Area:</b> {deliveryBoy.area}</p>
        </div>
      </div>

      {/* REAL STATS */}
      <div style={{ marginTop: "15px", fontSize: "18px" }}>
        <p><b>Delivered Orders:</b> {delivered}</p>
        <p><b>Rejected Orders:</b> {rejected}</p>
        <p><b>Hours Worked:</b> {hoursWorked} hrs</p>
      </div>

      {/* LOGOUT */}
      <button
        onClick={handleLogout}
        style={{
          marginTop: "20px",
          padding: "10px 20px",
          background: "#ff4d4d",
          color: "#fff",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
        }}
      >
        Logout
      </button>
    </div>
  );
}

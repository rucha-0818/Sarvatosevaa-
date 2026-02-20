import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AdminTables.css";

export default function AdminDeliveryBoys() {
  const API = "http://localhost:5000/api/admin";
  const navigate = useNavigate();

  const [boys, setBoys] = useState([]);
  const [selectedBoy, setSelectedBoy] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Load all delivery boys
  useEffect(() => {
    const fetchBoys = async () => {
      try {
        const res = await axios.get(`${API}/delivery-boys`);
        setBoys(res.data);
      } catch (err) {
        console.error("Failed to load delivery boys:", err);
      }
    };
    fetchBoys();
  }, []);

  // Load logs for selected delivery boy
  const loadLogs = async (id) => {
    setSelectedBoy(id);
    setLoadingLogs(true);
    setLogs([]);

    try {
      const res = await axios.get(`${API}/delivery-boys/logs/${id}`);
      setLogs(res.data);
    } catch (err) {
      console.error("Log error:", err);
    } finally {
      setLoadingLogs(false);
    }
  };

  return (
    <div className="admin-container">
      {/* 🔙 BACK BUTTON */}
      <button
        className="back-btn"
        onClick={() => navigate("/admin")}
      >
        ⬅ Back to Admin Dashboard
      </button>

      <h2>Delivery Boys Management</h2>

      {/* Delivery Boy Table */}
      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Area</th>
            <th>Activity Logs</th>
          </tr>
        </thead>

        <tbody>
          {boys.map((b) => (
            <tr key={b._id}>
              <td>{b.name || "-"}</td>
              <td>{b.email || "-"}</td>
              <td>{b.phone || "-"}</td>
              <td>{b.area || "-"}</td>
              <td>
                <button
                  className="view-btn"
                  onClick={() => loadLogs(b._id)}
                >
                  📄 View Logs
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Logs Panel */}
      {selectedBoy && (
        <div className="logs-section">
          <h3>Delivery Boy Activity Logs</h3>

          {loadingLogs ? (
            <p>Loading logs...</p>
          ) : logs.length === 0 ? (
            <p>No logs found.</p>
          ) : (
            logs.map((log) => (
              <div key={log._id} className="log-item">
                <strong>{log.action}</strong>
                <p>{log.details}</p>
                <small>
                  {new Date(log.timestamp).toLocaleString()}
                </small>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

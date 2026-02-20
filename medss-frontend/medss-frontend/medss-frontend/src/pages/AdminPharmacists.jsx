import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AdminTables.css";

export default function AdminPharmacists() {
  const API = "http://localhost:5000/api/admin";
  const navigate = useNavigate();

  const [pharmacists, setPharmacists] = useState([]);
  const [selectedPharmacist, setSelectedPharmacist] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Load all pharmacists
  useEffect(() => {
    const fetchPharmacists = async () => {
      try {
        const res = await axios.get(`${API}/pharmacists`);
        setPharmacists(res.data);
      } catch (err) {
        console.error("Failed to load pharmacists:", err);
      }
    };
    fetchPharmacists();
  }, []);

  // Load logs for selected pharmacist
  const loadLogs = async (id) => {
    setSelectedPharmacist(id);
    setLoadingLogs(true);
    setLogs([]);

    try {
      const res = await axios.get(`${API}/pharmacists/logs/${id}`);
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

      <h2>Pharmacists Management</h2>

      {/* Pharmacists Table */}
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
          {pharmacists.map((p) => (
            <tr key={p._id}>
              <td>{p.name || "-"}</td>
              <td>{p.email || "-"}</td>
              <td>{p.phone || "-"}</td>
              <td>{p.area || "-"}</td>
              <td>
                <button
                  className="view-btn"
                  onClick={() => loadLogs(p._id)}
                >
                  📄 View Logs
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Logs Panel */}
      {selectedPharmacist && (
        <div className="logs-section">
          <h3>Pharmacist Activity Logs</h3>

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

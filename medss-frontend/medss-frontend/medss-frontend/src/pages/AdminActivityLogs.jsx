// ✅ File: src/pages/AdminActivityLogs.jsx
import React, { useState, useEffect } from "react";
import { db, auth } from "../firebaseConfig";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { LogOut, Search, Activity, Download } from "lucide-react";
import axios from "axios";
import "./AdminActivityLogs.css";

export default function AdminActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  /* ---------------------------------------------------------------------- */
  /* 🧩 FIREBASE ACTIVITY LOGS                                               */
  /* ---------------------------------------------------------------------- */
  useEffect(() => {
    const q = query(collection(db, "activityLogs"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setLogs(logData);
      setFilteredLogs(logData);
    });
    return () => unsubscribe();
  }, []);

  /* ---------------------------------------------------------------------- */
  /* 🧩 PRESCRIPTIONS FETCH (from backend MongoDB)                           */
  /* ---------------------------------------------------------------------- */
  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/prescriptions/admin/all");
      setPrescriptions(res.data || []);
    } catch (err) {
      console.error("❌ Failed to fetch prescriptions:", err);
    }
  };

  /* ---------------------------------------------------------------------- */
  /* 🧩 SEARCH FILTER                                                        */
  /* ---------------------------------------------------------------------- */
  useEffect(() => {
    const filtered = logs.filter(
      (log) =>
        log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.pharmacistName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.details?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.area?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredLogs(filtered);
  }, [searchTerm, logs]);

  /* ---------------------------------------------------------------------- */
  /* 🧩 HANDLERS                                                             */
  /* ---------------------------------------------------------------------- */
  const handleLogout = () => {
    auth.signOut();
    navigate("/");
  };

  const handleDownloadCSV = () => {
    if (filteredLogs.length === 0) return alert("No data to export.");

    const headers = ["Pharmacist Name", "Action", "Details", "Timestamp", "Area"];
    const rows = filteredLogs.map((log) => [
      log.pharmacistName || "Unknown Pharmacist",
      log.action || "N/A",
      log.details || "-",
      log.timestamp
        ? new Date(log.timestamp.seconds * 1000).toLocaleString()
        : "-",
      log.area || "-",
    ]);
    const csvContent = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Admin_Activity_Logs.csv";
    link.click();
  };

  /* ---------------------------------------------------------------------- */
  /* 🧩 UI RENDERING                                                         */
  /* ---------------------------------------------------------------------- */
  return (
    <div className="admin-logs-container">
      {/* Header */}
      <header className="admin-header">
        <h1>🩺 Admin Activity Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={18} /> Logout
        </button>
      </header>

      {/* Search + Download */}
      <div className="admin-controls">
        <div className="search-bar">
          <Search size={18} />
          <input
            type="text"
            placeholder="🔍 Search pharmacist, details, or area..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <button className="download-btn" onClick={handleDownloadCSV}>
          <Download size={18} /> Download CSV
        </button>
      </div>

      {/* Logs List */}
      <div className="logs-list">
        {filteredLogs.length === 0 ? (
          <p>No activity found.</p>
        ) : (
          filteredLogs.map((log) => (
            <div className="log-card" key={log.id}>
              <div className="log-top">
                <Activity size={16} />
                <strong>{log.action || "No Action"}</strong>
              </div>
              <p>{log.details || "-"}</p>
              <small>
                {log.timestamp
                  ? new Date(log.timestamp.seconds * 1000).toLocaleString()
                  : "No time"}{" "}
                | 👨‍⚕️ {log.pharmacistName || "Unknown Pharmacist"} (
                {log.area || "N/A"})
              </small>
            </div>
          ))
        )}
      </div>

      {/* 💊 PRESCRIPTIONS SECTION */}
      <h2>💊 Prescriptions Uploaded by Users</h2>
      <div className="prescriptions-list">
        {prescriptions.length === 0 ? (
          <p>🕊 No prescriptions uploaded yet.</p>
        ) : (
          prescriptions.map((p) => (
            <div key={p._id} className="prescription-card">
              <p>
                <b>{p.userName}</b> ({p.userEmail})
              </p>
              <p>📍 Area: {p.userArea}</p>
              <p>🕒 Uploaded: {new Date(p.uploadedAt).toLocaleString()}</p>
              <a
                href={`http://localhost:5000${p.fileUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="view-btn"
              >
                🔗 View / Download Prescription
              </a>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

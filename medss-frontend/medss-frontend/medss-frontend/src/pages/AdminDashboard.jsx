// File: src/pages/AdminDashboard.jsx
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { LogOut, Search, Activity, Download } from "lucide-react";
import "./AdminDashboard.css";

export default function AdminDashboard() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  // ------------------------------
  // LOAD LOGS + PRESCRIPTIONS
  // ------------------------------
  useEffect(() => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      navigate("/admin/login");
      return;
    }

    const fetchLogs = async () => {
      try {
        // Activity Logs
        const res = await axios.get("http://localhost:5000/api/activity-logs", {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Prescription Logs
        const presRes = await axios.get(
          "http://localhost:5000/api/prescriptions/admin/all"
        );

        const prescriptions = presRes.data.map((p) => ({
          _id: p._id,
          actionType: "NEW_PRESCRIPTION",
          details: `Prescription uploaded by ${p.userName} (${p.userEmail})`,
          fileUrl: p.fileUrl,
          pharmacistName: "System",
          area: p.userArea || null,
          createdAt: p.uploadedAt,
        }));

        // Merge + sort
        const combined = [...prescriptions, ...res.data].sort(
          (a, b) =>
            new Date(b.createdAt || b.timestamp) -
            new Date(a.createdAt || a.timestamp)
        );

        setLogs(combined);
      } catch (err) {
        console.error("Failed to load logs:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();

    // ------------------------------
    // REAL-TIME SOCKET UPDATES
    // ------------------------------
    const socket = io("http://localhost:5000", {
      auth: { token },
    });

    socket.on("newActivityLog", (newLog) => {
      setLogs((prev) => [newLog, ...prev]);
    });

    return () => socket.disconnect();
  }, [navigate]);

  // ------------------------------
  // Logout
  // ------------------------------
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    navigate("/admin/login");
  };

  // ------------------------------
  // COLOR CODING BASED ON ACTION
  // ------------------------------
  const getColorClass = (action = "") => {
    if (action.includes("CREATE")) return "log-create";
    if (action.includes("UPDATE")) return "log-update";
    if (action.includes("DELETE")) return "log-delete";
    if (action.includes("ORDER_ACCEPTED")) return "log-accept";
    if (action.includes("ORDER_REJECTED")) return "log-reject";
    if (action.includes("NEW_PRESCRIPTION")) return "log-medical";
    if (action.includes("NEW_ORDER")) return "log-order";
    return "log-default";
  };

  // ------------------------------
  // SEARCH + FILTER FIXED ✔
  // ------------------------------
const filteredLogs = logs.filter((log) => {
  const action = (log.actionType || log.action || "").toLowerCase();
  const details = (log.details || "").toLowerCase();
  const area = (log.area || "").toLowerCase();
  const pharmacist = (log.pharmacistName || "system").toLowerCase();
  const file = (log.fileUrl || "").toLowerCase();

  // extract user email if present inside details
  const emailMatch = details.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
  const email = emailMatch ? emailMatch[0] : "";

  const s = search.toLowerCase();

  // MATCH SEARCH (expanded to include email ✔)
  const matchesSearch =
    action.includes(s) ||
    details.includes(s) ||
    area.includes(s) ||
    pharmacist.includes(s) ||
    file.includes(s) ||
    email.includes(s);  // ⭐ FIXED SEARCH

  // FIXED FILTER MATCH ✔
  const matchesFilter =
    filter === "ALL" || action.includes(filter.toLowerCase());

  return matchesSearch && matchesFilter;
});

  // ------------------------------
  // CSV EXPORT
  // ------------------------------
  const downloadCSV = () => {
    if (filteredLogs.length === 0) return alert("No data to export.");

    const headers = [
      "Action",
      "Details",
      "Timestamp",
      "Pharmacist",
      "Area",
      "File URL",
    ];

    const rows = filteredLogs.map((log) => [
      log.actionType || "N/A",
      log.details || "-",
      new Date(log.createdAt || log.timestamp).toLocaleString(),
      log.pharmacistName || "System",
      log.area || "-",
      log.fileUrl ? `http://localhost:5000${log.fileUrl}` : "",
    ]);

    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "Admin_Activity_Logs.csv";
    link.click();
  };

  // ------------------------------
  // JSX UI
  // ------------------------------
  return (
    <div className="admin-dashboard">
      {/* HEADER */}
      <header className="admin-header">
        <h1>
          <Activity size={22} color="#007bff" /> Admin Activity Dashboard
        </h1>

        <button onClick={handleLogout} className="logout-btn">
          <LogOut size={18} /> Logout
        </button>
      </header>

      {/* ⭐ NEW ADMIN NAVIGATION BAR ⭐ */}
      <div className="admin-nav-bar">
        <button
          onClick={() => navigate("/admin/pharmacists")}
          className="admin-nav-btn"
        >
          👨‍⚕️ Pharmacists
        </button>

        <button
          onClick={() => navigate("/admin/delivery-boys")}
          className="admin-nav-btn"
        >
          🚚 Delivery Boys
        </button>

        <button
          onClick={() => navigate("/admin/users")}
          className="admin-nav-btn"
        >
          👤 Users
        </button>
      </div>

      {/* FILTER + SEARCH */}
      <div className="filter-section">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="filter-dropdown"
        >
          <option value="ALL">All Actions</option>
          <option value="CREATE">Create</option>
          <option value="UPDATE">Update</option>
          <option value="DELETE">Delete</option>
          <option value="NEW_ORDER">New Order</option>
          <option value="ORDER_ACCEPTED">Order Accepted</option>
          <option value="ORDER_REJECTED">Order Rejected</option>
          <option value="NEW_PRESCRIPTION">New Prescription</option>
        </select>

        <div className="search-bar">
          <Search size={18} color="#666" />
          <input
            type="text"
            placeholder="🔍 Search pharmacist, details, email or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button className="download-btn" onClick={downloadCSV}>
          <Download size={18} /> Download CSV
        </button>
      </div>

      {/* LOG CARDS */}
      <main className="log-grid">
        {loading ? (
          <p className="loading-text">Loading activity logs...</p>
        ) : filteredLogs.length === 0 ? (
          <p className="no-results">No activity found.</p>
        ) : (
          filteredLogs.map((log) => {
            const action = log.actionType || log.action;
            const isPrescription = action === "NEW_PRESCRIPTION";
            const time = new Date(
              log.createdAt || log.timestamp
            ).toLocaleString();

            return (
              <div key={log._id} className={`log-card ${getColorClass(action)}`}>
                <div className="log-header">
                  <span className="log-type">
                    {isPrescription ? "🩺 NEW_PRESCRIPTION" : action}
                  </span>
                  <span className="log-time">{time}</span>
                </div>

                <p className="log-details">
                  {log.details || "No details provided"}
                </p>

                {/* View Prescription Link */}
                {isPrescription && log.fileUrl && (
                  <a
                    href={`http://localhost:5000${log.fileUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="view-prescription-link"
                  >
                    🔗 View Prescription
                  </a>
                )}

                <div className="log-meta">
                  👨‍⚕️ <b>{log.pharmacistName || "System"}</b>{" "}
                  <span className="log-area">({log.area || "N/A"})</span>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}

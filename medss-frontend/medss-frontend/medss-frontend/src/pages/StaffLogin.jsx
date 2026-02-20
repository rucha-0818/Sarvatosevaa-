import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebaseConfig";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function StaffLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("pharmacist");
  const [area, setArea] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      /* ================= 1. ADMIN LOGIN ================= */
      if (role === "admin") {
        const res = await axios.post("http://localhost:5000/api/admin/login", { email, password });
        localStorage.setItem("token", res.data.jwt || res.data.token);
        localStorage.setItem("role", "admin");
        toast.success("Logged in as Admin");
        window.location.href = "/admin";
        return;
      }

      /* ================= 2. FIREBASE AUTH ================= */
      const userCred = await signInWithEmailAndPassword(auth, email, password);

      /* ================= 3. BUILD PAYLOAD ================= */
      const cleanedArea = area.trim().toLowerCase();
      
      const payload = {
        uid: userCred.user.uid,
        name: userCred.user.displayName || "Staff Member",
        email: userCred.user.email,
        role,
        // Send both keys to ensure backend compatibility
        area: cleanedArea,
        zone: cleanedArea, 
      };

      /* ================= 4. BACKEND STAFF LOGIN ================= */
      const res = await axios.post("http://localhost:5000/api/staff/login", payload);

      /* ================= 5. SAVE SESSION DATA ================= */
      // Use res.data to get the actual token and confirmed area from DB
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      if (res.data.role === "pharmacist") {
        localStorage.setItem("pharmacistToken", res.data.token);
      } else if (res.data.role === "delivery") {
        localStorage.setItem("deliveryToken", res.data.token);
      }
      
      const finalArea = res.data.area || res.data.zone || cleanedArea;
      if (finalArea) {
        localStorage.setItem("area", finalArea);
        localStorage.setItem("zone", finalArea);
      }

      localStorage.setItem("userEmail", res.data.email || email);
      localStorage.setItem("userName", res.data.name || "Staff");

      toast.success(`Login successful! Redirecting to ${res.data.role} zone...`);

      /* ================= 6. REDIRECT ================= */
      setTimeout(() => {
        if (res.data.role === "pharmacist") {
          window.location.href = "/pharmacist";
        } else if (res.data.role === "delivery") {
          window.location.href = "/delivery";
        }
      }, 1200);

    } catch (err) {
      console.error("Login Error Detail:", err.response?.data);
      // This will now catch "Staff zone not configured" and show it to the user
      const errorMsg = err.response?.data?.message || "Login failed. Check credentials.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ width: "400px", margin: "80px auto", textAlign: "center", fontFamily: 'Segoe UI', backgroundColor: '#f9f9f9', padding: '30px', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
      <h2 style={{ color: '#333', marginBottom: '25px' }}>Staff Portal</h2>

      <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
        <input 
          type="email" 
          placeholder="Email Address" 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
          required 
          style={{ padding: "12px", borderRadius: "6px", border: "1px solid #ddd", fontSize: '14px' }} 
        />

        <input 
          type="password" 
          placeholder="Password" 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          required 
          style={{ padding: "12px", borderRadius: "6px", border: "1px solid #ddd", fontSize: '14px' }} 
        />

        <div style={{ textAlign: 'left' }}>
          <label style={{ fontSize: '12px', color: '#666', marginLeft: '5px' }}>Select Staff Role</label>
          <select 
            value={role} 
            onChange={(e) => setRole(e.target.value)} 
            style={{ width: '100%', padding: "12px", borderRadius: "6px", border: "1px solid #ddd", background: "white", marginTop: '5px' }}
          >
            <option value="pharmacist">Pharmacist</option>
            <option value="delivery">Delivery Partner</option>
            <option value="admin">Administrator</option>
          </select>
        </div>

        {/* ✅ Requires area for both Pharmacist & Delivery per your backend logs */}
        {(role === "delivery" || role === "pharmacist") && (
          <input 
            type="text" 
            placeholder="Work Zone (e.g. general, r.k.nagar)" 
            value={area} 
            onChange={(e) => setArea(e.target.value)} 
            required 
            style={{ padding: "12px", borderRadius: "6px", border: "1px solid #ddd", background: "#fff9c4", fontSize: '14px' }} 
          />
        )}

        <button 
          type="submit" 
          disabled={loading}
          style={{ 
            padding: "14px", 
            background: "#2c3e50", 
            color: "white", 
            border: "none", 
            borderRadius: "6px", 
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: '600',
            marginTop: '10px',
            transition: 'background 0.3s'
          }}
        >
          {loading ? "Verifying Credentials..." : "Sign In"}
        </button>
      </form>
      
    </div>
  );
}

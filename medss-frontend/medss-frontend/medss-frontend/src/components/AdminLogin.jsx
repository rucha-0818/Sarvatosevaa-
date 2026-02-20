import { useState } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/api/admin/login", { email, password });

      localStorage.setItem("adminToken", res.data.token); // ✅ store admin JWT separately
      toast.success("✅ Admin login successful!");
      window.location.href = "/admin-dashboard";
    } catch (err) {
      toast.error("❌ Login failed: " + (err.response?.data?.message || err.message));
    }
    setLoading(false);
  };

  return (
    <div style={{ width: "400px", margin: "80px auto", textAlign: "center" }}>
      <ToastContainer />
      <h2>Admin Login</h2>
      <form onSubmit={handleLogin}>
        <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        <button type="submit" disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
      </form>
    </div>
  );
}

import { useState } from "react";
import { toast } from "react-toastify";
import "./Auth.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.message || "Invalid credentials");
        return;
      }

      const jwtToken = data.token || data.jwt || data.accessToken;

      if (!jwtToken || typeof jwtToken !== "string") {
        console.error("❌ Login response missing token:", data);
        toast.error("Login failed: authentication token missing");
        return;
      }

      [
        "token",
        "role",
        "cart",
        "cartZone",
        "userZone",
        "userEmail",
        "userName",
        "userArea",
        "userAddress",
        "userCoords",
        "userLat",
        "userLng",
      ].forEach((key) => localStorage.removeItem(key));

      localStorage.setItem("token", jwtToken);
      localStorage.setItem("userEmail", data.user.email);
      localStorage.setItem("userName", data.user.name);
      localStorage.setItem("role", data.user.role);
      localStorage.setItem("userArea", data.user.area || "");

      const scope = (data.user.email || "").trim().toLowerCase();
      const scopedAddress = localStorage.getItem(`userAddress:${scope}`);
      const scopedCoords = localStorage.getItem(`userCoords:${scope}`);

      if (scopedAddress && scopedCoords) {
        localStorage.setItem("userAddress", scopedAddress);
        localStorage.setItem("userCoords", scopedCoords);
        try {
          const parsed = JSON.parse(scopedCoords);
          if (parsed?.lat && parsed?.lng) {
            localStorage.setItem("userLat", String(parsed.lat));
            localStorage.setItem("userLng", String(parsed.lng));
          }
        } catch {}
      }

      toast.success(`Welcome back, ${data.user.name}!`);

      if (data.user.role === "pharmacist") {
        window.location.href = "/pharmacist/dashboard";
      } else if (data.user.role === "admin") {
        window.location.href = "/admin/dashboard";
      } else {
        window.location.href = "/user/home";
      }
    } catch (err) {
      console.error("❌ Login error:", err);
      toast.error("Server error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>🔐 Login</h2>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="auth-footer">
          Don’t have an account?{" "}
          <span
            className="register-link"
            onClick={() => (window.location.href = "/user/register")}
          >
            Register
          </span>
        </div>
      </div>
    </div>
  );
}

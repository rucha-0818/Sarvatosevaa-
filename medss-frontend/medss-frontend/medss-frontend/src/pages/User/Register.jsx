import React, { useState } from "react";
import { toast } from "react-toastify";
import "./Auth.css";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success("Account created successfully! Please log in.");
        window.location.href = "/user/login";
      } else {
        toast.error(data.message || "Registration failed");
      }
    } catch (err) {
      console.error("❌ Register error:", err);
      toast.error("Server error. Try again.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>📝 User Registration</h2>

        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit">Register</button>
        </form>

        <p className="auth-footer">
          Already have an account?{" "}
          <span
            className="login-link"
            onClick={() => (window.location.href = "/user/login")}
          >
            Login here
          </span>
        </p>
      </div>
    </div>
  );
}

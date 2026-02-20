import React, { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function DeliveryLogin() {
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [phone, setPhone] = useState("");

  const simpleLogin = async () => {
    if (!name || !area || !phone) {
      toast.error("All fields are required");
      return;
    }

    try {
      const res = await axios.post(
        "http://localhost:5000/api/delivery-boys/temp-login",
        {
          name,
          phone,
          area,
        }
      );

      localStorage.setItem("deliveryData", JSON.stringify(res.data.deliveryBoy));
      localStorage.setItem("deliveryToken", res.data.token);

      toast.success("Login successful!");
      window.location.href = "/delivery/dashboard";
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="login-box">
      <h2>Delivery Boy Login (Temporary)</h2>

      <input
        type="text"
        placeholder="Full Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        type="text"
        placeholder="Area"
        value={area}
        onChange={(e) => setArea(e.target.value)}
      />

      <input
        type="number"
        placeholder="Phone Number"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />

      <button onClick={simpleLogin}>Login</button>
    </div>
  );
}

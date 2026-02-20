import React, { useEffect, useState } from "react";
import axios from "../api";

export default function OrderTrackingMap({ deliveryBoyId, userLocation }) {
  const [delLoc, setDelLoc] = useState(null);

  useEffect(() => {
    const load = async () => {
      const res = await axios.get(`/api/location/${deliveryBoyId}`);
      setDelLoc(res.data);
    };
    load();

    const interval = setInterval(load, 4000);
    return () => clearInterval(interval);
  }, [deliveryBoyId]);

  return (
    <div style={{ height: "350px", width: "100%", background: "#ddd", borderRadius: "10px" }}>
      <h3>Live Tracking</h3>
      <p>User: {userLocation?.lat}, {userLocation?.lng}</p>
      <p>Delivery Boy: {delLoc?.lat}, {delLoc?.lng}</p>
    </div>
  );
}

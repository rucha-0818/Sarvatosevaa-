import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";

export default function UserTrack() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const mapRef = useRef(null);

  const map = useRef(null);
  const riderMarker = useRef(null);
  const userMarker = useRef(null);
  const routePolyline = useRef(null);
  const socketRef = useRef(null);

  const [order, setOrder] = useState(null);
  const [eta, setEta] = useState("Calculating...");
  const [error, setError] = useState("");

  const API = "http://localhost:5000";
  const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  /* ==================================================
     LOAD ORDER DETAILS (COOKIE-BASED AUTH)
  ================================================== */
  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(
          `${API}/api/orders/${orderId}`,
          {
            withCredentials: true, // 🔑 THIS IS THE FIX
          }
        );

        setOrder(res.data.order || res.data);
      } catch (err) {
        console.error("Order fetch failed:", err.response?.data || err.message);
        setError("Unauthorized or order not found");
      }
    };

    load();
  }, [orderId]);

  /* ==================================================
     LOAD GOOGLE MAPS SCRIPT
  ================================================== */
  const loadGoogleMaps = () => {
    return new Promise((resolve) => {
      if (window.google?.maps) return resolve();

      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_KEY}`;
      script.async = true;
      script.onload = resolve;
      document.body.appendChild(script);
    });
  };

  /* ==================================================
     INIT MAP AFTER ORDER LOADED
  ================================================== */
  useEffect(() => {
    if (!order || !order.location?.lat || !order.location?.lng) return;

    loadGoogleMaps().then(() => {
      const userPos = {
        lat: Number(order.location.lat),
        lng: Number(order.location.lng),
      };

      map.current = new window.google.maps.Map(mapRef.current, {
        center: userPos,
        zoom: 15,
        disableDefaultUI: true,
      });

      // USER MARKER
      userMarker.current = new window.google.maps.Marker({
        position: userPos,
        map: map.current,
        icon: {
          url: "/icons/home.png",
          scaledSize: new window.google.maps.Size(40, 40),
        },
      });

      // RIDER MARKER
      riderMarker.current = new window.google.maps.Marker({
        position: userPos,
        map: map.current,
        icon: {
          url: "/icons/delivery.png",
          scaledSize: new window.google.maps.Size(45, 45),
        },
      });

      routePolyline.current = new window.google.maps.Polyline({
        map: map.current,
        strokeColor: "#1A73E8",
        strokeWeight: 5,
      });

      initSocket(userPos);
    });
  }, [order]);

  /* ==================================================
     SOCKET LISTENER
  ================================================== */
  const initSocket = (userPos) => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    socketRef.current = io(API, {
      transports: ["websocket"],
      withCredentials: true,
    });

    socketRef.current.emit("joinOrderRoom", orderId);

    socketRef.current.on("riderLocation", (data) => {
      if (!data || data.orderId !== orderId) return;

      const riderPos = { lat: data.lat, lng: data.lng };

      riderMarker.current?.setPosition(riderPos);
      routePolyline.current?.setPath([riderPos, userPos]);

      calculateETA(riderPos, userPos);
    });
  };

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  /* ==================================================
     CALCULATE ETA
  ================================================== */
  const calculateETA = (start, end) => {
    new window.google.maps.DistanceMatrixService().getDistanceMatrix(
      {
        origins: [start],
        destinations: [end],
        travelMode: "DRIVING",
      },
      (res, status) => {
        if (status === "OK") {
          const duration = res.rows[0].elements[0].duration.text;
          setEta(duration);
        }
      }
    );
  };

  /* ==================================================
     UI STATES
  ================================================== */
  if (error) return <h2>{error}</h2>;
  if (!order) return <h2>Loading...</h2>;

  if (!order.location?.lat || !order.location?.lng) {
    return <h2>Waiting for delivery partner to be assigned…</h2>;
  }

  return (
    <div style={{ paddingBottom: "140px" }}>
      {/* HEADER */}
      <div className="tracking-header">
        <h2>Order is on the way 🤘</h2>
        <p>Arriving in {eta}</p>
      </div>

      {/* MAP */}
      <div ref={mapRef} style={{ width: "100%", height: "70vh" }} />

      {/* INVOICE BUTTON */}
      <div style={{ margin: "16px" }}>
        <button
          style={{
            width: "100%",
            padding: "14px",
            borderRadius: "12px",
            border: "2px solid #2563eb",
            background: "#fff",
            color: "#2563eb",
            fontWeight: 700,
            fontSize: "16px",
            cursor: "pointer",
          }}
          onClick={() => navigate(`/user/invoice/${orderId}`)}
        >
          🧾 View Invoice
        </button>
      </div>

      {/* DELIVERY PARTNER */}
      <div className="delivery-info">
        <h3>Delivery Partner</h3>
        <div className="driver-card">
          <img
            src="/icons/delivery-boy.jpg"
            className="driver-img"
            alt="delivery agent"
          />
          <div className="driver-text">
            <b>{order.deliveryBoy?.name || "Delivery Agent"}</b>
            <p>Live on route</p>
          </div>
        </div>
      </div>
    </div>
  );
}

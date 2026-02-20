// src/pages/DeliveryTrack.jsx
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";

export default function DeliveryTrack() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const API = "http://localhost:5000";
  const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  const [order, setOrder] = useState(null);
  const [eta, setEta] = useState("Calculating...");

  const mapRef = useRef(null);
  const mapObj = useRef(null);
  const userMarker = useRef(null);
  const riderMarker = useRef(null);
  const routePolyline = useRef(null);
  const socketRef = useRef(null);

  const userLocation = useRef(null);

  /* ---------------------------------------------------
      1️⃣ FETCH ORDER DETAILS (User Coordinates)
  --------------------------------------------------- */
  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await axios.get(`${API}/api/delivery/order/${orderId}`);
        setOrder(res.data.order);

        if (res.data.order?.location?.lat) {
          userLocation.current = {
            lat: Number(res.data.order.location.lat),
            lng: Number(res.data.order.location.lng),
          };
        }
      } catch (err) {
        console.error("❌ Error loading order:", err);
      }
    };

    fetchOrder();
  }, [orderId]);

  /* ---------------------------------------------------
      2️⃣ LOAD GOOGLE MAPS SCRIPT
  --------------------------------------------------- */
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

  /* ---------------------------------------------------
      3️⃣ INITIALIZE MAP AFTER ORDER LOADED
  --------------------------------------------------- */
  useEffect(() => {
    if (!order || !userLocation.current) return;

    loadGoogleMaps().then(() => {
      const center = userLocation.current;

      mapObj.current = new window.google.maps.Map(mapRef.current, {
        center,
        zoom: 14,
      });

      // USER MARKER
      userMarker.current = new google.maps.Marker({
        position: center,
        map: mapObj.current,
        title: "User",
        icon: {
          url: "/icons/home.png",
          scaledSize: new google.maps.Size(40, 40),
        },
      });

      // RIDER MARKER (starts at user until live updates arrive)
      riderMarker.current = new google.maps.Marker({
        position: center,
        map: mapObj.current,
        title: "You",
        icon: {
          url: "/icons/delivery.png",
          scaledSize: new google.maps.Size(45, 45),
        },
      });

      // ROUTE LINE
      routePolyline.current = new google.maps.Polyline({
        map: mapObj.current,
        strokeColor: "#007aff",
        strokeWeight: 4,
      });

      initSocket();
    });
  }, [order]);

  /* ---------------------------------------------------
      4️⃣ SOCKET JOIN + LIVE RIDER UPDATES
  --------------------------------------------------- */
  const initSocket = () => {
    socketRef.current = io(API, { transports: ["websocket"] });

    socketRef.current.emit("joinOrderRoom", orderId);

    socketRef.current.on("riderLocation", (data) => {
      if (data.orderId !== orderId) return;

      updateRiderOnMap(data.lat, data.lng);

      if (userLocation.current) {
        computeETA(
          { lat: data.lat, lng: data.lng },
          userLocation.current
        );
      }
    });
  };

  useEffect(() => {
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  /* ---------------------------------------------------
      5️⃣ UPDATE RIDER POSITION ON MAP
  --------------------------------------------------- */
  const updateRiderOnMap = (lat, lng) => {
    if (!riderMarker.current) return;

    const riderPos = new google.maps.LatLng(lat, lng);
    const userPos = new google.maps.LatLng(
      userLocation.current.lat,
      userLocation.current.lng
    );

    // move marker
    riderMarker.current.setPosition(riderPos);

    // update route line
    routePolyline.current.setPath([riderPos, userPos]);

    // auto zoom bounds
    const bounds = new google.maps.LatLngBounds();
    bounds.extend(riderPos);
    bounds.extend(userPos);

    mapObj.current.fitBounds(bounds, 100);
  };

  /* ---------------------------------------------------
      6️⃣ ETA CALCULATION
  --------------------------------------------------- */
  const computeETA = async (origin, destination) => {
    try {
      const url =
        `https://maps.googleapis.com/maps/api/distancematrix/json` +
        `?origins=${origin.lat},${origin.lng}` +
        `&destinations=${destination.lat},${destination.lng}` +
        `&key=${GOOGLE_KEY}`;

      const res = await axios.get(url);
      const el = res.data.rows[0].elements[0];

      if (el.duration) setEta(el.duration.text);
    } catch (e) {}
  };

  /* ---------------------------------------------------
      7️⃣ UI RENDER
  --------------------------------------------------- */
  if (!order) return <div style={{ padding: 20 }}>Loading...</div>;

  return (
    <div style={{ padding: 20 }}>
      <button onClick={() => navigate("/delivery/dashboard")} style={{ marginBottom: 15 }}>
        ← Back to Dashboard
      </button>

      <h2>Live Tracking</h2>
      <p><b>Order:</b> #{orderId.slice(-6)}</p>
      <p><b>Status:</b> {order.deliveryStatus}</p>
      <p><b>ETA:</b> {eta}</p>

      <div
        ref={mapRef}
        style={{
          height: "450px",
          width: "100%",
          borderRadius: "10px",
          border: "1px solid #ccc",
          marginTop: "10px",
        }}
      ></div>

      <div style={{ marginTop: 20 }}>
        <h3>User Details</h3>
        <p>Name: {order.userName}</p>
        <p>Address: {order.address}</p>
      </div>
    </div>
  );
}

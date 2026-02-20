import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export default function TrackOrder() {
  const mapRef = useRef(null);
  const map = useRef(null);
  const riderMarker = useRef(null);
  const userMarker = useRef(null);
  const polyline = useRef(null);

  const [eta, setEta] = useState("Calculating...");
  const orderId = localStorage.getItem("currentOrderId");

  useEffect(() => {
    if (!window.google) return;

    const userCoords = JSON.parse(localStorage.getItem("userCoords"));
    const startShop = JSON.parse(localStorage.getItem("pharmacyCoords"));

    map.current = new window.google.maps.Map(mapRef.current, {
      center: userCoords,
      zoom: 14,
      disableDefaultUI: true,
    });

    userMarker.current = new window.google.maps.Marker({
      position: userCoords,
      map: map.current,
      icon: {
        url: "/icons/home.png",
        scaledSize: new window.google.maps.Size(40, 40),
      },
    });

    riderMarker.current = new window.google.maps.Marker({
      position: startShop,
      map: map.current,
      icon: {
        url: "/icons/delivery.png",
        scaledSize: new window.google.maps.Size(45, 45),
      },
    });

    polyline.current = new window.google.maps.Polyline({
      path: [startShop, userCoords],
      geodesic: true,
      strokeColor: "#1A73E8",
      strokeOpacity: 1.0,
      strokeWeight: 5,
      map: map.current,
    });

    const socket = io("http://localhost:5000", {
      query: { area: "general" },
    });

    socket.emit("joinOrderRoom", { orderId });


    socket.on("riderLocation", (data) => {
      const newPos = { lat: data.lat, lng: data.lng };

      riderMarker.current.setPosition(newPos);
      polyline.current.setPath([newPos, userCoords]);

      calculateETA(newPos, userCoords);
    });

    return () => socket.disconnect();
  }, []);

  const calculateETA = (start, end) => {
    new window.google.maps.DistanceMatrixService().getDistanceMatrix(
      {
        origins: [start],
        destinations: [end],
        travelMode: "DRIVING",
      },
      (result, status) => {
        if (status === "OK") {
          setEta(result.rows[0].elements[0].duration.text);
        }
      }
    );
  };

  return (
    <div>
      <div className="banner">
        <h2>Order is on the way 🤘</h2>
        <p>Arriving in {eta}</p>
      </div>

      <div ref={mapRef} style={{ height: "70vh", width: "100%" }} />

      <div className="delivery-info">
        <h3>Delivery Partner</h3>
        <div className="partner-card">
          <img src="/icons/delivery-boy.jpg" alt="" />
          <div>
            <strong>Rohan Patil</strong>
            <p>125+ deliveries</p>
          </div>

          <button className="call-btn">📞</button>
          <button className="chat-btn">💬</button>
        </div>
      </div>
    </div>
  );
}

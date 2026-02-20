import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SOCKET_URL = "http://localhost:5000";

export default function DeliveryTracking({ orderId }) {
  const mapRef = useRef(null);
  const map = useRef(null);
  const driverMarker = useRef(null);
  const userMarker = useRef(null);
  const pathLine = useRef(null);
  const socket = useRef(null);

  const [status, setStatus] = useState("Waiting for driver...");
  const [last, setLast] = useState(null);

  /* ---------------- GOOGLE MAP ---------------- */
  useEffect(() => {
    const waitGoogle = () => {
      if (window.google && mapRef.current) initMap();
      else setTimeout(waitGoogle, 200);
    };
    waitGoogle();
  }, []);

  const initMap = () => {
    const saved = JSON.parse(localStorage.getItem("userCoords"));
    const userPos = saved || { lat: 19.076, lng: 72.8777 };

    map.current = new window.google.maps.Map(mapRef.current, {
      center: userPos,
      zoom: 14,
    });

    userMarker.current = new window.google.maps.Marker({
      position: userPos,
      map: map.current,
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: "#22c55e",
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 2,
      },
      title: "Your Location",
    });

    driverMarker.current = new window.google.maps.Marker({
      position: userPos,
      map: map.current,
      icon: "https://cdn-icons-png.flaticon.com/512/684/684908.png",
      scaledSize: new window.google.maps.Size(40, 40),
    });

    pathLine.current = new window.google.maps.Polyline({
      path: [userPos],
      map: map.current,
      strokeColor: "#4285F4",
      strokeWeight: 5,
    });
  };

  /* ---------------- SOCKET CONNECTION ---------------- */
  useEffect(() => {
    socket.current = io(SOCKET_URL, {
      transports: ["websocket"],
    });

    socket.current.on("connect", () => {
      console.log("Connected:", socket.current.id);
      socket.current.emit("joinOrderRoom", orderId);
    });

    socket.current.on("riderLocation", (data) => {
      updateDriverLocation(data.lat, data.lng);
    });

    return () => {
      socket.current.disconnect();
    };
  }, [orderId]);

  /* ---------------- UPDATE DRIVER ---------------- */
  const updateDriverLocation = (lat, lng) => {
    const pos = { lat, lng };
    setLast(pos);

    driverMarker.current.setPosition(pos);
    pathLine.current.getPath().push(pos);

    // Keep both markers visible
    const bounds = new window.google.maps.LatLngBounds();
    bounds.extend(userMarker.current.getPosition());
    bounds.extend(driverMarker.current.getPosition());
    map.current.fitBounds(bounds);

    setStatus("Driver is on the way 🚚");
  };

  return (
    <div>
      <div style={{ padding: 15, background: "#16a34a", color: "white", fontSize: 22, textAlign: "center" }}>
        {status}
      </div>

      <div 
        ref={mapRef} 
        style={{ width: "100%", height: "70vh", marginTop: "10px" }}
      />

      {last && (
        <div style={{ padding: 10, textAlign: "center", color: "#666" }}>
          Driver last seen at: {last.lat.toFixed(4)}, {last.lng.toFixed(4)}
        </div>
      )}
    </div>
  );
}

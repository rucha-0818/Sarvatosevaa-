import React, { useEffect, useRef, useState } from "react";
import io from "socket.io-client";

const socket = io("http://localhost:5000");

export default function TrackOrder({ orderId }) {
  const mapRef = useRef(null);
  const map = useRef(null);
  const userMarker = useRef(null);
  const riderMarker = useRef(null);
  const routePolyline = useRef(null);

  const [eta, setEta] = useState("Calculating...");

  useEffect(() => {
    navigator.geolocation.getCurrentPosition((pos) => {
      const userLoc = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      };

      initMap(userLoc);
    });
  }, []);

  const initMap = (userLoc) => {
    map.current = new window.google.maps.Map(mapRef.current, {
      center: userLoc,
      zoom: 15,
    });

    userMarker.current = new google.maps.Marker({
      position: userLoc,
      map: map.current,
      icon: "http://maps.google.com/mapfiles/ms/icons/home.png",
    });

    socket.emit("joinRoom", orderId);

    socket.on("driverUpdate", (data) => {
      const driverPos = { lat: data.lat, lng: data.lng };
      updateDriverMarker(driverPos);
      drawRoute(driverPos, userMarker.current.getPosition());
      calculateETA(driverPos, userMarker.current.getPosition());
    });
  };

  const updateDriverMarker = (pos) => {
    if (!riderMarker.current) {
      riderMarker.current = new google.maps.Marker({
        position: pos,
        map: map.current,
        icon: "/rider.png", // your bike/boy icon
      });
    } else {
      riderMarker.current.setPosition(pos);
    }
  };

  const drawRoute = (start, end) => {
    const directionsService = new google.maps.DirectionsService();

    directionsService.route(
      {
        origin: start,
        destination: end,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result) => {
        if (routePolyline.current) {
          routePolyline.current.setMap(null);
        }

        routePolyline.current = new google.maps.Polyline({
          path: result.routes[0].overview_path,
          map: map.current,
          strokeColor: "#1A73E8",
          strokeWeight: 5,
        });
      }
    );
  };

  const calculateETA = (start, end) => {
    const service = new google.maps.DistanceMatrixService();

    service.getDistanceMatrix(
      {
        origins: [start],
        destinations: [end],
        travelMode: "DRIVING",
      },
      (result) => {
        const time = result.rows[0].elements[0].duration.text;
        setEta(time);
      }
    );
  };

  return (
    <div style={{ height: "100vh" }}>
      <div className="top-banner">
        <h2>Order is on the way 🤘</h2>
        <p>Arriving in {eta}</p>
      </div>

      <div
        ref={mapRef}
        style={{ width: "100%", height: "80vh", marginTop: "10px" }}
      ></div>
    </div>
  );
}


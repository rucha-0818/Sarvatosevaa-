import { useEffect } from "react";
import axios from "../api";

export default function useLiveLocation(deliveryBoyId) {
  useEffect(() => {
    if (!deliveryBoyId) return;

    const sendLocation = () => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;

          await axios.post("/api/location/update-location", {
            deliveryBoyId,
            lat: latitude,
            lng: longitude
          });
        },
        (err) => console.log(err),
        { enableHighAccuracy: true }
      );
    };

    sendLocation();

    const interval = setInterval(sendLocation, 4000);
    return () => clearInterval(interval);
  }, [deliveryBoyId]);
}

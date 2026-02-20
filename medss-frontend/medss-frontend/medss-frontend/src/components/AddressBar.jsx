import React, { useEffect, useRef, useState } from "react";
import LocationBottomSheet from "./LocationBottomSheet";
import AddAddressPopup from "../pages/User/AddAddressPopup";
import "./AddressBar.css";

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const getUserScope = () =>
  (localStorage.getItem("userEmail") || "guest").trim().toLowerCase();

const scopedKey = (base) => `${base}:${getUserScope()}`;

const parseAddressText = (value) => {
  if (!value) return "";
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === "object") {
      return parsed.fullAddress || parsed.address || "";
    }
  } catch {}
  return value;
};

const isUsableAddress = (value) => {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim().toLowerCase();
  return trimmed.length > 0 && trimmed !== "previously selected location";
};

export default function AddressBar() {
  const [open, setOpen] = useState(false);
  const [addAddressOpen, setAddAddressOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const [address, setAddress] = useState("");
  const lastSyncedAddressRef = useRef("");

  const persistCurrentAddress = (c, addr) => {
    const addressText =
      typeof addr === "string" ? addr : addr?.fullAddress || addr?.address || "";
    const scopedCoordsKey = scopedKey("userCoords");
    const scopedAddressKey = scopedKey("userAddress");

    localStorage.setItem("userCoords", JSON.stringify(c));
    localStorage.setItem("userAddress", addressText);
    localStorage.setItem("userLat", String(c.lat));
    localStorage.setItem("userLng", String(c.lng));

    localStorage.setItem(scopedCoordsKey, JSON.stringify(c));
    localStorage.setItem(scopedAddressKey, addressText);

    const scopedRecentKey = scopedKey("recentLocations");
    const recent = JSON.parse(localStorage.getItem(scopedRecentKey) || "[]");
    const next = [
      { coords: c, address: addressText },
      ...recent.filter((item) => item.address !== addressText),
    ].slice(0, 5);
    localStorage.setItem(scopedRecentKey, JSON.stringify(next));
  };

  const syncAddressToBackend = async (addressText) => {
    const userEmail = (localStorage.getItem("userEmail") || "").trim().toLowerCase();
    if (!userEmail || !isUsableAddress(addressText)) return;
    const normalized = addressText.trim().toLowerCase();
    if (lastSyncedAddressRef.current === normalized) return;

    try {
      const res = await fetch(
        `http://localhost:5000/api/user/profile/${encodeURIComponent(userEmail)}/address`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: addressText }),
        }
      );
      if (res.ok) {
        lastSyncedAddressRef.current = normalized;
      }
    } catch {}
  };

  const fetchAddressFromBackend = async () => {
    const userEmail = (localStorage.getItem("userEmail") || "").trim().toLowerCase();
    if (!userEmail) return "";
    try {
      const res = await fetch(
        `http://localhost:5000/api/user/profile/${encodeURIComponent(userEmail)}/address`
      );
      if (!res.ok) return "";
      const data = await res.json();
      return typeof data?.address === "string" ? data.address.trim() : "";
    } catch {
      return "";
    }
  };

  const loadMaps = () =>
    new Promise((resolve) => {
      if (window.google?.maps) {
        resolve();
        return;
      }
      const existing = document.getElementById("google-maps-script");
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.id = "google-maps-script";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_API_KEY}`;
      script.async = true;
      script.onload = () => resolve();
      document.body.appendChild(script);
    });

  const reverseGeocodeAndPersist = async (c) => {
    if (!Number.isFinite(c?.lat) || !Number.isFinite(c?.lng)) return;
    if (!GOOGLE_API_KEY) {
      setAddress("Select your location");
      return;
    }
    try {
      await loadMaps();
      if (!window.google?.maps?.Geocoder) return;
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: c }, (results, status) => {
        if (status === "OK" && results?.[0]?.formatted_address) {
          const realAddress = results[0].formatted_address;
          persistCurrentAddress(c, realAddress);
          setAddress(realAddress);
          syncAddressToBackend(realAddress);
        } else {
          setAddress("Select your location");
        }
      });
    } catch {
      setAddress("Select your location");
    }
  };

  useEffect(() => {
    const initAddress = async () => {
    const saved =
      localStorage.getItem(scopedKey("userCoords")) ||
      localStorage.getItem("userCoords");
    const savedAddr =
      localStorage.getItem(scopedKey("userAddress")) ||
      localStorage.getItem("userAddress");
    const lat = Number(localStorage.getItem("userLat"));
    const lng = Number(localStorage.getItem("userLng"));

    if (saved) {
      try {
        const parsedCoords = JSON.parse(saved);
        const parsedAddr = parseAddressText(savedAddr);
        setCoords(parsedCoords);
        if (isUsableAddress(parsedAddr)) {
          setAddress(parsedAddr);
        } else {
          const backendAddr = parseAddressText(await fetchAddressFromBackend());
          if (isUsableAddress(backendAddr)) {
            persistCurrentAddress(parsedCoords, backendAddr);
            setAddress(backendAddr);
          } else {
            setAddress("Fetching address...");
            reverseGeocodeAndPersist(parsedCoords);
          }
        }
        return;
      } catch {}
    }

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const fallbackCoords = { lat, lng };
      setCoords(fallbackCoords);
      const parsedAddr = parseAddressText(savedAddr);
      if (isUsableAddress(parsedAddr)) {
        setAddress(parsedAddr);
        persistCurrentAddress(fallbackCoords, parsedAddr);
      } else {
        const backendAddr = parseAddressText(await fetchAddressFromBackend());
        if (isUsableAddress(backendAddr)) {
          persistCurrentAddress(fallbackCoords, backendAddr);
          setAddress(backendAddr);
        } else {
          setAddress("Fetching address...");
          localStorage.setItem("userCoords", JSON.stringify(fallbackCoords));
          localStorage.setItem(scopedKey("userCoords"), JSON.stringify(fallbackCoords));
          reverseGeocodeAndPersist(fallbackCoords);
        }
      }
      return;
    }

    const parsedAddr = parseAddressText(savedAddr);
    if (isUsableAddress(parsedAddr)) {
      setAddress(parsedAddr);
      return;
    }
    const backendAddr = parseAddressText(await fetchAddressFromBackend());
    if (isUsableAddress(backendAddr)) {
      setAddress(backendAddr);
      localStorage.setItem("userAddress", backendAddr);
      localStorage.setItem(scopedKey("userAddress"), backendAddr);
      return;
    }

    setOpen(true);
    };

    initAddress();
  }, []);

  const handleSelect = (c, addr) => {
    persistCurrentAddress(c, addr);
    setCoords(c);
    const finalAddress =
      typeof addr === "string" ? addr : addr?.fullAddress || addr?.address || "";
    setAddress(finalAddress);
    syncAddressToBackend(finalAddress);
    setOpen(false);
  };

  return (
    <>
      <div className="addrBar-box" onClick={() => setOpen(true)}>
        <div className="addrBar-pin">📍</div>

        <div className="addrBar-info">
          <p className="addrBar-label">Delivering to</p>
          <p className="addrBar-value">{address || "Select your location"}</p>
        </div>

        <button className="addrBar-change">▼</button>
      </div>

      <LocationBottomSheet
        open={open}
        onClose={() => setOpen(false)}
        onSelectLocation={handleSelect}
        onAddAddress={() => {
          setOpen(false);
          setAddAddressOpen(true);
        }}
      />

      <AddAddressPopup
        open={addAddressOpen}
        onClose={() => setAddAddressOpen(false)}
        onSave={(data) => {
          setAddAddressOpen(false);
          if (data?.lat && data?.lng && data?.fullAddress) {
            handleSelect({ lat: data.lat, lng: data.lng }, data.fullAddress);
          }
        }}
      />
    </>
  );
}

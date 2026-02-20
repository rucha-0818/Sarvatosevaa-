import React, { useEffect, useRef, useState } from "react";
import "./LocationBottomSheet.css";

const getUserScope = () =>
  (localStorage.getItem("userEmail") || "guest").trim().toLowerCase();

const scopedKey = (base) => `${base}:${getUserScope()}`;

export default function LocationBottomSheet({
  open,
  onClose,
  onSelectLocation,
  onAddAddress,
}) {
  const sheetRef = useRef(null);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [recentLocations, setRecentLocations] = useState([]);

  useEffect(() => {
    const saved =
      JSON.parse(localStorage.getItem(scopedKey("savedAddresses")) || "null") ||
      JSON.parse(localStorage.getItem("savedAddresses") || "[]");
    const rec =
      JSON.parse(localStorage.getItem(scopedKey("recentLocations")) || "null") ||
      JSON.parse(localStorage.getItem("recentLocations") || "[]");

    const savedList = Array.isArray(saved) ? saved : [];
    const recentList = Array.isArray(rec) ? rec : [];

    const currentCoordsRaw =
      localStorage.getItem(scopedKey("userCoords")) || localStorage.getItem("userCoords");
    const currentAddressRaw =
      localStorage.getItem(scopedKey("userAddress")) || localStorage.getItem("userAddress");
    const currentAddress =
      currentAddressRaw && currentAddressRaw.trim().toLowerCase() !== "previously selected location"
        ? currentAddressRaw
        : "";
    const lat = Number(localStorage.getItem("userLat"));
    const lng = Number(localStorage.getItem("userLng"));

    let currentEntry = null;
    try {
      if (currentCoordsRaw) {
        const parsed = JSON.parse(currentCoordsRaw);
        if (Number.isFinite(parsed?.lat) && Number.isFinite(parsed?.lng)) {
          currentEntry = {
            coords: { lat: Number(parsed.lat), lng: Number(parsed.lng) },
            address: currentAddress || "Selected location",
          };
        }
      }
    } catch {}

    if (!currentEntry && Number.isFinite(lat) && Number.isFinite(lng)) {
      currentEntry = {
        coords: { lat, lng },
        address: currentAddress || "Selected location",
      };
    }

    const mergedRecent = currentEntry
      ? [currentEntry, ...recentList.filter((item) => item?.address !== currentEntry.address)]
      : recentList;

    setSavedAddresses(savedList);
    setRecentLocations(mergedRecent.slice(0, 5));
  }, [open]);

  useEffect(() => {
    if (!query) {
      setSuggestions([]);
      return;
    }

    if (!window.google?.maps?.places) return;

    const service = new window.google.maps.places.AutocompleteService();
    service.getPlacePredictions({ input: query }, (predictions) => {
      setSuggestions(predictions || []);
    });
  }, [query]);

  const saveLocation = (coords, address) => {
    localStorage.setItem("userCoords", JSON.stringify(coords));
    localStorage.setItem("userAddress", address);
    localStorage.setItem("userLat", String(coords.lat));
    localStorage.setItem("userLng", String(coords.lng));

    localStorage.setItem(scopedKey("userCoords"), JSON.stringify(coords));
    localStorage.setItem(scopedKey("userAddress"), address);

    const recent = JSON.parse(localStorage.getItem(scopedKey("recentLocations")) || "[]");
    const nextRecent = [
      { coords, address },
      ...recent.filter((item) => item.address !== address),
    ].slice(0, 5);
    localStorage.setItem(scopedKey("recentLocations"), JSON.stringify(nextRecent));
    localStorage.setItem("recentLocations", JSON.stringify(nextRecent));
    setRecentLocations(nextRecent);
  };

  const useCurrentLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const geocoder = new window.google.maps.Geocoder();

        geocoder.geocode({ location: coords }, (results, status) => {
          if (status === "OK" && results?.[0]) {
            const address = results[0].formatted_address;
            saveLocation(coords, address);
            onSelectLocation(coords, address);
          } else {
            alert("Could not fetch address");
          }
        });
      },
      () => alert("Please enable GPS!")
    );
  };

  const selectSuggestion = (place) => {
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ placeId: place.place_id }, (results) => {
      if (!results?.[0]) return;
      const lat = results[0].geometry.location.lat();
      const lng = results[0].geometry.location.lng();
      const address = results[0].formatted_address;
      const coords = { lat, lng };

      saveLocation(coords, address);
      onSelectLocation(coords, address);
    });
  };

  const selectStoredLocation = (item) => {
    if (!item?.coords || !item?.address) return;
    saveLocation(item.coords, item.address);
    onSelectLocation(item.coords, item.address);
  };

  if (!open) return null;

  return (
    <div className="sheet-overlay">
      <div className="sheet" ref={sheetRef}>
        <div className="sheet-header">
          <button className="sheet-close" onClick={onClose}>
            ✕
          </button>
          <h2>Select a location</h2>
        </div>

        <div className="sheet-search">
          <input
            type="text"
            placeholder="Search for area, street name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {suggestions.length > 0 && (
          <div className="suggestions">
            {suggestions.map((s) => (
              <div
                key={s.place_id}
                className="suggestion-item"
                onClick={() => selectSuggestion(s)}
              >
                <span className="s-icon">📍</span>
                <span>{s.description}</span>
              </div>
            ))}
          </div>
        )}

        <div className="sheet-option" onClick={useCurrentLocation}>
          <span className="o-icon">📍</span>
          Use Current Location
        </div>

        <div className="sheet-option" onClick={onAddAddress}>
          <span className="o-icon">➕</span>
          Add Address
        </div>

        {savedAddresses.length > 0 && <div className="section-title">Saved Addresses</div>}
        {savedAddresses.map((a, i) => (
          <div key={`saved-${i}`} className="address-card" onClick={() => selectStoredLocation(a)}>
            <div className="card-title">🏠 Saved</div>
            <div className="card-address">{a.address}</div>
          </div>
        ))}

        {recentLocations.length > 0 && <div className="section-title">Recent Locations</div>}
        {recentLocations.map((a, i) => (
          <div key={`recent-${i}`} className="address-card" onClick={() => selectStoredLocation(a)}>
            <div className="card-title">⏱ Recent</div>
            <div className="card-address">{a.address}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

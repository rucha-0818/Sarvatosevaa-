import { resolveDeliveryZoneByPoint } from "../utils/resolveDeliveryZone.js";

/**
 * Resolve latitude & longitude to a delivery zone.
 * Uses $geoIntersects to find which polygon contains the point.
 */
export const resolveZone = async (req, res) => {
  try {
    const { lat, lng } = req.body;

    // 1️⃣ Validate and Cast Input
    // Explicitly cast to Numbers to prevent GeoJSON coordinate failures.
    const numericLat = Number(lat);
    const numericLng = Number(lng);

    if (isNaN(numericLat) || isNaN(numericLng)) {
      return res.status(400).json({
        message: "Valid numeric latitude and longitude are required",
      });
    }

    // 2️⃣ Block Default India Center Coordinates
    // Prevents false positives/negatives if the frontend sends the default Nagpur point.
    if (numericLat === 20.5937 && numericLng === 78.9629) {
      return res.status(400).json({
        code: "INVALID_LOCATION",
        message: "Please select a specific delivery location in your city",
      });
    }

    console.log(`📍 Resolving Zone for [Lng: ${numericLng}, Lat: ${numericLat}]`);

    // 3️⃣ Geo-polygon Lookup
    // CRITICAL: Use $geoIntersects to find which stored polygon contains the point.
    // MongoDB strictly requires [Longitude, Latitude] order.
    const zoneDoc = await resolveDeliveryZoneByPoint({
      lat: numericLat,
      lng: numericLng,
    });



    // 4️⃣ Handle Out-of-Service
    if (!zoneDoc) {
      console.log("❌ Location is OUT_OF_SERVICE");
      return res.status(200).json({
        code: "OUT_OF_SERVICE",
        message: "Sorry, we do not serve this location yet",
      });
    }

    // 5️⃣ Success Response
    console.log(`✅ Zone Found: ${zoneDoc.zone} (Pharmacist: ${zoneDoc.pharmacistId})`);
    return res.status(200).json({
      serviceable: true,
      zone: zoneDoc.zone,
      pharmacistId: zoneDoc.pharmacistId,
    });

  } catch (err) {
    console.error("RESOLVE ZONE ERROR:", err);
    return res.status(500).json({
      message: "Failed to resolve delivery zone",
      error: err.message,
    });
  }
};

import DeliveryZone from "../models/DeliveryZone.js";

const polygonArea = (coordinates) => {
  // coordinates: [ [ [lng, lat], ... ] ]
  const ring = coordinates?.[0];
  if (!Array.isArray(ring) || ring.length < 3) return Number.POSITIVE_INFINITY;

  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
};

export const resolveDeliveryZoneByPoint = async ({ lat, lng, session }) => {
  const numericLat = Number(lat);
  const numericLng = Number(lng);

  if (!Number.isFinite(numericLat) || !Number.isFinite(numericLng)) {
    return null;
  }

  const query = DeliveryZone.find({
    location: {
      $geoIntersects: {
        $geometry: {
          type: "Point",
          coordinates: [numericLng, numericLat],
        },
      },
    },
  });

  if (session) query.session(session);

  const zones = await query.lean();
  if (!zones.length) return null;

  const ranked = zones
    .map((z) => ({
      ...z,
      _priority: typeof z.priority === "number" ? z.priority : 0,
      _area: polygonArea(z.location?.coordinates),
    }))
    .sort((a, b) => {
      if (b._priority !== a._priority) return b._priority - a._priority;
      if (a._area !== b._area) return a._area - b._area;
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

  if (zones.length > 1) {
    console.warn("⚠️ Overlapping delivery zones detected:", {
      point: { lat: numericLat, lng: numericLng },
      zones: ranked.map((z) => ({
        id: z._id?.toString(),
        zone: z.zone,
        pharmacistId: z.pharmacistId?.toString?.() || z.pharmacistId,
        priority: z._priority,
        area: z._area,
      })),
    });
  }

  return ranked[0];
};

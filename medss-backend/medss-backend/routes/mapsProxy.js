// server/routes/mapsProxy.js
import express from "express";
import axios from "axios";
const router = express.Router();

// usage: /api/maps/distance?orig=lat,lng&dest=lat,lng
router.get("/distance", async (req, res) => {
  try {
    const { orig, dest } = req.query;
    if (!orig || !dest) return res.status(400).json({ error: "orig & dest required" });

    const key = process.env.GOOGLE_MAPS_API_KEY;
    if (!key) return res.status(500).json({ error: "Server missing google maps key" });

    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(
      orig
    )}&destinations=${encodeURIComponent(dest)}&key=${key}&mode=driving`;
    const r = await axios.get(url);
    return res.json(r.data);
  } catch (err) {
    console.error("mapsProxy err", err?.message || err);
    res.status(500).json({ error: "proxy failed" });
  }
});

export default router;

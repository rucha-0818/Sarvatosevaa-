import Prescription from "../models/Prescription.js";
import AreaZone from "../models/AreaZone.js";
import { io } from "../server.js";

export const uploadPrescription = async (req, res) => {
  try {
    // 🚀 ALIGNMENT: Destructure exactly what the frontend sends
    const { userArea, userEmail, lat, lng } = req.body;

    // 1. Find the Zone & Pharmacist mapping (e.g., area "pratibha nagar" -> zone "pratibha nagar")
    const mapping = await AreaZone.findOne({ 
      area: { $regex: new RegExp(`^${userArea?.trim()}$`, "i") } 
    });

    const targetZone = mapping ? mapping.zone : "general";
    const assignedPharmaId = mapping ? mapping.pharmacistId : null;

    // 2. Save using your Prescription Schema
    const newPrescription = new Prescription({
      userEmail: userEmail || "Guest",
      userArea: userArea || "general", // Stores "pratibha nagar"
      zone: targetZone,
      pharmacistId: assignedPharmaId,
      fileUrl: `/uploads/prescriptions/${req.file.filename}`,
      lat, lng
    });
    await newPrescription.save();

    // 3. TARGETED EMIT: Notify the specific Pharmacist Room
    const targetRoom = `pharma:${targetZone.trim().toLowerCase()}`;
    io.to(targetRoom).emit("NEW_PRESCRIPTION", {
      ...newPrescription._doc,
      id: newPrescription._id
    });

    console.log(`✅ SUCCESS: Routed to ${targetRoom} for ${userEmail}`);
    res.json({ success: true, zone: targetZone });

  } catch (error) {
    console.error("❌ Backend Error:", error);
    res.status(500).json({ success: false });
  }
};

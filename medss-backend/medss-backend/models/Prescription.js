import mongoose from "mongoose";

const prescriptionSchema = new mongoose.Schema({
  userEmail: String,
  userName: String,
  contactNumber: String,
  area: String, // Neighborhood name (e.g., "jadhavwadi")
  zone: { type: String, default: "general" }, // Mapped Zone (e.g., "pratibha nagar")
  pharmacistId: { type: mongoose.Schema.Types.ObjectId, ref: "Pharmacist" }, // Link to specific pharma
  fileUrl: String,
  lat: Number,
  lng: Number,
  uploadedAt: { type: Date, default: Date.now },
});

export default mongoose.model("Prescription", prescriptionSchema);

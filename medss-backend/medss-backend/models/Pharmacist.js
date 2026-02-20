import mongoose from "mongoose";

const pharmacistSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true },
  phone: String,

  area: { type: String, required: true },   // keep this
  areas: { type: [String], default: [] },   // ✅ ADD THIS

  password: { type: String, required: true },
  role: { type: String, default: "pharmacist" },
  createdAt: { type: Date, default: Date.now },
});


export default mongoose.model("Pharmacist", pharmacistSchema);

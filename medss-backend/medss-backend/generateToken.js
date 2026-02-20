import jwt from "jsonwebtoken";
import 'dotenv/config';

// Replace these with your pharmacist info
const pharmacist = {
  uid: "pharmacist001",
  name: "Rucha",
  role: "pharmacist",
  area: "r.k.nagar"
};

// Sign the token
const token = jwt.sign(pharmacist, process.env.JWT_SECRET, { expiresIn: "7d" });

console.log("✅ Pharmacist JWT:\n", token);

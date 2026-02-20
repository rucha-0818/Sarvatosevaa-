// checkPassword.js
import bcrypt from "bcrypt";

const plain = "admin@123"; // try the password you think is correct
const hash = "$2b$10$yaizZjvH6.3ttN1AT4qwjul.HC.8WvLCvPGCpXVejUK51itp3DFyi";

const result = await bcrypt.compare(plain, hash);
console.log(result ? "✅ Password matches" : "❌ Password mismatch");

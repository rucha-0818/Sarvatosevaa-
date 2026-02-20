import axios from "axios";

const API_BASE = "http://localhost:5000/api/staff/auth";


// Test Admin Login
const testAdminLogin = async () => {
  try {
    const res = await axios.post(`${API_BASE}/admin/login`, {
      email: "ruchachavan08@gmail.com",
      password: "rucha08" // make sure this matches the hashed password in DB
    });
    console.log("✅ Admin Login Success:", res.data);
  } catch (err) {
    console.error("❌ Admin Login Error:", err.response?.data || err.message);
  }
};

// Test Pharmacist Login
const testPharmacistLogin = async () => {
  try {
    const res = await axios.post(`${API_BASE}/pharmacist/login`, {
      email: "rucharanjit08@gmail.com",
      password: "rucha08"
    });
    console.log("✅ Pharmacist Login Success:", res.data);
  } catch (err) {
    console.error("❌ Pharmacist Login Error:", err.response?.data || err.message);
  }
};

// Run tests
(async () => {
  await testAdminLogin();
  await testPharmacistLogin();
})();

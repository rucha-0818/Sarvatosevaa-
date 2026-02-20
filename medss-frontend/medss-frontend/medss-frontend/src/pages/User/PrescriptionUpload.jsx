import { useState } from "react";
import API from "../../api";
import { toast, ToastContainer } from "react-toastify";

export default function PrescriptionUpload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
  if (!file) return;
  setLoading(true);

  navigator.geolocation.getCurrentPosition(async (pos) => {
    const formData = new FormData();
    
    // 🚀 THE FIX: Pull correctly from your storage keys shown in the image
    const storedArea = localStorage.getItem("area") || "general"; // Grabs "pratibha nagar"
    const storedEmail = localStorage.getItem("userEmail") || "Guest";
    const storedContact =
      localStorage.getItem("userContact") ||
      localStorage.getItem("userPhone") ||
      "";

    // Append text fields BEFORE the file for better server-side parsing
    formData.append("userArea", storedArea); 
    formData.append("userEmail", storedEmail);
    formData.append("contactNumber", storedContact);
    formData.append("lat", pos.coords.latitude);
    formData.append("lng", pos.coords.longitude);
    formData.append("file", file);

    console.log(`📤 Sending to Server: Area=${storedArea}, Email=${storedEmail}`);

    try {
      const res = await API.post("/prescriptions/upload", formData);
      if (res.data.success) {
        toast.success(`Sent to ${res.data.zone} Pharmacists!`);
        setFile(null);
      }
    } catch (err) {
      toast.error("Upload failed.");
    } finally {
      setLoading(false);
    }
  });
};


  return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <ToastContainer position="top-center" />
      <div style={{ border: "2px dashed #1a73e8", padding: "30px", borderRadius: "10px" }}>
        <h2>Upload Prescription</h2>
        <input 
          id="prescription-input" 
          type="file" 
          accept="image/*,.pdf" 
          onChange={(e) => setFile(e.target.files[0])} 
          style={{ margin: "20px 0" }} 
        />
        <br />
        <button 
          onClick={handleUpload} 
          disabled={loading} 
          style={{ padding: "10px 20px", backgroundColor: "#1a73e8", color: "white", borderRadius: "5px", border: "none", cursor: "pointer" }}
        >
          {loading ? "Notifying Pharmacist..." : "Upload & Notify"}
        </button>
      </div>
    </div>
  );
}

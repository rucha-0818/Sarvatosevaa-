import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck, FileText, RefreshCcw } from "lucide-react";

const sectionStyle = {
  background: "#ffffff",
  border: "1px solid #e5e7eb",
  borderRadius: "12px",
  padding: "16px",
  marginBottom: "12px",
};

export default function LegalInfo() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: "100vh", background: "#f3f4f6" }}>
      <header
        style={{
          background: "linear-gradient(135deg, #1dcdb7, #15b8a5)",
          padding: "16px 14px 20px",
          color: "#fff",
        }}
      >
        <div style={{ maxWidth: "980px", margin: "0 auto", display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={() => navigate("/user/profile")}
            aria-label="Back to profile"
            style={{
              width: "38px",
              height: "38px",
              border: "none",
              borderRadius: "10px",
              background: "rgba(255,255,255,0.18)",
              color: "#fff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700 }}>Legal Information</h1>
        </div>
      </header>

      <main style={{ maxWidth: "980px", margin: "0 auto", padding: "18px 14px 24px" }}>
        <section style={sectionStyle}>
          <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={18} />
            Privacy Policy
          </h3>
          <p style={{ marginBottom: 0, color: "#374151" }}>
            We securely process your personal and prescription details only for order fulfillment, pharmacist
            verification, delivery, and required compliance operations.
          </p>
        </section>

        <section style={sectionStyle}>
          <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <FileText size={18} />
            Terms of Service
          </h3>
          <p style={{ marginBottom: 0, color: "#374151" }}>
            Prescription medicines are dispensed only against valid prescriptions and subject to pharmacist review.
            Availability, delivery timelines, and pricing may vary by location and stock.
          </p>
        </section>

        <section style={sectionStyle}>
          <h3 style={{ marginTop: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <RefreshCcw size={18} />
            Cancellation and Returns
          </h3>
          <p style={{ marginBottom: 0, color: "#374151" }}>
            Orders can be cancelled before dispatch. Returns are accepted only for incorrect, damaged, or compromised
            products as per medicine safety regulations.
          </p>
        </section>
      </main>
    </div>
  );
}

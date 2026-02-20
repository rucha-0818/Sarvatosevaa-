import React from "react";
import { useNavigate } from "react-router-dom";
import "./LandingPage.css";

function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-container">
      {/* 🎬 Full Page Background Video */}
      <video autoPlay muted loop playsInline className="background-video">
        <source src="/assets/hero-bg.mp4" type="video/mp4" />
      </video>

      {/* Dark overlay for readability */}
      <div className="page-overlay"></div>

      {/* Navbar Space Fix (if Navbar is fixed) */}
      <div style={{ height: "70px" }}></div>

    {/* 🏠 Hero Section */}
<section id="home" className="hero-section">
  <div className="hero-content">
    <h1>
      Medicines Delivered Fast with{" "}
      <span className="brand">SarvatoSevaa</span>
    </h1>
    <p>
      Your trusted online medicine delivery service in Kolhapur.
      We connect you with licensed local pharmacies and deliver
      genuine medicines safely to your doorstep.
    </p>
    <button className="cta-button" onClick={() => navigate("/user/login")}>
      Order Medicines
    </button>
  </div>
</section>

{/* 🧭 About Section */}
<section id="about" className="about-section">
  <h2>About SarvatoSevaa</h2>
  <p>
    SarvatoSevaa is a hyperlocal online medicine delivery platform
    serving Kolhapur. We partner with licensed pharmacies to source
    genuine medicines and deliver them directly to your home.
    <br /><br />
    Our mission is to make essential medicines easily accessible,
    especially for senior citizens and patients who need regular
    medication, without the hassle of visiting multiple pharmacies.
  </p>
</section>

{/* 🌱 Why Section */}
<section id="why" className="why-section">
  <h2>Why Choose SarvatoSevaa?</h2>
  <div className="why-cards">
    <div className="why-card">
      <h3>🏥 Licensed Pharmacy Network</h3>
      <p>
        Medicines sourced only from verified and licensed pharmacies
        in Kolhapur.
      </p>
    </div>
    <div className="why-card">
      <h3>🚚 Fast Local Delivery</h3>
      <p>
        Quick and reliable doorstep delivery across Kolhapur with
        same-day options.
      </p>
    </div>
    <div className="why-card">
      <h3>💊 Genuine Medicines</h3>
      <p>
        100% authentic medicines supplied by trusted local
        pharmacists.
      </p>
    </div>
  </div>
</section>

{/* 🌍 Footer */}
<footer className="footer">
  <p>
    © {new Date().getFullYear()} SarvatoSevaa | Medicine Delivery from Licensed Pharmacies in Kolhapur
  </p>
</footer>

    </div>
  );
}

export default LandingPage;

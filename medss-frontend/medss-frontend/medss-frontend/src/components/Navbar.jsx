import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import HomeIcon from "@mui/icons-material/Home";
import InfoIcon from "@mui/icons-material/Info";
import CommentRoundedIcon from "@mui/icons-material/CommentRounded";
import PersonIcon from "@mui/icons-material/Person";
import "./Navbar.css";

const Navbar = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  // Change navbar style on scroll
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleScrollTo = (id) => {
    const section = document.getElementById(id);
    if (section) section.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav className={`navbar ${scrolled ? "scrolled" : ""}`}>
      <div className="nav-logo" onClick={() => navigate("/")}>
        <img
          src=""
          alt="SarvatoSeva Logo"
        />
      </div>

      <div className="navbar-links">
        <button onClick={() => handleScrollTo("home")}>
          <HomeIcon /> Home
        </button>
        <button onClick={() => handleScrollTo("about")}>
          <InfoIcon /> About Us
        </button>
        <button onClick={() => handleScrollTo("why")}>
          <CommentRoundedIcon /> Our Services
        </button>
        
      </div>
    </nav>
  );
};

export default Navbar;

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Bell,
  CircleHelp,
  Scale,
  BadgePercent,
} from "lucide-react";
import "./Profile.css";

const PROFILE_SECTIONS_URL = "http://localhost:5000/api/user/profile/sections";
const PROFILE_URL = "http://localhost:5000/api/user/profile";
const DELIVERY_ISSUES_URL = "http://localhost:5000/api/user/delivery-issues";

const defaultSections = {
  myOrders: { count: 0, latest: null },
  myPrescriptions: { count: 0, latest: null },
  helpSupport: { phone: "", email: "", whatsapp: "", hours: "" },
  deliveryIssues: [],
};

const faqData = [
  {
    question: "What is Sarvatosevaa?",
    answer:
      "Sarvatosevaa is a medicine delivery service in Kolhapur that connects customers with licensed local pharmacists and delivers medicines safely to their doorstep.",
  },
  {
    question: "How does Sarvatosevaa work?",
    answer:
      "You place an order online, upload a prescription if required, a licensed pharmacist verifies the order, and the medicines are packed and delivered to your home.",
  },
  {
    question: "Do you have your own pharmacy?",
    answer:
      "No. Sarvatosevaa partners with licensed pharmacies in Kolhapur. Orders are fulfilled by authorized pharmacists.",
  },
  {
    question: "Do I need a prescription to order medicines?",
    answer:
      "Yes. For prescriped medicines, a valid doctor’s prescription is required as per Indian pharmacy regulations.",
  },
  {
    question: "How long does delivery take?",
    answer:
      "Most orders are delivered within 30 to 90 minutes. Urgent medicines will be delivered within as early as possible depending on availability and location.",
  },
  {
    question: "Are the medicines genuine and safe?",
    answer:
      "Yes. All medicines are supplied by licensed pharmacists and sourced from authorized distributors. Each order is checked before delivery.",
  },
  {
    question: "Do you deliver emergency medicines?",
    answer:
      "Yes. If the medicine is available with our partner pharmacists, we try to deliver it as quickly as possible.",
  },
  {
    question: "What payment methods are available?",
    answer:
      "We accept UPI, debit cards, credit cards, net banking, and cash on delivery where available.",
  },
  {
    question: "Can I cancel or return my order?",
    answer:
      "Orders can be cancelled before dispatch. Returns are allowed only for damaged or incorrect items due to safety regulations.",
  },
  {
    question: "Which areas do you serve?",
    answer:
      "Sarvatosevaa currently serves select areas in Kolhapur. Enter your pincode on the website to check availability.",
  },
  {
    question: "Is my prescription data secure?",
    answer:
      "Yes. Your medical and personal information is stored securely and used only for order processing.",
  },
  {
    question: "How can I contact customer support?",
    answer:
      "You can contact us through phone, email, or the contact form available on the website.",
  },
];

export default function Profile() {
  const navigate = useNavigate();
  const email = localStorage.getItem("userEmail");

  const [user, setUser] = useState({
    name: "",
    email: "",
    contact: "",
    address: "",
  });
  const [editMode, setEditMode] = useState(false);
  const [sections, setSections] = useState(defaultSections);
  const [issueForm, setIssueForm] = useState({
    issueType: "Late Delivery",
    customIssueType: "",
    orderId: "",
    message: "",
  });

  const supportWhatsappLink = useMemo(() => {
    const digits = (sections.helpSupport.whatsapp || sections.helpSupport.phone || "").replace(/[^\d]/g, "");
    return digits ? `https://api.whatsapp.com/send?phone=${digits}` : "";
  }, [sections.helpSupport.phone, sections.helpSupport.whatsapp]);

  const fetchProfile = useCallback(async () => {
    const res = await fetch(`${PROFILE_URL}/${encodeURIComponent(email)}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Failed to load profile");
    }
    setUser({
      name: data.name || "",
      email: data.email || "",
      contact: data.contact || "",
      address: data.address || "",
    });
    localStorage.setItem("userContact", data.contact || "");
  }, [email]);

  const fetchProfileSections = useCallback(async () => {
    const res = await fetch(`${PROFILE_SECTIONS_URL}/${encodeURIComponent(email)}`);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Failed to load profile sections");
    }
    setSections({
      myOrders: data.myOrders || defaultSections.myOrders,
      myPrescriptions: data.myPrescriptions || defaultSections.myPrescriptions,
      helpSupport: data.helpSupport || defaultSections.helpSupport,
      deliveryIssues: Array.isArray(data.deliveryIssues) ? data.deliveryIssues : [],
    });
  }, [email]);

  useEffect(() => {
    if (!email) {
      navigate("/user/login");
      return;
    }

    Promise.all([fetchProfile(), fetchProfileSections()]).catch((err) => {
      toast.error(err.message || "Failed to load profile data");
    });
  }, [email, fetchProfile, fetchProfileSections, navigate]);

  const handleChange = (e) => {
    setUser({ ...user, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    try {
      const res = await fetch(`${PROFILE_URL}/${encodeURIComponent(email)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: user.name,
          contact: user.contact,
          address: user.address,
          newEmail: user.email,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        toast.success("Profile updated successfully");
        localStorage.setItem("userEmail", user.email);
        localStorage.setItem("userName", user.name);
        localStorage.setItem("userContact", user.contact || "");
        setEditMode(false);
      } else {
        toast.error(data.message || "Failed to update profile");
      }
    } catch {
      toast.error("Server error updating profile");
    }
  };

  const handleIssueChange = (e) => {
    setIssueForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleIssueSubmit = async () => {
    if (!issueForm.message.trim()) {
      toast.error("Please describe your delivery issue");
      return;
    }
    if (issueForm.issueType === "Other" && !issueForm.customIssueType.trim()) {
      toast.error("Please specify your issue type");
      return;
    }

    try {
      const payload = {
        email,
        issueType:
          issueForm.issueType === "Other"
            ? issueForm.customIssueType.trim()
            : issueForm.issueType,
        message: issueForm.message.trim(),
      };
      if (issueForm.orderId.trim()) {
        payload.orderId = issueForm.orderId.trim();
      }

      const res = await fetch(DELIVERY_ISSUES_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to submit issue");
      }

      toast.success("Delivery issue submitted");
      setIssueForm({
        issueType: "Late Delivery",
        customIssueType: "",
        orderId: "",
        message: "",
      });
      fetchProfileSections();
    } catch (err) {
      toast.error(err.message || "Failed to submit issue");
    }
  };

  const logout = () => {
    [
      "token",
      "role",
      "cart",
      "cartZone",
      "userZone",
      "userEmail",
      "userName",
      "userArea",
      "userAddress",
      "userCoords",
      "userLat",
      "userLng",
    ].forEach((key) => localStorage.removeItem(key));
    navigate("/");
  };

  const openSupport = () => {
    if (supportWhatsappLink) {
      window.open(supportWhatsappLink, "_blank", "noopener,noreferrer");
      return;
    }
    toast.info("Support WhatsApp is not available right now");
  };

  return (
    <div className="profile-shell">
      <header className="profile-topbar">
        <div className="profile-top-row">
          <button className="icon-btn" aria-label="Back to home" onClick={() => navigate("/user/home")}>
            <ArrowLeft size={20} />
          </button>
          <h1 className="profile-title">Account</h1>
        </div>
      </header>

      <main className="profile-page">
        <div className="profile-mobile-wrap">
          <section className="signin-card">
            <div className="signin-icon">
              <UserRound size={28} />
            </div>
            <div className="signin-content">
              <h2>{user.name ? `Welcome, ${user.name}` : "Sign in/Sign up"}</h2>
              <p>
                {user.email
                  ? user.email
                  : "To order medicines, health products, book tests, consult doctor, track orders & more"}
              </p>
            </div>
          </section>

          <button className="signin-btn" onClick={() => (user.email ? setEditMode(true) : navigate("/user/login"))}>
            {user.email ? "Edit Profile" : "Sign in/Sign up"}
          </button>

          <section className="profile-menu">
            <button className="menu-row" onClick={() => navigate("/user/orders")}>
              <div className="menu-left">
                <Bell size={18} />
                <span>Notification</span>
              </div>
              <span className="menu-pill">{sections.myOrders.count} new</span>
            </button>

            <button className="menu-row" onClick={openSupport}>
              <div className="menu-left">
                <CircleHelp size={18} />
                <span>Help & support</span>
              </div>
            </button>

            <button className="menu-row" onClick={() => navigate("/user/legal")}>
              <div className="menu-left">
                <Scale size={18} />
                <span>Legal Information</span>
              </div>
            </button>
          </section>

          <section className="promo-card">
            <div className="promo-text">
              <h3>Enjoy 10% OFF on medicines & free delivery on 1st order</h3>
              
              <button className="promo-btn" onClick={() => navigate("/user/home")}>
                Start Shopping
              </button>
            </div>
            <div className="promo-icon-wrap">
              <BadgePercent size={34} />
            </div>
          </section>

          <section className="profile-card">
            <h3>Profile Details</h3>

            <div className="profile-grid">
              <div className="form-field">
                <label>Name</label>
                <input
                  type="text"
                  name="name"
                  value={user.name}
                  onChange={handleChange}
                  disabled={!editMode}
                />
              </div>

              <div className="form-field">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={user.email}
                  onChange={handleChange}
                  disabled={!editMode}
                />
              </div>

              <div className="form-field">
                <label>Contact Number</label>
                <input
                  type="text"
                  name="contact"
                  value={user.contact}
                  onChange={handleChange}
                  disabled={!editMode}
                />
              </div>

              <div className="form-field full-width">
                <label>Address</label>
                <textarea
                  name="address"
                  value={user.address}
                  onChange={handleChange}
                  disabled={!editMode}
                />
              </div>
            </div>

            <div className="profile-actions">
              {editMode ? (
                <>
                  <button className="btn primary" onClick={handleSave}>
                    Save
                  </button>
                  <button className="btn ghost" onClick={() => setEditMode(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button className="btn primary" onClick={() => setEditMode(true)}>
                  Edit Profile
                </button>
              )}
            </div>
          </section>

          <section className="profile-card">
            <h3>Quick Access</h3>
            <div className="profile-shortcuts">
              <button className="btn ghost dark" onClick={() => navigate("/user/orders")}>
                My Orders ({sections.myOrders.count})
              </button>
              <button className="btn ghost dark" onClick={() => navigate("/user/orders#prescriptions")}>
                My Prescriptions ({sections.myPrescriptions.count})
              </button>
              <button className="btn danger" onClick={logout}>
                Logout
              </button>
            </div>
          </section>

          <section className="profile-card">
            <section className="profile-subsection">
              <h3>Help and Support</h3>
              <p>Phone: {sections.helpSupport.phone || "N/A"}</p>
              <p>Email: {sections.helpSupport.email || "N/A"}</p>
              
              <div className="subsection-actions">
                {sections.helpSupport.phone ? (
                  <a className="btn ghost" href={`tel:${sections.helpSupport.phone}`}>
                    Call Support
                  </a>
                ) : null}
                {supportWhatsappLink ? (
                  <a className="btn ghost" href={supportWhatsappLink} target="_blank" rel="noopener noreferrer">
                    WhatsApp Support
                  </a>
                ) : null}
              </div>
            </section>

            <section className="profile-subsection">
              <h3>FAQ</h3>
              <div className="faq-list">
                {faqData.map((item) => (
                  <div key={item.question} className="faq-item">
                    <h4>{item.question}</h4>
                    <p>{item.answer}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="profile-subsection">
              <h3>Delivery Issues</h3>
              <div className="issue-form">
                <div className="form-field">
                  <label>Issue Type</label>
                  <select name="issueType" value={issueForm.issueType} onChange={handleIssueChange}>
                    <option>Late Delivery</option>
                    <option>Wrong Items Delivered</option>
                    <option>Damaged Package</option>
                    <option>Missing Items</option>
                    <option>Other</option>
                  </select>
                </div>
                {issueForm.issueType === "Other" ? (
                  <div className="form-field">
                    <label>Other Issue Type</label>
                    <input
                      type="text"
                      name="customIssueType"
                      value={issueForm.customIssueType}
                      onChange={handleIssueChange}
                      placeholder="Enter issue type"
                    />
                  </div>
                ) : null}
                <div className="form-field">
                  <label>Order ID (optional)</label>
                  <input
                    type="text"
                    name="orderId"
                    value={issueForm.orderId}
                    onChange={handleIssueChange}
                    placeholder="Enter order id"
                  />
                </div>
                <div className="form-field full-width">
                  <label>Description</label>
                  <textarea
                    name="message"
                    value={issueForm.message}
                    onChange={handleIssueChange}
                    placeholder="Describe your issue"
                  />
                </div>
                <button className="btn primary" onClick={handleIssueSubmit}>
                  Submit Issue
                </button>
              </div>

              <div className="issues-list">
                {sections.deliveryIssues.length === 0 ? (
                  <p>No delivery issues raised yet.</p>
                ) : (
                  sections.deliveryIssues.map((issue) => (
                    <div className="issue-item" key={issue._id}>
                      <div className="issue-top">
                        <strong>{issue.issueType}</strong>
                        <span className={`issue-status ${String(issue.status || "").toLowerCase()}`}>
                          {issue.status}
                        </span>
                      </div>
                      <p>{issue.message}</p>
                      <small>{new Date(issue.createdAt).toLocaleString()}</small>
                    </div>
                  ))
                )}
              </div>
            </section>
          </section>
        </div>
      </main>
    </div>
  );
}

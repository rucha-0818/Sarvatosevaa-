import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";

export default function CheckoutPage() {
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showOOS, setShowOOS] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");

  // 🔹 Delivery state (dynamic now)
  const [deliveryFee, setDeliveryFee] = useState(30);
  const [totalAmount, setTotalAmount] = useState(0);

  const navigate = useNavigate();
  const { cart, subtotal, clearCart } = useCart();

  const userToken = localStorage.getItem("token");

  // 🔹 Update total when subtotal changes
  useEffect(() => {
    setTotalAmount((Number(subtotal) || 0) + deliveryFee);
  }, [subtotal, deliveryFee]);

  /* ---------------- LOCATION ---------------- */
  const getStoredLocation = () => {
    const addressData = localStorage.getItem("userAddress");
    const coordsData = localStorage.getItem("userCoords");

    let finalAddress = addressData || "No address selected";
    let finalLat = null;
    let finalLng = null;

    try {
      if (coordsData) {
        const parsed = JSON.parse(coordsData);
        finalLat = parsed.lat;
        finalLng = parsed.lng;
      }
    } catch {}

    return {
      address: finalAddress,
      lat: finalLat ? Number(finalLat) : null,
      lng: finalLng ? Number(finalLng) : null,
    };
  };

  const { address: rawAddress, lat, lng } = getStoredLocation();

  /* ---------------- LOGIN GUARD ---------------- */
  useEffect(() => {
    if (!userToken) {
      toast.error("Please login to place an order");
      navigate("/user/login");
    }
  }, [userToken, navigate]);

  /* ---------------- FETCH PAYMENT METHODS ---------------- */
  useEffect(() => {
    axios
      .get("http://localhost:5000/api/payment-config/payment-methods")
      .then((res) => setMethods(res.data))
      .catch(() =>
        axios
          .get("http://localhost:5000/api/payment-methods")
          .then((res) => setMethods(res.data))
          .catch(() => toast.error("Failed to load payment methods"))
      );
  }, []);

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  /* ---------------- CREATE ORDER ---------------- */
  const createOrder = async (paymentMode, zoneRes) => {
    const getId = (item) => item._id || item.id || item.medicineId;

    const validItems = cart.filter((i) => {
      const id = getId(i);
      return id && i.name && !isNaN(Number(i.price));
    });

    if (validItems.length === 0) {
      throw new Error(
        "Your cart contains invalid items. Please refresh your cart."
      );
    }

    const orderPayload = {
      items: validItems.map((i) => ({
        medicineId: getId(i),
        medicineName: i.name,
        name: i.name,
        price: Number(i.price),
        quantity: Number(i.qty || i.quantity || 1),
      })),
      address: {
        fullAddress: rawAddress,
        lat,
        lng,
      },
      billing: {
        subtotal: Number(subtotal || 0),
        deliveryCharge: deliveryFee, // backend will override if first order
      },
      paymentMode,
      zone: zoneRes.zone,
      pharmacistId: zoneRes.pharmacistId,
    };

    const res = await axios.post(
      "http://localhost:5000/api/user/orders",
      orderPayload,
      {
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
      }
    );

    // 🔹 Update delivery + total from backend
    setDeliveryFee(res.data.order.deliveryCharge);
    setTotalAmount(res.data.order.totalAmount);

    return res.data.order._id;
  };

  /* ---------------- HANDLE PAYMENT ---------------- */
  const handlePayment = async (method) => {
    if (loading) return;
    if (!userToken) return toast.error("Please login to place an order");
    if (!cart || cart.length === 0) return toast.error("Your cart is empty");
    if (!lat || !lng)
      return toast.error("Please select a valid delivery address.");

    setLoading(true);

    try {
      const zoneRes = await axios
        .post("http://localhost:5000/api/location/resolve-zone", {
          lat,
          lng,
        })
        .then((res) => res.data);

      const methodCode = String(method.code || "").toUpperCase();
      const methodType = String(method.method || "").toUpperCase();
      const mode =
        methodCode === "COD" || methodType === "COD"
          ? "COD"
          : "ONLINE";

      if (mode === "COD") {
        const orderId = await createOrder("COD", zoneRes);
        clearCart();
        toast.success("Order placed successfully!");
        navigate(`/user/track/${orderId}`);
        return;
      }

      const canLoadRazorpay = await loadRazorpayScript();
      if (!canLoadRazorpay) {
        toast.error("Unable to load payment gateway");
        return;
      }

      const keyRes = await axios.get(
        "http://localhost:5000/api/payment-methods/key"
      );
      const keyId = keyRes.data?.keyId;

      const paymentOrderRes = await axios.post(
        "http://localhost:5000/api/payment-methods/create-order",
        { amount: totalAmount }
      );

      const paymentOrder = paymentOrderRes.data;

      const options = {
        key: keyId,
        amount: paymentOrder.amount,
        currency: "INR",
        name: "Medss",
        description: "Medicine Order Payment",
        order_id: paymentOrder.id,
        handler: async () => {
          const orderId = await createOrder("ONLINE", zoneRes);
          clearCart();
          toast.success("Payment successful. Order placed!");
          navigate(`/user/track/${orderId}`);
        },
        prefill: {
          name: localStorage.getItem("userName") || "",
          email: localStorage.getItem("userEmail") || "",
        },
        theme: { color: "#00a8a8" },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error("Order placement failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 450, margin: "50px auto", padding: 25 }}>
      <h2 style={{ textAlign: "center" }}>Checkout</h2>

      <div
        style={{
          background: "#f8f9fa",
          padding: 15,
          borderRadius: 10,
          border: "1px solid #ddd",
          marginBottom: 20,
        }}
      >
        <p style={{ fontSize: "0.85rem", color: "#666" }}>
          Delivery to:
        </p>
        <p style={{ fontWeight: "bold" }}>{rawAddress}</p>
      </div>

      {/* 🔹 Free delivery message */}
      {deliveryFee === 0 && (
        <p style={{ color: "green", fontWeight: "bold" }}>
          🎉 Free delivery on your first order!
        </p>
      )}

      <p style={{ fontWeight: "bold", marginBottom: 15 }}>
        Select Payment Method:
      </p>

      {methods.map((m) => (
        <div
          key={m._id || m.code}
          onClick={() => handlePayment(m)}
          style={{
            padding: 18,
            border: "2px solid #eee",
            borderRadius: 12,
            marginBottom: 12,
            cursor: "pointer",
          }}
        >
          {m.displayName}
        </div>
      ))}

      <div
        style={{
          marginTop: 25,
          borderTop: "1px solid #eee",
          paddingTop: 15,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "1.2rem",
            fontWeight: "bold",
          }}
        >
          <span>Total Payable:</span>
          <span>₹{totalAmount.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import "./Invoice.css";

export default function Invoice() {
  const { orderId } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get(`http://localhost:5000/api/user/orders/invoice/${orderId}`)
      .then((res) => {
        const payload = res?.data?.invoice || res?.data;
        setInvoice(payload || null);
        setError("");
      })
      .catch((err) => {
        setInvoice(null);
        setError(err?.response?.data?.message || "Failed to load invoice");
      });
  }, [orderId]);

  if (error) return <p className="loading">{error}</p>;
  if (!invoice) return <p className="loading">Loading invoice...</p>;

  return (
    <div className="invoice-container">
      <h2>Invoice</h2>

      <div className="invoice-meta">
        <p>
          <b>Invoice No:</b> {invoice.invoiceNumber}
        </p>
        <p>
          <b>Date:</b> {invoice.createdAt ? new Date(invoice.createdAt).toLocaleDateString() : "N/A"}
        </p>
        <p>
          <b>Payment:</b> {invoice.paymentMode || "N/A"}
        </p>
      </div>

      <div className="invoice-address">
        <p>
          <b>Customer:</b> {invoice.userName || "Customer"}
        </p>
        <p>
          <b>Address:</b> {invoice.address || "N/A"}
        </p>
      </div>

      <table className="invoice-table">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Price</th>
          </tr>
        </thead>
        <tbody>
          {(invoice.items || []).map((item, i) => (
            <tr key={i}>
              <td>{item.name}</td>
              <td>{item.quantity}</td>
              <td>Rs.{item.price}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="invoice-summary">
        <p>Subtotal: Rs.{invoice.subtotal ?? 0}</p>
        <p>Delivery: Rs.{invoice.deliveryCharge ?? 0}</p>
        <p>Handling: Rs.{invoice.handlingFee ?? 0}</p>
        <p>Tax: Rs.{invoice.tax ?? 0}</p>

        {(invoice.discount || 0) > 0 && <p className="discount">Discount: -Rs.{invoice.discount}</p>}

        <h3>Total Paid: Rs.{invoice.totalAmount ?? 0}</h3>
      </div>

      <button className="print-btn" onClick={() => window.print()}>
        Print Invoice
      </button>
    </div>
  );
}

// src/pages/Wallet.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const API = "http://localhost:5000";

export default function Wallet() {
  const [wallet, setWallet] = useState(null);
  const [txs, setTxs] = useState([]);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [loading, setLoading] = useState(true);

  const headers = () => ({
    Authorization: `Bearer ${localStorage.getItem("deliveryToken")}`,
  });

  const loadWallet = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/wallet/me`, { headers: headers() });
      setWallet(res.data.wallet);
      setTxs(res.data.txs || []);
    } catch (err) {
      console.error("Failed to load wallet", err?.response?.data || err);
      toast.error("Failed to load wallet");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const submitWithdraw = async () => {
    const amount = Number(withdrawAmount);
    if (!amount || amount <= 0) return toast.error("Enter valid amount");
    try {
      const res = await axios.post(
        `${API}/api/wallet/withdraw`,
        { amount },
        { headers: headers() }
      );
      toast.success(res.data.message || "Withdraw request submitted");
      setWithdrawAmount("");
      loadWallet();
    } catch (err) {
      console.error("Withdraw error", err?.response?.data || err);
      toast.error(err?.response?.data?.message || "Withdraw failed");
    }
  };

  if (loading) return <div>Loading wallet...</div>;
  if (!wallet) return <div>No wallet data</div>;

  return (
    <div style={{ padding: 20 }}>
      <h2>Wallet</h2>

      <div style={{ marginBottom: 12 }}>
        <h3>Balance: ₹{wallet.balance?.toFixed(2)}</h3>
        <div>Total Earned: ₹{wallet.totalEarned?.toFixed(2)}</div>
        <div>Total Withdrawn: ₹{wallet.totalWithdrawn?.toFixed(2)}</div>
      </div>

      <div style={{ marginTop: 20, marginBottom: 20 }}>
        <input
          type="number"
          value={withdrawAmount}
          onChange={(e) => setWithdrawAmount(e.target.value)}
          placeholder="Withdraw amount"
          style={{ padding: 8, marginRight: 8 }}
        />
        <button onClick={submitWithdraw}>Request Withdraw</button>
      </div>

      <h3>Transactions</h3>
      <div>
        {txs.length === 0 && <div>No transactions yet.</div>}
        {txs.map((tx) => (
          <div key={tx._id} style={{ borderBottom: "1px solid #eee", padding: 10 }}>
            <div>
              <b>{tx.type}</b> — ₹{Number(tx.amount).toFixed(2)}{" "}
              <span style={{ color: "#888", marginLeft: 8 }}>{tx.status}</span>
            </div>
            <div style={{ fontSize: 13, color: "#555" }}>{tx.note}</div>
            <div style={{ fontSize: 12, color: "#999" }}>
              {new Date(tx.createdAt).toLocaleString()}
            </div>
            {tx.orderId && <div style={{ fontSize: 12 }}>Order: {String(tx.orderId).slice(-6)}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

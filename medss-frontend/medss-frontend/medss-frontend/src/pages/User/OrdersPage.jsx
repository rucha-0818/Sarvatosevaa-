import { useEffect, useState } from "react";
import { auth } from "../../firebaseConfig";
import API, { authHeader } from "../../api";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const fetchOrders = async () => {
      const user = auth.currentUser;
      if (!user) return;
      const headers = await authHeader(user);
      const res = await API.get(`/orders/user/${user.uid}`, { headers });
      setOrders(res.data);
    };
    fetchOrders();
  }, []);

  return (
    <div>
      <h2>My Orders</h2>
      {orders.map((o) => (
        <div key={o._id}>
          <p>Order ID: {o._id}</p>
          <p>Status: {o.status}</p>
          <p>Total: ₹{o.totalAmount}</p>
          <button
  onClick={() => navigate(`/user/invoice/${o._id}`)}
  className="btn secondary"
>
  View Invoice
</button>

        </div>
        
      ))}
    </div>
  );
}

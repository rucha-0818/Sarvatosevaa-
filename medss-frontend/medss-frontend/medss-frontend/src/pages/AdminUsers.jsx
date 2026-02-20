import React, { useEffect, useState } from "react";
import axios from "axios";

export default function AdminUsers() {
  const API = "http://localhost:5000";
  const [users, setUsers] = useState([]);

  const loadData = async () => {
    const res = await axios.get(`${API}/admin/users`);
    setUsers(res.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="admin-page-container">
      <h2>Users Management</h2>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Area</th>
          </tr>
        </thead>

        <tbody>
          {users.map((u) => (
            <tr key={u._id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>{u.phone}</td>
              <td>{u.area}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

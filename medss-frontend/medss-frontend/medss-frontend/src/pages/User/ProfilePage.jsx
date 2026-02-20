import { useEffect, useState } from "react";
import { auth } from "../../firebaseConfig";
import API, { authHeader } from "../../api";

export default function ProfilePage() {
  const [userData, setUserData] = useState({});

  useEffect(() => {
    const loadProfile = async () => {
      const user = auth.currentUser;
      if (!user) return;
      const headers = await authHeader(user);
      const res = await API.get(`/user/profile/${user.uid}`, { headers });
      setUserData(res.data);
    };
    loadProfile();
  }, []);

  return (
    <div>
      <h2>Profile</h2>
      <p>Name: {userData.name}</p>
      <p>Email: {userData.email}</p>
    </div>
  );
}

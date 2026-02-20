import React from "react";
import { useNavigate } from "react-router-dom";
import "./RoleSelect.css"; // optional, for custom fade-in animation

export default function RoleSelect() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gradient-to-br from-blue-50 to-blue-100 font-poppins text-center animate-fadeIn">
      {/* 🩺 Card container */}
      <div className="bg-white shadow-xl rounded-3xl p-10 w-[90%] max-w-lg">
        <h1 className="text-3xl md:text-4xl font-bold text-blue-600 mb-3">
          💊 Online Medicines Ordering System
        </h1>
        <p className="text-gray-600 mb-8 text-base">
          Select your role to continue
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-6">
          <button
            onClick={() => navigate("/user/login")}
            className="px-8 py-4 bg-blue-500 text-white rounded-2xl shadow-md hover:bg-blue-600 transition-all transform hover:-translate-y-1 hover:shadow-lg font-semibold"
          >
            👤 Continue as Customer
          </button>

          <button
            onClick={() => navigate("/staff/login")}
            className="px-8 py-4 bg-green-500 text-white rounded-2xl shadow-md hover:bg-green-600 transition-all transform hover:-translate-y-1 hover:shadow-lg font-semibold"
          >
            🧑‍⚕️ Continue as Staff
          </button>
        </div>
      </div>
    </div>
  );
}

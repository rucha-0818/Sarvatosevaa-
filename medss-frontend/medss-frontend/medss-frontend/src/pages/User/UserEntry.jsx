import { useNavigate } from "react-router-dom";

export default function UserEntry() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gradient-to-br from-blue-50 to-blue-100 font-poppins text-center">
      <div className="bg-white shadow-xl rounded-3xl p-10 w-[90%] max-w-lg">
        <h1 className="text-3xl font-bold text-blue-600 mb-3">
          💊 Online Medicines Ordering System
        </h1>

        <p className="text-gray-600 mb-8">
          Customer Portal
        </p>

        <button
          onClick={() => navigate("/user/login")}
          className="px-8 py-4 bg-blue-500 text-white rounded-2xl shadow-md hover:bg-blue-600 transition-all font-semibold w-full"
        >
          👤 Continue as Customer
        </button>
      </div>
    </div>
  );
}

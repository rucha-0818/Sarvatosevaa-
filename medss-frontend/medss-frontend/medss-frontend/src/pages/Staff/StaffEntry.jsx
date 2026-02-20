import { useNavigate } from "react-router-dom";

export default function StaffEntry() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gradient-to-br from-green-50 to-green-100 font-poppins text-center">
      <div className="bg-white shadow-xl rounded-3xl p-10 w-[90%] max-w-lg">
        <h1 className="text-3xl font-bold text-green-600 mb-3">
          🧑‍⚕️ Staff Portal
        </h1>

        <p className="text-gray-600 mb-8">
          Select your staff role
        </p>

        <div className="flex flex-col gap-4">
          <button
            onClick={() => navigate("/admin/login")}
            className="px-8 py-4 bg-black text-white rounded-xl"
          >
            👨‍💼 Admin
          </button>

          <button
            onClick={() => navigate("/pharmacist/login")}
            className="px-8 py-4 bg-green-500 text-white rounded-xl"
          >
            💊 Pharmacist
          </button>

          <button
            onClick={() => navigate("/delivery/login")}
            className="px-8 py-4 bg-blue-500 text-white rounded-xl"
          >
            🚚 Delivery Boy
          </button>
        </div>
      </div>
    </div>
  );
}

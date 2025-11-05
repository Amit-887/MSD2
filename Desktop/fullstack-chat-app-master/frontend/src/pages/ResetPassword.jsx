import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";

const ResetPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = location.state?.token;
    if (t) setToken(t);
  }, [location.state]);

  const submit = async (e) => {
    e.preventDefault();
    if (!token || !password) return toast.error("Token and password are required");
    setLoading(true);
    try {
      await axiosInstance.post("/auth/reset-password", { token, password });
      toast.success("Password reset successfully. Please sign in.");
      navigate("/login");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen pt-20">
      <div className="container mx-auto px-4 max-w-md">
        <h1 className="text-2xl font-semibold mb-4">Reset password</h1>
        <form onSubmit={submit} className="space-y-4">
          <input
            type="text"
            className="input input-bordered w-full"
            placeholder="Paste reset token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <input
            type="password"
            className="input input-bordered w-full"
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Please wait..." : "Reset password"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;

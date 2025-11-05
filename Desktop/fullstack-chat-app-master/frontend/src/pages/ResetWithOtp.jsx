import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";

const ResetWithOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const e = location.state?.email;
    if (e) setEmail(e);
  }, [location.state]);

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !otp || !password) return toast.error("All fields are required");
    setLoading(true);
    try {
      await axiosInstance.post("/auth/reset-with-otp", { email, otp, password });
      toast.success("Password reset successfully. Please sign in.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen pt-20">
      <div className="container mx-auto px-4 max-w-md">
        <h1 className="text-2xl font-semibold mb-4">Reset with OTP</h1>
        <form onSubmit={submit} className="space-y-4">
          <input
            type="email"
            className="input input-bordered w-full"
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="text"
            className="input input-bordered w-full"
            placeholder="6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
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

export default ResetWithOtp;

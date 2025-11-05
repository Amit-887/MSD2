import { useState } from "react";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error("Email is required");
    setLoading(true);
    try {
      const res = await axiosInstance.post("/auth/request-otp", { email });
      toast.success(res.data?.message || "OTP sent to email (or dev otp in response)");
      if (res.data?.devOtp) {
        toast((t) => (
          <div className="max-w-xs break-all">
            <div className="font-semibold mb-1">Dev OTP</div>
            <div className="text-xs">{res.data.devOtp}</div>
            <button className="btn btn-xs mt-2" onClick={() => toast.dismiss(t.id)}>Close</button>
          </div>
        ), { duration: 8000 });
      }
      navigate("/reset-with-otp", { state: { email } });
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to request OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen pt-20">
      <div className="container mx-auto px-4 max-w-md">
        <h1 className="text-2xl font-semibold mb-4">Forgot password</h1>
        <form onSubmit={submit} className="space-y-4">
          <input
            type="email"
            className="input input-bordered w-full"
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Please wait..." : "Send OTP"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;

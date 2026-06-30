import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function LoginPage() {
  const [accountType, setAccountType] = useState("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { loginUser, loginOrganization } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (accountType === "user") {
        await loginUser(email, password);
        navigate("/");
      } else {
        await loginOrganization(email, password);
        navigate("/org/dashboard");
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-whatsapp-chatbg">
      <div className="bg-whatsapp-panel rounded-xl shadow-xl w-full max-w-md p-8 text-white">
        <h1 className="text-2xl font-bold mb-1 text-whatsapp-green">AI Business Messenger</h1>
        <p className="text-sm text-gray-400 mb-6">Sign in to continue</p>

        <div className="flex mb-5 rounded-lg overflow-hidden border border-white/10">
          <button
            type="button"
            onClick={() => setAccountType("user")}
            className={`flex-1 py-2 text-sm font-medium ${
              accountType === "user" ? "bg-whatsapp-green text-black" : "bg-transparent text-gray-300"
            }`}
          >
            Personal
          </button>
          <button
            type="button"
            onClick={() => setAccountType("organization")}
            className={`flex-1 py-2 text-sm font-medium ${
              accountType === "organization" ? "bg-whatsapp-green text-black" : "bg-transparent text-gray-300"
            }`}
          >
            Organization
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm mb-1 text-gray-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-300">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-whatsapp-green hover:bg-whatsapp-teal text-black font-semibold py-2 rounded-md transition disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-sm text-gray-400 mt-6 text-center">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-whatsapp-green hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const CATEGORIES = ["Retail", "Electronics", "Food & Beverage", "Health", "Education", "Finance", "Other"];

export default function RegisterPage() {
  const [accountType, setAccountType] = useState("user");
  const [form, setForm] = useState({
    name: "",
    organizationName: "",
    email: "",
    phone: "",
    password: "",
    category: CATEGORIES[0],
    description: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { registerUser, registerOrganization } = useAuth();
  const navigate = useNavigate();

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      if (accountType === "user") {
        await registerUser({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
        });
        navigate("/");
      } else {
        await registerOrganization({
          organizationName: form.organizationName,
          email: form.email,
          phone: form.phone,
          password: form.password,
          category: form.category,
          description: form.description,
        });
        navigate("/org/dashboard");
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-whatsapp-chatbg py-10">
      <div className="bg-whatsapp-panel rounded-xl shadow-xl w-full max-w-md p-8 text-white">
        <h1 className="text-2xl font-bold mb-1 text-whatsapp-green">Create an account</h1>

        <div className="flex my-5 rounded-lg overflow-hidden border border-white/10">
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
          {accountType === "user" ? (
            <div>
              <label className="block text-sm mb-1 text-gray-300">Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm mb-1 text-gray-300">Organization Name</label>
                <input
                  required
                  value={form.organizationName}
                  onChange={(e) => update("organizationName", e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
                />
              </div>
              <div>
                <label className="block text-sm mb-1 text-gray-300">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-whatsapp-panel">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm mb-1 text-gray-300">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm mb-1 text-gray-300">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-300">Phone Number</label>
            <input
              required
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder="+2547xxxxxxxx"
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-300">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 focus:outline-none focus:border-whatsapp-green"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-whatsapp-green hover:bg-whatsapp-teal text-black font-semibold py-2 rounded-md transition disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-sm text-gray-400 mt-6 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-whatsapp-green hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

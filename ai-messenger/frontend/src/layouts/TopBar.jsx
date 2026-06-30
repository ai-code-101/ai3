import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function TopBar({ title }) {
  const { account, accountType, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const displayName = accountType === "organization" ? account?.organizationName : account?.name;

  return (
    <div className="flex items-center justify-between bg-whatsapp-dark text-white px-4 py-3">
      <h1 className="text-lg font-semibold">{title}</h1>
      <div className="flex items-center gap-3">
        <span className="text-sm opacity-90">{displayName}</span>
        <button
          onClick={handleLogout}
          className="text-sm bg-white/10 hover:bg-white/20 px-3 py-1 rounded-md transition"
        >
          Logout
        </button>
      </div>
    </div>
  );
}

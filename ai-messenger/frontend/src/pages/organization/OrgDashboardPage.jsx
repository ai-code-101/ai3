import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "../../layouts/TopBar";
import { getOrganizationProfile } from "../../services/organizationService";
import { getConversations } from "../../services/chatService";

export default function OrgDashboardPage() {
  const [org, setOrg] = useState(null);
  const [conversations, setConversations] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    getOrganizationProfile().then(setOrg);
    getConversations().then(setConversations);
  }, []);

  const activeChats = conversations.length;
  const aiHandled = org?.aiEnabled ? activeChats : 0;

  return (
    <div className="flex flex-col h-screen bg-whatsapp-chatbg">
      <TopBar title="Organization Dashboard" />
      <div className="p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Conversations" value={activeChats} />
        <StatCard label="AI Mode" value={org?.aiEnabled ? "Enabled" : "Disabled"} highlight={org?.aiEnabled} />
        <StatCard label="Active Model" value={org?.selectedModel || "—"} />
        <StatCard label="AI-Eligible Chats" value={aiHandled} />
      </div>

      <div className="px-6 flex flex-wrap gap-3">
        <button
          onClick={() => navigate("/org/chats")}
          className="bg-whatsapp-green text-black font-medium px-5 py-2 rounded-full hover:bg-whatsapp-teal transition"
        >
          View Customer Chats
        </button>
        <button
          onClick={() => navigate("/org/ai-settings")}
          className="bg-white/10 text-white font-medium px-5 py-2 rounded-full hover:bg-white/20 transition"
        >
          Configure AI
        </button>
        <button
          onClick={() => navigate("/org/analytics")}
          className="bg-white/10 text-white font-medium px-5 py-2 rounded-full hover:bg-white/20 transition"
        >
          Analytics
        </button>
        <button
          onClick={() => navigate("/org/profile")}
          className="bg-white/10 text-white font-medium px-5 py-2 rounded-full hover:bg-white/20 transition"
        >
          Profile
        </button>
      </div>
    </div>
  );
}

function StatCard({ label, value, highlight }) {
  return (
    <div className="bg-whatsapp-panel rounded-lg p-4">
      <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-semibold mt-1 ${highlight ? "text-whatsapp-green" : "text-white"}`}>
        {value}
      </p>
    </div>
  );
}

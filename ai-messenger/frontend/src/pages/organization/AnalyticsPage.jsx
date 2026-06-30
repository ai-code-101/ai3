import React, { useEffect, useState } from "react";
import TopBar from "../../layouts/TopBar";
import { getConversations } from "../../services/chatService";

export default function AnalyticsPage() {
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    getConversations().then(setConversations);
  }, []);

  const total = conversations.length;
  const last24h = conversations.filter((c) => {
    if (!c.lastMessageAt) return false;
    return Date.now() - new Date(c.lastMessageAt).getTime() < 24 * 60 * 60 * 1000;
  }).length;

  return (
    <div className="flex flex-col h-screen bg-whatsapp-chatbg">
      <TopBar title="Analytics" />
      <div className="p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Total Conversations" value={total} />
        <Stat label="Active in Last 24h" value={last24h} />
        <Stat label="Avg. Conversations / Day" value={total ? (total / 7).toFixed(1) : 0} />
      </div>
      <div className="px-6 pb-6">
        <p className="text-sm text-gray-500">
          Deeper analytics (sentiment analysis, response time, AI vs. human resolution rate) are
          listed under Future Features in the project README — wire these up once message-level
          event logging is added.
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-whatsapp-panel rounded-lg p-4">
      <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-semibold text-white mt-1">{value}</p>
    </div>
  );
}

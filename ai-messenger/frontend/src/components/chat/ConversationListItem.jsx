import React from "react";

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function ConversationListItem({ conversation, active, onClick }) {
  const withParty = conversation.with || {};
  const displayName = withParty.organizationName || withParty.name || "Unknown";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition ${
        active ? "bg-white/10" : ""
      }`}
    >
      <div className="w-12 h-12 rounded-full bg-whatsapp-teal flex items-center justify-center text-white font-semibold flex-shrink-0">
        {initial}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-white font-medium truncate">{displayName}</span>
          <span className="text-[11px] text-gray-400 flex-shrink-0">
            {formatTime(conversation.lastMessageAt)}
          </span>
        </div>
        <p className="text-sm text-gray-400 truncate">{conversation.lastMessage || "No messages yet"}</p>
      </div>
    </button>
  );
}

import React from "react";

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MessageBubble({ message, isOwn }) {
  const isAI = message.senderType === "ai";

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-2`}>
      <div
        className={`max-w-[75%] rounded-lg px-3 py-2 text-sm shadow ${
          isOwn ? "bg-whatsapp-bubbleOut text-white" : "bg-whatsapp-bubbleIn text-white"
        }`}
      >
        {isAI && (
          <span className="block text-[10px] uppercase tracking-wide text-whatsapp-green mb-1">
            AI Assistant
          </span>
        )}
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
        <div className="flex items-center justify-end gap-1 mt-1">
          <span className="text-[10px] opacity-70">{formatTime(message.timestamp)}</span>
          {isOwn && (
            <span className="text-[10px] opacity-70">{message.seen ? "✓✓" : message.delivered ? "✓✓" : "✓"}</span>
          )}
        </div>
      </div>
    </div>
  );
}

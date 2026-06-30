import React from "react";

export default function TypingIndicator({ label = "typing..." }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 text-xs text-gray-400 italic">
      <span className="flex gap-1">
        <span className="w-1.5 h-1.5 bg-whatsapp-green rounded-full animate-bounce [animation-delay:-0.3s]" />
        <span className="w-1.5 h-1.5 bg-whatsapp-green rounded-full animate-bounce [animation-delay:-0.15s]" />
        <span className="w-1.5 h-1.5 bg-whatsapp-green rounded-full animate-bounce" />
      </span>
      {label}
    </div>
  );
}

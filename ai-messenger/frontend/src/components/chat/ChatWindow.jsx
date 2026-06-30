import React, { useEffect, useRef, useState, useCallback } from "react";
import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import { getMessages, sendMessage } from "../../services/chatService";
import { useSocket } from "../../contexts/SocketContext";
import { useAuth } from "../../contexts/AuthContext";

/**
 * ChatWindow renders the message thread + composer for a single
 * conversation, and wires up real-time updates and typing indicators
 * over the shared WebSocket connection.
 *
 * @param {string} conversationId
 * @param {string} otherPartyId - id of the other participant (for typing events)
 * @param {string} otherPartyLabel - display name shown in the typing indicator
 */
export default function ChatWindow({ conversationId, otherPartyId, otherPartyLabel }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [otherTyping, setOtherTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef(null);
  const { subscribe, send } = useSocket();
  const { account } = useAuth();

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getMessages(conversationId)
      .then((data) => {
        if (active) setMessages(data || []);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, otherTyping, scrollToBottom]);

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (event.type === "message:new" && event.data?.conversationId === conversationId) {
        setMessages((prev) => [...prev, event.data]);
      }
      if (event.type === "typing" && event.data?.fromId === otherPartyId) {
        setOtherTyping(Boolean(event.data.typing));
      }
    });
    return unsubscribe;
  }, [subscribe, conversationId, otherPartyId]);

  function handleTyping(value) {
    setDraft(value);
    send("typing", { toId: otherPartyId, typing: value.length > 0 });
  }

  async function handleSend(e) {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;

    setDraft("");
    send("typing", { toId: otherPartyId, typing: false });

    try {
      const sent = await sendMessage(conversationId, content);
      setMessages((prev) => [...prev, sent]);
    } catch (err) {
      console.error("Failed to send message", err);
    }
  }

  return (
    <div className="flex flex-col h-full bg-whatsapp-chatbg">
      <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-3">
        {loading ? (
          <p className="text-gray-500 text-sm text-center mt-4">Loading messages...</p>
        ) : messages.length === 0 ? (
          <p className="text-gray-500 text-sm text-center mt-4">
            No messages yet. Say hello 👋
          </p>
        ) : (
          messages.map((m) => (
            <MessageBubble key={m.id} message={m} isOwn={m.senderId === account?.id} />
          ))
        )}
        {otherTyping && <TypingIndicator label={`${otherPartyLabel} is typing...`} />}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 bg-whatsapp-panel px-3 py-3">
        <input
          value={draft}
          onChange={(e) => handleTyping(e.target.value)}
          placeholder="Type a message"
          className="flex-1 px-4 py-2 rounded-full bg-white/10 text-white placeholder-gray-400 focus:outline-none"
        />
        <button
          type="submit"
          className="bg-whatsapp-green hover:bg-whatsapp-teal text-black rounded-full px-5 py-2 font-medium transition"
        >
          Send
        </button>
      </form>
    </div>
  );
}

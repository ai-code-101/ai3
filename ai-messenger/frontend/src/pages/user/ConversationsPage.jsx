import React, { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import TopBar from "../../layouts/TopBar";
import ConversationListItem from "../../components/chat/ConversationListItem";
import ChatWindow from "../../components/chat/ChatWindow";
import { getConversations } from "../../services/chatService";

export default function ConversationsPage() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { conversationId } = useParams();
  const navigate = useNavigate();

  const refresh = useCallback(() => {
    getConversations()
      .then(setConversations)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const active = conversations.find((c) => c.id === conversationId);

  return (
    <div className="flex flex-col h-screen">
      <TopBar title="Chats" />
      <div className="flex flex-1 overflow-hidden">
        <div className="w-full md:w-1/3 border-r border-white/10 bg-whatsapp-panel overflow-y-auto scrollbar-thin">
          {loading ? (
            <p className="text-gray-400 text-sm p-4">Loading conversations...</p>
          ) : conversations.length === 0 ? (
            <p className="text-gray-400 text-sm p-4">
              No conversations yet. Search for a business to start chatting.
            </p>
          ) : (
            conversations.map((c) => (
              <ConversationListItem
                key={c.id}
                conversation={c}
                active={c.id === conversationId}
                onClick={() => navigate(`/conversations/${c.id}`)}
              />
            ))
          )}
        </div>

        <div className="hidden md:flex flex-1">
          {active ? (
            <ChatWindow
              conversationId={active.id}
              otherPartyId={active.with?.id}
              otherPartyLabel={active.with?.organizationName || active.with?.name || "Contact"}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-whatsapp-chatbg text-gray-500">
              Select a conversation to start chatting
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

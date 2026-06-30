import React, { useEffect, useState, useCallback } from "react";
import TopBar from "../../layouts/TopBar";
import ConversationListItem from "../../components/chat/ConversationListItem";
import ChatWindow from "../../components/chat/ChatWindow";
import { getConversations } from "../../services/chatService";
import { getOrganizationProfile } from "../../services/organizationService";

export default function OrgCustomerChatsPage() {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiEnabled, setAiEnabled] = useState(false);

  const refresh = useCallback(() => {
    getConversations()
      .then(setConversations)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
    getOrganizationProfile().then((org) => setAiEnabled(org.aiEnabled));
  }, [refresh]);

  const active = conversations.find((c) => c.id === activeId);

  return (
    <div className="flex flex-col h-screen">
      <TopBar title="Customer Chats" />
      {aiEnabled && (
        <div className="bg-whatsapp-green/10 text-whatsapp-green text-xs px-4 py-2 border-b border-white/10">
          AI mode is enabled — new customer messages are answered automatically. You can still jump in manually.
        </div>
      )}
      <div className="flex flex-1 overflow-hidden">
        <div className="w-full md:w-1/3 border-r border-white/10 bg-whatsapp-panel overflow-y-auto scrollbar-thin">
          {loading ? (
            <p className="text-gray-400 text-sm p-4">Loading...</p>
          ) : conversations.length === 0 ? (
            <p className="text-gray-400 text-sm p-4">No customer conversations yet.</p>
          ) : (
            conversations.map((c) => (
              <ConversationListItem
                key={c.id}
                conversation={c}
                active={c.id === activeId}
                onClick={() => setActiveId(c.id)}
              />
            ))
          )}
        </div>

        <div className="hidden md:flex flex-1">
          {active ? (
            <ChatWindow
              conversationId={active.id}
              otherPartyId={active.with?.id}
              otherPartyLabel={active.with?.name || "Customer"}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center bg-whatsapp-chatbg text-gray-500">
              Select a conversation
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

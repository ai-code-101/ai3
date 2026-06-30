import React from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "../../layouts/TopBar";
import { useAuth } from "../../contexts/AuthContext";

export default function HomePage() {
  const { account } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-screen bg-whatsapp-chatbg">
      <TopBar title="AI Business Messenger" />
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
        <h2 className="text-2xl text-white font-semibold mb-2">
          Welcome, {account?.name}
        </h2>
        <p className="text-gray-400 mb-8 max-w-md">
          Search for businesses to chat with, or jump back into an existing conversation.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => navigate("/search")}
            className="bg-whatsapp-green text-black font-medium px-5 py-2 rounded-full hover:bg-whatsapp-teal transition"
          >
            Search Organizations
          </button>
          <button
            onClick={() => navigate("/conversations")}
            className="bg-white/10 text-white font-medium px-5 py-2 rounded-full hover:bg-white/20 transition"
          >
            My Chats
          </button>
        </div>
      </div>
    </div>
  );
}

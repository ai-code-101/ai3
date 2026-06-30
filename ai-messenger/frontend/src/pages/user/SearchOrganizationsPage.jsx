import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopBar from "../../layouts/TopBar";
import { searchOrganizations } from "../../services/organizationService";
import { createConversation } from "../../services/chatService";

export default function SearchOrganizationsPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startingId, setStartingId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timeout = setTimeout(() => {
      searchOrganizations(query)
        .then((data) => active && setResults(data || []))
        .finally(() => active && setLoading(false));
    }, 300); // debounce

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [query]);

  async function handleStartChat(org) {
    setStartingId(org.id);
    try {
      const convo = await createConversation(org.id);
      navigate(`/conversations/${convo.id}`);
    } catch (err) {
      console.error("Failed to start conversation", err);
    } finally {
      setStartingId(null);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-whatsapp-chatbg">
      <TopBar title="Find a Business" />
      <div className="p-4">
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by organization name or category..."
          className="w-full px-4 py-2 rounded-full bg-white/10 text-white placeholder-gray-400 focus:outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-4">
        {loading ? (
          <p className="text-gray-400 text-sm">Searching...</p>
        ) : results.length === 0 ? (
          <p className="text-gray-400 text-sm">No organizations found.</p>
        ) : (
          <div className="grid gap-3">
            {results.map((org) => (
              <div
                key={org.id}
                className="flex items-center justify-between bg-whatsapp-panel rounded-lg p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-whatsapp-teal flex items-center justify-center text-white font-semibold">
                    {org.organizationName?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-white font-medium">{org.organizationName}</p>
                    <p className="text-xs text-whatsapp-green">{org.category}</p>
                    <p className="text-sm text-gray-400 line-clamp-1">{org.description}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleStartChat(org)}
                  disabled={startingId === org.id}
                  className="bg-whatsapp-green text-black text-sm font-medium px-4 py-2 rounded-full hover:bg-whatsapp-teal transition disabled:opacity-60"
                >
                  {startingId === org.id ? "Starting..." : "Chat"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

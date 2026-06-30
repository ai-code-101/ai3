import React, { useEffect, useState } from "react";
import TopBar from "../../layouts/TopBar";
import { getProfile, updateProfile } from "../../services/chatService";
import { useAuth } from "../../contexts/AuthContext";

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const { setAccount } = useAuth();

  useEffect(() => {
    getProfile().then((data) => {
      setProfile(data);
      setName(data.name);
    });
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const updated = await updateProfile({ name });
      setProfile(updated);
      setAccount(updated);
      localStorage.setItem("account", JSON.stringify(updated));
      setMessage("Profile updated successfully.");
    } catch (err) {
      setMessage("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  if (!profile) {
    return (
      <div className="flex flex-col h-screen bg-whatsapp-chatbg">
        <TopBar title="Profile" />
        <p className="text-gray-400 p-4">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-whatsapp-chatbg">
      <TopBar title="Profile" />
      <div className="p-6 max-w-md mx-auto w-full">
        <div className="w-20 h-20 rounded-full bg-whatsapp-teal flex items-center justify-center text-white text-2xl font-semibold mx-auto mb-6">
          {profile.name?.charAt(0).toUpperCase()}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm mb-1 text-gray-400">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white focus:outline-none focus:border-whatsapp-green"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-400">Email</label>
            <input
              disabled
              value={profile.email}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-gray-500"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-400">Phone</label>
            <input
              disabled
              value={profile.phone}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-gray-500"
            />
          </div>

          {message && <p className="text-sm text-whatsapp-green">{message}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-whatsapp-green text-black font-semibold py-2 rounded-md hover:bg-whatsapp-teal transition disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}

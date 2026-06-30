import React, { useEffect, useState } from "react";
import TopBar from "../../layouts/TopBar";
import { getOrganizationProfile, updateOrganizationProfile } from "../../services/organizationService";
import { useAuth } from "../../contexts/AuthContext";

export default function OrgProfilePage() {
  const [org, setOrg] = useState(null);
  const [form, setForm] = useState({ organizationName: "", description: "", category: "" });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const { setAccount } = useAuth();

  useEffect(() => {
    getOrganizationProfile().then((data) => {
      setOrg(data);
      setForm({
        organizationName: data.organizationName,
        description: data.description,
        category: data.category,
      });
    });
  }, []);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const updated = await updateOrganizationProfile(form);
      setOrg(updated);
      setAccount(updated);
      localStorage.setItem("account", JSON.stringify(updated));
      setMessage("Organization profile updated.");
    } catch (err) {
      setMessage("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  if (!org) {
    return (
      <div className="flex flex-col h-screen bg-whatsapp-chatbg">
        <TopBar title="Organization Profile" />
        <p className="text-gray-400 p-4">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-whatsapp-chatbg">
      <TopBar title="Organization Profile" />
      <div className="p-6 max-w-md mx-auto w-full">
        <div className="w-20 h-20 rounded-full bg-whatsapp-teal flex items-center justify-center text-white text-2xl font-semibold mx-auto mb-6">
          {org.organizationName?.charAt(0).toUpperCase()}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm mb-1 text-gray-400">Organization Name</label>
            <input
              value={form.organizationName}
              onChange={(e) => update("organizationName", e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white focus:outline-none focus:border-whatsapp-green"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-400">Category</label>
            <input
              value={form.category}
              onChange={(e) => update("category", e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white focus:outline-none focus:border-whatsapp-green"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-400">Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white focus:outline-none focus:border-whatsapp-green"
            />
          </div>
          <div>
            <label className="block text-sm mb-1 text-gray-400">Email</label>
            <input
              disabled
              value={org.email}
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

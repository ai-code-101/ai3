import React, { useEffect, useState } from "react";
import TopBar from "../../layouts/TopBar";
import { getOrganizationProfile, updateAISettings } from "../../services/organizationService";

const MODELS = [
  { value: "qwen2.5:3b", label: "Qwen 2.5 3B (recommended — fast, low resource)" },
  { value: "llama3", label: "Llama 3" },
  { value: "mistral", label: "Mistral" },
  { value: "gemma", label: "Gemma" },
];

export default function AISettingsPage() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getOrganizationProfile().then((org) =>
      setSettings({
        aiEnabled: org.aiEnabled,
        selectedModel: org.selectedModel || "qwen2.5:3b",
        temperature: org.temperature ?? 0.7,
        maxTokens: org.maxTokens ?? 500,
        knowledgeBase: org.knowledgeBase || "",
      })
    );
  }, []);

  function update(field, value) {
    setSettings((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await updateAISettings(settings);
      setMessage("AI settings saved.");
    } catch (err) {
      setMessage(err?.response?.data?.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <div className="flex flex-col h-screen bg-whatsapp-chatbg">
        <TopBar title="AI Settings" />
        <p className="text-gray-400 p-4">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-whatsapp-chatbg overflow-y-auto">
      <TopBar title="AI Settings" />
      <form onSubmit={handleSave} className="p-6 max-w-2xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between bg-whatsapp-panel rounded-lg p-4">
          <div>
            <p className="text-white font-medium">Enable AI Mode</p>
            <p className="text-sm text-gray-400">
              When enabled, customer messages are answered automatically using Ollama.
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.aiEnabled}
              onChange={(e) => update("aiEnabled", e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-white/20 peer-checked:bg-whatsapp-green rounded-full transition-colors" />
            <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5" />
          </label>
        </div>

        <div className="bg-whatsapp-panel rounded-lg p-4 space-y-4">
          <div>
            <label className="block text-sm mb-1 text-gray-300">Model</label>
            <select
              value={settings.selectedModel}
              onChange={(e) => update("selectedModel", e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white focus:outline-none focus:border-whatsapp-green"
            >
              {MODELS.map((m) => (
                <option key={m.value} value={m.value} className="bg-whatsapp-panel">
                  {m.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Make sure the model is pulled in Ollama first: <code>ollama pull {settings.selectedModel}</code>
            </p>
          </div>

          <div>
            <label className="block text-sm mb-1 text-gray-300">
              Temperature: {settings.temperature.toFixed(2)}
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.temperature}
              onChange={(e) => update("temperature", parseFloat(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-gray-500 mt-1">Lower = more focused/deterministic. Higher = more creative.</p>
          </div>

          <div>
            <label className="block text-sm mb-1 text-gray-300">Max Tokens: {settings.maxTokens}</label>
            <input
              type="range"
              min="100"
              max="2000"
              step="50"
              value={settings.maxTokens}
              onChange={(e) => update("maxTokens", parseInt(e.target.value, 10))}
              className="w-full"
            />
          </div>
        </div>

        <div className="bg-whatsapp-panel rounded-lg p-4">
          <label className="block text-sm mb-1 text-gray-300">Knowledge Base / Business Information</label>
          <p className="text-xs text-gray-500 mb-2">
            This text is given to the AI as context so it can answer customer questions accurately.
          </p>
          <textarea
            rows={10}
            value={settings.knowledgeBase}
            onChange={(e) => update("knowledgeBase", e.target.value)}
            placeholder="e.g. We sell laptops, phones, and accessories. Store hours: 8am-6pm Mon-Sat. We offer a 1-year warranty on all electronics. Delivery within Nairobi takes 1-2 business days..."
            className="w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white focus:outline-none focus:border-whatsapp-green"
          />
        </div>

        {message && <p className="text-sm text-whatsapp-green">{message}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-whatsapp-green text-black font-semibold py-2 rounded-md hover:bg-whatsapp-teal transition disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save AI Settings"}
        </button>
      </form>
    </div>
  );
}

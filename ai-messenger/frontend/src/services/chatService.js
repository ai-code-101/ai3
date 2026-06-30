import api from "./api";

export async function getConversations() {
  const { data } = await api.get("/conversations");
  return data.data;
}

export async function createConversation(organizationId) {
  const { data } = await api.post("/conversations", { organizationId });
  return data.data;
}

export async function getMessages(conversationId) {
  const { data } = await api.get(`/messages/${conversationId}`);
  return data.data;
}

export async function sendMessage(conversationId, content) {
  const { data } = await api.post("/messages", { conversationId, content });
  return data.data;
}

export async function getProfile() {
  const { data } = await api.get("/users/profile");
  return data.data;
}

export async function updateProfile(payload) {
  const { data } = await api.put("/users/profile", payload);
  return data.data;
}

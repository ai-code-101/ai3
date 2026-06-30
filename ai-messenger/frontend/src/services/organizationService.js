import api from "./api";

export async function searchOrganizations(query) {
  const { data } = await api.get("/organizations/search", { params: { q: query } });
  return data.data;
}

export async function listOrganizations() {
  const { data } = await api.get("/organizations");
  return data.data;
}

export async function getOrganizationProfile() {
  const { data } = await api.get("/organizations/profile");
  return data.data;
}

export async function updateOrganizationProfile(payload) {
  const { data } = await api.put("/organizations/profile", payload);
  return data.data;
}

export async function updateAISettings(payload) {
  const { data } = await api.put("/ai/settings", payload);
  return data.data;
}

export async function generateAIDraft(organizationId, message) {
  const { data } = await api.post("/ai/generate", {
    organization_id: organizationId,
    message,
  });
  return data.data;
}

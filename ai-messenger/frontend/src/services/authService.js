import api from "./api";

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register/user", payload);
  return data.data;
}

export async function registerOrganization(payload) {
  const { data } = await api.post("/auth/register/organization", payload);
  return data.data;
}

export async function login({ email, password, accountType }) {
  const { data } = await api.post("/auth/login", { email, password, accountType });
  return data.data;
}

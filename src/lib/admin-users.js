import { apiGet, apiPatch } from "@/lib/api";

export const getAdminUsers = (filters = {}, token) => {
  if (!token) {
    throw new Error("Authentication required. Please login first.");
  }
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return apiGet(`/admin/users${query ? `?${query}` : ""}`, token);
};

export const updateAdminUserRole = (userId, role, token) => {
  if (!userId || !role || !token) {
    throw new Error("User ID, role, and authentication are required.");
  }
  return apiPatch(
    `/admin/users/${encodeURIComponent(userId)}/role`,
    { role },
    token,
  );
};

export const blockAdminUser = (userId, reason, token) => {
  if (!userId || !token) {
    throw new Error("User ID and authentication are required.");
  }
  const body = reason?.trim() ? { reason: reason.trim() } : {};
  return apiPatch(
    `/admin/users/${encodeURIComponent(userId)}/block`,
    body,
    token,
  );
};

export const unblockAdminUser = (userId, token) => {
  if (!userId || !token) {
    throw new Error("User ID and authentication are required.");
  }
  return apiPatch(
    `/admin/users/${encodeURIComponent(userId)}/unblock`,
    {},
    token,
  );
};

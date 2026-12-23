import { apiGet } from "@/lib/api";

export const getAdminPayments = (filters = {}, token) => {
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
  return apiGet(`/admin/payments${query ? `?${query}` : ""}`, token);
};

export const getAdminPaymentDetails = (bookingId, token) => {
  if (!bookingId || !token) {
    throw new Error("Booking ID and authentication are required.");
  }
  return apiGet(
    `/admin/payments/${encodeURIComponent(bookingId)}`,
    token,
  );
};

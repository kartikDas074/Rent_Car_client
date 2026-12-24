const RAW_API_URL = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");

const getApiUrl = () => {
  if (!RAW_API_URL) {
    throw new Error(
      "API URL is not configured. Set NEXT_PUBLIC_API_URL to your backend API URL.",
    );
  }
  return RAW_API_URL.endsWith("/api/v1")
    ? RAW_API_URL
    : `${RAW_API_URL}/api/v1`;
};

const buildUrl = (endpoint) => {
  const normalizedEndpoint = String(endpoint || "").startsWith("/")
    ? String(endpoint)
    : `/${String(endpoint || "")}`;
  return `${getApiUrl()}${normalizedEndpoint}`;
};

const parseResponseBody = async (response) => {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  const text = await response.text();
  return text ? { message: text } : {};
};

const createApiError = (response, result, fallbackMessage) => {
  const error = new Error(
    result?.message || result?.error || fallbackMessage,
  );
  error.status = response.status;
  error.details = result?.errors || result?.details;
  error.data = result?.data;
  return error;
};

// Common POST request
export const apiPost = async (endpoint, body, token) => {
  const headers = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(endpoint), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  const result = await parseResponseBody(response);

  if (!response.ok) {
    throw createApiError(response, result, "Something went wrong");
  }

  return result;
};

export const apiPatch = async (endpoint, body, token) => {
  const headers = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(endpoint), {
    method: "PATCH",
    headers,
    body: JSON.stringify(body),
  });

  const result = await parseResponseBody(response);
  if (!response.ok) {
    throw createApiError(response, result, "Something went wrong");
  }

  return result;
};

export const apiGet = async (endpoint, token = null) => {
  const headers = {};

  // Token is optional
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(endpoint), {
    method: "GET",
    headers,
    cache: "no-store",
  });

  const result = await parseResponseBody(response);

  if (!response.ok) {
    throw createApiError(response, result, "Failed to fetch data");
  }

  return result;
};

export const apiDelete = async (endpoint, token) => {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(endpoint), {
    method: "DELETE",
    headers,
  });

  const result = await parseResponseBody(response);

  if (!response.ok) {
    throw createApiError(response, result, "Something went wrong");
  }

  return result;
};

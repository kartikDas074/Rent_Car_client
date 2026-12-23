const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Common POST request
export const apiPost = async (endpoint, body, token) => {
  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const result = await response.json();

    if (!response.ok) {
      const error = new Error(
        result.message || result.error || "Something went wrong"
      );
      error.status = response.status;
      error.details = result.errors || result.details;
      error.data = result.data;
      throw error;
    }

    return result;
  } catch (error) {
    throw error;
  }
};

export const apiPatch = async (endpoint, body, token) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  const result = await response.json();
  if (!response.ok) {
    const error = new Error(
      result.message || result.error || "Something went wrong",
    );
    error.status = response.status;
    error.details = result.errors || result.details;
    error.data = result.data;
    throw error;
  }

  return result;
};

export const apiGet = async (endpoint, token = null) => {
  try {
    const headers = {};

    // Token is optional
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      const error = new Error(result.message || "Failed to fetch data");
      error.status = response.status;
      error.data = result.data;
      throw error;
    }

    return result;
  } catch (error) {
    throw error;
  }
};

export const apiDelete = async (endpoint, token) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    const error = new Error(result.message || "Something went wrong");
    error.status = response.status;
    error.data = result.data;
    throw error;
  }

  return result;
};
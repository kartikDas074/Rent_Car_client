import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";

export const addVehicle = (vehicleData, token) =>
  apiPost("/vehicles", vehicleData, token);

export const AddVehicle = addVehicle;

export const uploadVehicleImage = async (file) => {
  if (!file?.type?.startsWith("image/")) {
    throw new Error("Choose an image file to upload.");
  }
  const maxFileSizeBytes = 10 * 1024 * 1024;
  if (file.size > maxFileSizeBytes) {
    throw new Error("Image must be 10 MB or smaller.");
  }
  const cloudName = (process.env.NEXT_PUBLIC_CLOUD_NAME || "").trim();
  const uploadPreset = (process.env.NEXT_PUBLIC_UPLOAD_PRESET || "").trim();
  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Image uploads are not configured. Set NEXT_PUBLIC_CLOUD_NAME and NEXT_PUBLIC_UPLOAD_PRESET.",
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: "POST", body: formData },
  );
  const result = await response.json();
  if (!response.ok || !result.secure_url) {
    throw new Error(
      result.error?.message || "Image upload failed. Please try another image.",
    );
  }
  return result.secure_url;
};


export const getVehicles = async (filters = {}, token = null) => {
  try {
    const params = new URLSearchParams();

    const {
      page = 1,
      limit = 12,
      search,
      vehicleType,
      brand,
      fuelType,
      transmission,
      city,
      area,
      minPrice,
      maxPrice,
      withDriver,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters;

    // Pagination
    params.set("page", String(page));
    params.set("limit", String(limit));

    // Search and text filters
    const textFilters = {
      search,
      vehicleType,
      brand,
      fuelType,
      transmission,
      city,
      area,
      sortBy,
      sortOrder,
    };

    Object.entries(textFilters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        params.set(key, String(value).trim());
      }
    });

    // Price filters
    if (minPrice !== undefined && minPrice !== null && minPrice !== "") {
      params.set("minPrice", String(minPrice));
    }

    if (maxPrice !== undefined && maxPrice !== null && maxPrice !== "") {
      params.set("maxPrice", String(maxPrice));
    }

    // Boolean filter: false is also a valid value
    if (typeof withDriver === "boolean") {
      params.set("withDriver", String(withDriver));
    }

    const queryString = params.toString();

    const result = await apiGet(
      `/vehicles?${queryString}`,
      token
    );

    return result;
  } catch (error) {
    console.error("Get vehicles error:", error.message);
    throw error;
  }
};

/**
 * Get only cars
 */
export const getCars = async (filters = {}, token = null) => {
  return getVehicles(
    {
      ...filters,
      vehicleType: "car",
    },
    token
  );
};

/**
 * Get only bikes
 */
export const getBikes = async (filters = {}, token = null) => {
  return getVehicles(
    {
      ...filters,
      vehicleType: "bike",
    },
    token
  );
};

export const getVehicleById = async (id, token) => {
  try {
    if (!id) {
      throw new Error("Vehicle ID is required");
    }

    if (!token) {
      throw new Error("Authentication required. Please login first.");
    }

    const result = await apiGet(
      `/vehicles/${encodeURIComponent(id)}`,
      token
    );

    return result;
  } catch (error) {
    console.error("Get vehicle details error:", error.message);
    throw error;
  }
};



// Update vehicle
export const updateVehicle = (vehicleId, vehicleData, token) => {
  if (!vehicleId || !vehicleData || !token) {
    throw new Error("Vehicle ID, vehicle data and token are required");
  }

  return apiPatch(`/vehicles/${vehicleId}`, vehicleData, token);
};

// Delete vehicle
export const deleteVehicle = (vehicleId, token) => {
  if (!vehicleId || !token) {
    throw new Error("Vehicle ID and token are required");
  }

  return apiDelete(`/vehicles/${vehicleId}`, token);
};

export const getMyVehicles = (filters = {}, token) => {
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
  return apiGet(`/vehicles/my-vehicles${query ? `?${query}` : ""}`, token);
};

export const getOwnerDashboard = (token) => {
  if (!token) {
    throw new Error("Authentication required. Please login first.");
  }
  return apiGet("/owner/dashboard", token);
};

export const getCustomerDashboard = (token) => {
  if (!token) {
    throw new Error("Authentication required. Please login first.");
  }
  return apiGet("/customer/dashboard", token);
};

export const getAdminDashboard = (token) => {
  if (!token) {
    throw new Error("Authentication required. Please login first.");
  }
  return apiGet("/admin/dashboard", token);
};



// Check vehicle availability
export const checkVehicleAvailability = async (
  vehicleId,
  startDate,
  endDate
) => {
  try {
    if (!vehicleId) {
      throw new Error("Vehicle ID is required");
    }

    if (!startDate || !endDate) {
      throw new Error("Start date and end date are required");
    }

    const params = new URLSearchParams({
      startDate,
      endDate,
    });

    const result = await apiGet(
      `/vehicles/${vehicleId}/availability?${params.toString()}`
    );

    return result;
  } catch (error) {
    console.error("Check availability error:", error.message);
    throw error;
  }
};

// Create a new booking
export const createBooking = async (
  vehicleId,
  startDate,
  endDate,
  token
) => {
  try {
    if (!vehicleId) {
      throw new Error("Vehicle ID is required");
    }

    if (!startDate || !endDate) {
      throw new Error("Start date and end date are required");
    }

    if (!token) {
      throw new Error("Authentication required. Please login first.");
    }

    const result = await apiPost(
      "/bookings",
      {
        vehicleId,
        startDate,
        endDate,
      },
      token
    );

    return result;
  } catch (error) {
    console.error("Create booking error:", error.message);
    throw error;
  }
};

export const createCheckoutSession = async (bookingId, token) => {
  if (!bookingId) {
    throw new Error("Booking ID is required");
  }

  if (!token) {
    throw new Error("Authentication required. Please login first.");
  }

  return apiPost("/payments/checkout-session", { bookingId }, token);
};

export const getBookings = async (filters = {}, token) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return apiGet(`/bookings${query ? `?${query}` : ""}`, token);
};

export const getBookingById = (bookingId, token) => {
  if (!bookingId) {
    throw new Error("Booking ID is required");
  }
  return apiGet(`/bookings/${bookingId}`, token);
};

export const reconcileBookingPayment = (bookingId, token) => {
  if (!bookingId) {
    throw new Error("Booking ID is required");
  }
  return apiPost(`/bookings/${bookingId}/reconcile-payment`, {}, token);
};

export const updateBookingStatus = (bookingId, status, token) => {
  if (!bookingId || !status) {
    throw new Error("Booking ID and status are required");
  }
  return apiPatch(`/bookings/${bookingId}/status`, { status }, token);
};

export const retryBookingRefund = (bookingId, token) => {
  if (!bookingId) {
    throw new Error("Booking ID is required");
  }
  return apiPost(`/bookings/${bookingId}/refund-retry`, {}, token);
};

import { apiGet, apiPost } from "@/lib/api";

export const addVehicle = (vehicleData, token) =>
  apiPost("/vehicles", vehicleData, token);

export const AddVehicle = addVehicle;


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
      `/vehicles/${id}`,
      token
    );

    return result;
  } catch (error) {
    console.error("Get vehicle details error:", error.message);
    throw error;
  }
};

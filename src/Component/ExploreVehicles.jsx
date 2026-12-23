"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bike,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Fuel,
  MapPin,
  Search,
  Settings2,
  SlidersHorizontal,
  Users,
  UserRound,
  X,
} from "lucide-react";
import { getVehicles } from "@/lib/vehicle";

const EMPTY_FILTERS = {
  brand: "",
  fuelType: "",
  transmission: "",
  city: "",
  area: "",
  minPrice: "",
  maxPrice: "",
  withDriver: "",
};

const SORT_OPTIONS = {
  "createdAt:desc": "Newest First",
  "createdAt:asc": "Oldest First",
  "pricePerDay:asc": "Price: Low to High",
  "pricePerDay:desc": "Price: High to Low",
  "year:desc": "Newer Models",
  "year:asc": "Older Models",
};

const PAGE_SIZE = 9;

function displayLabel(value) {
  if (!value || typeof value !== "string") return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) {
    return null;
  }
  return `৳${Number(value).toLocaleString("en-BD")} / day`;
}

function getImageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const markdownUrl = value.match(/\]\((https?:\/\/[^)]+)\)/);
  return markdownUrl ? markdownUrl[1] : value.trim();
}

function VehicleCard({ vehicle, index }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = getImageUrl(vehicle.images?.[0]);
  const isCar = vehicle.vehicleType === "car";
  const VehicleIcon = isCar ? CarFront : Bike;
  const title = [vehicle.brand, vehicle.model].filter(Boolean).join(" ") || "Vehicle";
  const vehicleId = vehicle._id ? String(vehicle._id) : "";
  const location = [vehicle.location?.area, vehicle.location?.city].filter(Boolean).join(", ");
  const price = formatPrice(vehicle.pricePerDay);
  const specifications = [];

  if (vehicle.fuelType) {
    specifications.push({ key: "fuel", icon: Fuel, value: displayLabel(vehicle.fuelType) });
  }
  if (vehicle.transmission) {
    specifications.push({ key: "transmission", icon: Settings2, value: displayLabel(vehicle.transmission) });
  }
  if (isCar && vehicle.seatingCapacity !== null && vehicle.seatingCapacity !== undefined) {
    const seats = Number(vehicle.seatingCapacity);
    if (Number.isFinite(seats)) {
      specifications.push({
        key: "seats",
        icon: Users,
        value: `${seats} ${seats === 1 ? "seat" : "seats"}`,
      });
    }
  }
  if (!isCar && vehicle.vehicleType === "bike" && vehicle.engineCapacity !== null && vehicle.engineCapacity !== undefined) {
    const capacity = Number(vehicle.engineCapacity);
    if (Number.isFinite(capacity)) {
      specifications.push({ key: "engine", icon: Settings2, value: `${capacity} cc` });
    }
  }
  if (typeof vehicle.withDriver === "boolean") {
    specifications.push({
      key: "driver",
      icon: UserRound,
      value: vehicle.withDriver ? "With driver" : "Without driver",
    });
  }

  return (
    <article className="explore-vehicle-card">
      <Link
        className="explore-card-image-link"
        href={vehicleId ? `/vehicles/${encodeURIComponent(vehicleId)}` : "#"}
        aria-label={vehicleId ? `View details for ${title}` : `${title} details unavailable`}
        onClick={(event) => {
          if (!vehicleId) event.preventDefault();
        }}
      >
        {imageUrl && !imageFailed ? (
          <Image
            src={imageUrl}
            alt={`${title}${vehicle.year ? `, ${vehicle.year}` : ""}`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="explore-image-fallback">
            <VehicleIcon size={42} strokeWidth={1.5} />
            <span>RideNest vehicle</span>
          </div>
        )}
        <span className={`explore-type-badge ${isCar ? "car" : "bike"}`}>
          <VehicleIcon size={14} /> {isCar ? "Car" : "Bike"}
        </span>
      </Link>

      <div className="explore-card-body">
        <div className="explore-card-title-row">
          <div>
            <h2>{title}</h2>
            {vehicle.year !== null && vehicle.year !== undefined && (
              <span className="explore-vehicle-year">{vehicle.year}</span>
            )}
          </div>
          {price ? <strong className="explore-card-price">{price}</strong> : (
            <span className="explore-price-unavailable">Price unavailable</span>
          )}
        </div>

        <p className="explore-card-location">
          <MapPin size={15} />
          {location || "Location not listed"}
        </p>

        {vehicle.description && (
          <p className="explore-card-description">{vehicle.description}</p>
        )}

        {specifications.length > 0 && (
          <div className="explore-card-specs">
            {specifications.map(({ key, icon: Icon, value }) => (
              <span key={key}><Icon size={14} />{value}</span>
            ))}
          </div>
        )}

        {vehicleId ? (
          <Link className="explore-details-link" href={`/vehicles/${encodeURIComponent(vehicleId)}`}>
            View Details <ArrowUpRight size={16} />
          </Link>
        ) : (
          <button type="button" className="explore-details-link unavailable" disabled>
            Details unavailable
          </button>
        )}
      </div>
      <span className="sr-only">Vehicle result {index + 1}</span>
    </article>
  );
}

function VehicleSkeleton() {
  return (
    <div className="explore-skeleton-card" aria-hidden="true">
      <div className="explore-skeleton-image" />
      <div className="explore-skeleton-line wide" />
      <div className="explore-skeleton-line short" />
      <div className="explore-skeleton-specs">
        <i /><i /><i />
      </div>
      <div className="explore-skeleton-button" />
    </div>
  );
}

function FilterField({ label, children }) {
  return (
    <label className="explore-filter-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function exploreErrorMessage(error) {
  if (error instanceof TypeError && error.message === "Failed to fetch") {
    return "Could not reach the vehicle service. Check your connection and try again.";
  }
  return error?.message || "Vehicles could not be loaded. Please try again.";
}

export default function ExploreVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [filterError, setFilterError] = useState("");
  const [sortSelection, setSortSelection] = useState("createdAt:desc");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [searchText]);

  useEffect(() => {
    const id = ++requestId.current;
    const [sortBy, sortOrder] = sortSelection.split(":");
    const requestFilters = {
      page,
      limit: PAGE_SIZE,
      sortBy,
      sortOrder,
    };

    if (debouncedSearch) requestFilters.search = debouncedSearch;
    if (selectedType !== "all") requestFilters.vehicleType = selectedType;

    for (const key of ["brand", "fuelType", "transmission", "city", "area"]) {
      if (appliedFilters[key].trim()) requestFilters[key] = appliedFilters[key].trim();
    }
    if (appliedFilters.minPrice !== "") requestFilters.minPrice = Number(appliedFilters.minPrice);
    if (appliedFilters.maxPrice !== "") requestFilters.maxPrice = Number(appliedFilters.maxPrice);
    if (appliedFilters.withDriver !== "") {
      requestFilters.withDriver = appliedFilters.withDriver === "true";
    }

    const requestTimer = setTimeout(() => {
      if (requestId.current !== id) return;
      setLoading(true);
      setError("");

      getVehicles(requestFilters)
        .then((result) => {
          if (requestId.current !== id) return;
          const pageInfo = result?.pagination;
          const currentPage = Number(pageInfo?.currentPage);
          const totalVehicles = Number(pageInfo?.totalVehicles);
          const totalPages = Number(pageInfo?.totalPages);
          if (
            !Array.isArray(result?.data) ||
            !pageInfo ||
            !Number.isFinite(currentPage) ||
            !Number.isFinite(totalVehicles) ||
            !Number.isFinite(totalPages)
          ) {
            throw new Error("The vehicle service returned an unexpected response.");
          }

          setVehicles(result.data);
          setPagination({
            ...pageInfo,
            currentPage,
            totalVehicles,
            totalPages,
            hasNextPage: Boolean(pageInfo.hasNextPage),
            hasPrevPage: Boolean(pageInfo.hasPrevPage),
          });
        })
        .catch((requestError) => {
          if (requestId.current !== id) return;
          setVehicles([]);
          setPagination(null);
          setError(exploreErrorMessage(requestError));
        })
        .finally(() => {
          if (requestId.current === id) setLoading(false);
        });
    }, 0);

    return () => {
      clearTimeout(requestTimer);
      if (requestId.current === id) requestId.current += 1;
    };
  }, [appliedFilters, debouncedSearch, page, retryCount, selectedType, sortSelection]);

  const updateDraft = (event) => {
    const { name, value } = event.target;
    setDraftFilters((current) => ({ ...current, [name]: value }));
    setFilterError("");
  };

  const applyFilters = (event) => {
    event.preventDefault();
    const min = draftFilters.minPrice === "" ? null : Number(draftFilters.minPrice);
    const max = draftFilters.maxPrice === "" ? null : Number(draftFilters.maxPrice);
    if ((min !== null && (!Number.isFinite(min) || min < 0)) ||
        (max !== null && (!Number.isFinite(max) || max < 0))) {
      setFilterError("Enter valid non-negative prices.");
      return;
    }
    if (min !== null && max !== null && min > max) {
      setFilterError("Minimum price cannot be greater than maximum price.");
      return;
    }

    setAppliedFilters({ ...draftFilters });
    setPage(1);
    setFilterError("");
    setMobileFiltersOpen(false);
  };

  const clearAll = useCallback(() => {
    setDraftFilters({ ...EMPTY_FILTERS });
    setAppliedFilters({ ...EMPTY_FILTERS });
    setSelectedType("all");
    setSearchText("");
    setDebouncedSearch("");
    setSortSelection("createdAt:desc");
    setPage(1);
    setFilterError("");
    setMobileFiltersOpen(false);
  }, []);

  const removeFilter = (key) => {
    if (key === "search") {
      setSearchText("");
      setDebouncedSearch("");
    } else if (key === "vehicleType") {
      setSelectedType("all");
    } else {
      const next = { ...appliedFilters, [key]: "" };
      setAppliedFilters(next);
      setDraftFilters(next);
    }
    setPage(1);
  };

  const chips = [];
  if (debouncedSearch) chips.push({ key: "search", label: `Search: ${debouncedSearch}` });
  if (selectedType !== "all") {
    chips.push({ key: "vehicleType", label: selectedType === "car" ? "Cars" : "Bikes" });
  }
  if (appliedFilters.brand) chips.push({ key: "brand", label: `Brand: ${appliedFilters.brand}` });
  if (appliedFilters.fuelType) chips.push({ key: "fuelType", label: `Fuel: ${displayLabel(appliedFilters.fuelType)}` });
  if (appliedFilters.transmission) chips.push({ key: "transmission", label: displayLabel(appliedFilters.transmission) });
  if (appliedFilters.city) chips.push({ key: "city", label: `City: ${appliedFilters.city}` });
  if (appliedFilters.area) chips.push({ key: "area", label: `Area: ${appliedFilters.area}` });
  if (appliedFilters.minPrice) chips.push({ key: "minPrice", label: `Min ৳${Number(appliedFilters.minPrice).toLocaleString("en-BD")}` });
  if (appliedFilters.maxPrice) chips.push({ key: "maxPrice", label: `Max ৳${Number(appliedFilters.maxPrice).toLocaleString("en-BD")}` });
  if (appliedFilters.withDriver === "true") chips.push({ key: "withDriver", label: "With driver" });
  if (appliedFilters.withDriver === "false") chips.push({ key: "withDriver", label: "Without driver" });

  const clearSearch = () => {
    setSearchText("");
    setDebouncedSearch("");
    setPage(1);
  };

  return (
    <main className="explore-page">
      <div className="explore-container">
        <section className="explore-intro">
          <p className="explore-eyebrow">RIDENEST MARKETPLACE</p>
          <h1>Find Your Perfect Ride</h1>
          <p className="explore-subtitle">Explore cars and bikes for your next journey.</p>
          <div className="explore-search-wrap">
            <Search size={20} aria-hidden="true" />
            <input
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search by brand, model or keyword..."
              aria-label="Search vehicles by brand, model or keyword"
            />
            {searchText && (
              <button type="button" className="explore-search-clear" onClick={clearSearch} aria-label="Clear search">
                <X size={18} />
              </button>
            )}
          </div>
          <p className="explore-result-count" aria-live="polite">
            {loading && !pagination
              ? "Finding available vehicles..."
              : `${(pagination?.totalVehicles ?? 0).toLocaleString("en-BD")} vehicles available`}
          </p>
        </section>

        <div className="explore-type-tabs" role="group" aria-label="Vehicle type">
          <button type="button" className={selectedType === "all" ? "active" : ""} onClick={() => { setSelectedType("all"); setPage(1); }}>
            All Vehicles
          </button>
          <button type="button" className={selectedType === "car" ? "active" : ""} onClick={() => { setSelectedType("car"); setPage(1); }}>
            <CarFront size={17} /> Cars
          </button>
          <button type="button" className={selectedType === "bike" ? "active" : ""} onClick={() => { setSelectedType("bike"); setPage(1); }}>
            <Bike size={17} /> Bikes
          </button>
        </div>

        <div className="explore-layout">
          {mobileFiltersOpen && (
            <button
              type="button"
              className="explore-filter-backdrop"
              aria-label="Close filters"
              onClick={() => setMobileFiltersOpen(false)}
            />
          )}
          <aside className={`explore-filter-panel ${mobileFiltersOpen ? "open" : ""}`}>
            <div className="explore-filter-heading">
              <div><SlidersHorizontal size={18} /><h2>Filters</h2></div>
              <button type="button" className="explore-filter-close" onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters">
                <X size={19} />
              </button>
            </div>

            <form onSubmit={applyFilters}>
              <FilterField label="Brand">
                <input name="brand" value={draftFilters.brand} onChange={updateDraft} placeholder="e.g. Toyota" />
              </FilterField>
              <FilterField label="Fuel type">
                <select name="fuelType" value={draftFilters.fuelType} onChange={updateDraft}>
                  <option value="">All fuel types</option>
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="electric">Electric</option>
                </select>
              </FilterField>
              <FilterField label="Transmission">
                <select name="transmission" value={draftFilters.transmission} onChange={updateDraft}>
                  <option value="">All transmissions</option>
                  <option value="automatic">Automatic</option>
                  <option value="manual">Manual</option>
                </select>
              </FilterField>
              <FilterField label="City">
                <input name="city" value={draftFilters.city} onChange={updateDraft} placeholder="e.g. Dhaka" />
              </FilterField>
              <FilterField label="Area">
                <input name="area" value={draftFilters.area} onChange={updateDraft} placeholder="e.g. Banani" />
              </FilterField>
              <div className="explore-filter-price">
                <FilterField label="Min price / day">
                  <input name="minPrice" type="number" min="0" value={draftFilters.minPrice} onChange={updateDraft} placeholder="৳ Min" />
                </FilterField>
                <FilterField label="Max price / day">
                  <input name="maxPrice" type="number" min="0" value={draftFilters.maxPrice} onChange={updateDraft} placeholder="৳ Max" />
                </FilterField>
              </div>
              <FilterField label="Driver option">
                <select name="withDriver" value={draftFilters.withDriver} onChange={updateDraft}>
                  <option value="">All options</option>
                  <option value="true">With driver</option>
                  <option value="false">Without driver</option>
                </select>
              </FilterField>
              {filterError && <p className="explore-filter-error" role="alert">{filterError}</p>}
              <button type="submit" className="explore-apply-button">Apply filters</button>
              <button type="button" className="explore-clear-button" onClick={clearAll}>Clear all filters</button>
            </form>
          </aside>

          <section className="explore-results" aria-label="Vehicle results">
            <div className="explore-results-toolbar">
              <div className="explore-results-title">
                <h2>Available rides</h2>
                {pagination && <span>{pagination.totalVehicles.toLocaleString("en-BD")} results</span>}
              </div>
              <div className="explore-results-actions">
                <button type="button" className="explore-mobile-filter-button" onClick={() => setMobileFiltersOpen(true)}>
                  <SlidersHorizontal size={16} /> Filters{chips.length > 0 ? ` (${chips.length})` : ""}
                </button>
                <label className="explore-sort">
                  <span><SlidersHorizontal size={15} /> Sort:</span>
                  <select
                    value={sortSelection}
                    onChange={(event) => {
                      setSortSelection(event.target.value);
                      setPage(1);
                    }}
                    aria-label="Sort vehicles"
                  >
                    {Object.entries(SORT_OPTIONS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {chips.length > 0 && (
              <div className="explore-active-filters" aria-label="Active filters">
                {chips.map((chip) => (
                  <button type="button" key={`${chip.key}-${chip.label}`} onClick={() => removeFilter(chip.key)}>
                    {chip.label}<X size={13} />
                  </button>
                ))}
                <button type="button" className="explore-clear-chips" onClick={clearAll}>Clear all</button>
              </div>
            )}

            {error ? (
              <div className="explore-state explore-error-state" role="alert">
                <div className="explore-state-icon"><Search size={22} /></div>
                <h3>We couldn&apos;t load vehicles</h3>
                <p>{error}</p>
                <button type="button" className="explore-primary-button" onClick={() => setRetryCount((count) => count + 1)}>
                  Try again
                </button>
              </div>
            ) : loading ? (
              <div className="explore-vehicle-grid" aria-label="Loading vehicles" aria-busy="true">
                {Array.from({ length: 6 }, (_, index) => <VehicleSkeleton key={index} />)}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="explore-state">
                <div className="explore-state-icon"><Search size={22} /></div>
                <h3>No vehicles found. Try adjusting your filters.</h3>
                <p>Try a different search or clear some filters to see more rides.</p>
                <button type="button" className="explore-primary-button" onClick={clearAll}>Clear filters</button>
              </div>
            ) : (
              <>
                <div className="explore-vehicle-grid">
                  {vehicles.map((vehicle, index) => (
                    <VehicleCard
                      key={vehicle._id ? String(vehicle._id) : `${vehicle.brand || "vehicle"}-${vehicle.model || ""}-${index}`}
                      vehicle={vehicle}
                      index={index}
                    />
                  ))}
                </div>
                {pagination && pagination.totalVehicles > 0 && (
                  <nav className="explore-pagination" aria-label="Vehicle results pages">
                    <button
                      type="button"
                      onClick={() => setPage(pagination.currentPage - 1)}
                      disabled={!pagination.hasPrevPage || loading}
                    >
                      <ChevronLeft size={17} /> Previous
                    </button>
                    <span>Page <strong>{pagination.currentPage}</strong> of <strong>{Math.max(1, pagination.totalPages)}</strong></span>
                    <button
                      type="button"
                      onClick={() => setPage(pagination.currentPage + 1)}
                      disabled={!pagination.hasNextPage || loading}
                    >
                      Next <ChevronRight size={17} />
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

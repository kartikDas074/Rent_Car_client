"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Bike,
  CarFront,
  CalendarDays,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, Section } from "@/Component/DashboardParts";
import { authClient } from "@/lib/auth-client";
import { deleteVehicle, getMyVehicles } from "@/lib/vehicle";

const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  {
    label: "Add Vehicle",
    href: "/dashboard/owner/add-vehicle",
    icon: "PlusCircle",
  },
  {
    label: "Bookings",
    href: "/dashboard/owner/bookings",
    icon: "CalendarDays",
  },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];

const statusOptions = [
  ["", "All statuses"],
  ["approved", "Approved"],
  ["pending", "Pending"],
  ["rejected", "Rejected"],
];

function formatCurrency(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "—";
  }
  return `৳${new Intl.NumberFormat("en-BD").format(Number(value))}`;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function StatusBadge({ status }) {
  const value = typeof status === "string" ? status : "unknown";
  return (
    <span className={`owner-vehicle-status status-${value}`}>
      {value.replaceAll("_", " ")}
    </span>
  );
}

function VehicleSkeleton() {
  return (
    <article className="owner-vehicle-card owner-vehicle-skeleton" aria-hidden="true">
      <div className="owner-vehicle-skeleton-image" />
      <div className="owner-vehicle-skeleton-body">
        <span /><span /><span /><span />
      </div>
    </article>
  );
}

export default function OwnerVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [refresh, setRefresh] = useState(0);

  const loadVehicles = useCallback(async () => {
    const { data: tokenData, error: tokenError } = await authClient.token();
    if (tokenError || !tokenData?.token) {
      throw new Error("Please sign in again to view your vehicles.");
    }
    return getMyVehicles({ page, limit: 12, status }, tokenData.token);
  }, [page, status]);

  useEffect(() => {
    let active = true;
    loadVehicles()
      .then((result) => {
        if (!active) return;
        const responseData = result?.data;
        setVehicles(
          Array.isArray(responseData?.vehicles) ? responseData.vehicles : [],
        );
        setPagination(
          responseData?.pagination || {
            page: 1,
            limit: 12,
            total: 0,
            totalPages: 0,
          },
        );
      })
      .catch((requestError) => {
        if (!active) return;
        setError(requestError.message || "Your vehicles could not be loaded.");
        setVehicles([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadVehicles, refresh]);

  const handleStatusChange = (event) => {
    setLoading(true);
    setError("");
    setNotice("");
    setPage(1);
    setStatus(event.target.value);
  };

  const handleDelete = async (vehicle) => {
    const label = [vehicle.brand, vehicle.model].filter(Boolean).join(" ");
    if (
      !window.confirm(
        `Are you sure you want to delete ${label || "this vehicle"}? This action may not be reversible.`,
      )
    ) {
      return;
    }

    setDeletingId(String(vehicle._id));
    setError("");
    setNotice("");
    try {
      const { data: tokenData, error: tokenError } = await authClient.token();
      if (tokenError || !tokenData?.token) {
        throw new Error("Please sign in again to delete this vehicle.");
      }
      await deleteVehicle(vehicle._id, tokenData.token);
      setNotice(`${label || "Vehicle"} was deleted.`);
      setLoading(true);
      setRefresh((value) => value + 1);
    } catch (deleteError) {
      const blocked =
        deleteError.status === 409
          ? "This vehicle cannot be deleted while active bookings or unresolved payment/refund obligations exist."
          : deleteError.message || "Vehicle could not be deleted.";
      setError(blocked);
    } finally {
      setDeletingId("");
    }
  };

  return (
    <DashboardLayout
      role="owner"
      title="My Vehicles"
      subtitle="Manage your vehicle listings"
      navItems={navItems}
    >
      <div className="owner-vehicles-page">
        <div className="owner-vehicles-heading">
          <div>
            <h2>Manage your listings</h2>
            <p>
              Manage your listed vehicles, update their information, and
              control your listings.
            </p>
          </div>
          <Link className="owner-add-vehicle" href="/dashboard/owner/add-vehicle">
            <Plus size={17} /> Add New Vehicle
          </Link>
        </div>

        <Section
          title="Your vehicles"
          description={`${pagination.total || 0} listing${pagination.total === 1 ? "" : "s"}`}
          action={
            <label className="owner-vehicle-filter">
              <span className="sr-only">Filter by listing status</span>
              <select value={status} onChange={handleStatusChange}>
                {statusOptions.map(([value, label]) => (
                  <option value={value} key={value}>{label}</option>
                ))}
              </select>
            </label>
          }
        >
          {notice && <p className="owner-vehicle-notice success" role="status">{notice}</p>}
          {error && <p className="owner-vehicle-notice error" role="alert">{error}</p>}

          {loading ? (
            <div className="owner-vehicle-grid" aria-label="Loading vehicles" aria-busy="true">
              {Array.from({ length: 6 }, (_, index) => (
                <VehicleSkeleton key={index} />
              ))}
            </div>
          ) : error ? (
            <section className="owner-vehicle-error-state">
              <h3>We couldn’t load your vehicles</h3>
              <p>Check your connection, then try loading the list again.</p>
              <button
                type="button"
                className="owner-add-vehicle"
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setRefresh((value) => value + 1);
                }}
              >
                Try again
              </button>
            </section>
          ) : vehicles.length === 0 ? (
            status ? (
              <EmptyState
                title="No vehicles match this status"
                description="Choose another status filter or add a new vehicle listing."
                actionHref="/dashboard/owner/add-vehicle"
                actionLabel="Add New Vehicle"
              />
            ) : (
              <EmptyState
                title="You haven't added any vehicles yet."
                description="Add your first vehicle to start creating a RideNest listing."
                actionHref="/dashboard/owner/add-vehicle"
                actionLabel="Add Your First Vehicle"
              />
            )
          ) : (
            <div className="owner-vehicle-grid">
              {vehicles.map((vehicle) => {
                const vehicleId = String(vehicle._id);
                const VehicleIcon =
                  vehicle.vehicleType === "bike" ? Bike : CarFront;
                const imageUrl = Array.isArray(vehicle.images)
                  ? vehicle.images[0]
                  : "";
                return (
                  <article className="owner-vehicle-card" key={vehicleId}>
                    <div className="owner-vehicle-image">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={`${vehicle.brand || ""} ${vehicle.model || ""}`.trim() || "Vehicle"}
                          fill
                          sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                          unoptimized
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : null}
                      <div className="owner-vehicle-image-fallback">
                        <VehicleIcon size={34} />
                        <span>No image available</span>
                      </div>
                      <span className="owner-vehicle-type">
                        <VehicleIcon size={14} />
                        {vehicle.vehicleType === "bike" ? "Bike" : "Car"}
                      </span>
                    </div>

                    <div className="owner-vehicle-card-body">
                      <div className="owner-vehicle-card-title">
                        <div>
                          <h3>{vehicle.brand} {vehicle.model}</h3>
                          <p>{vehicle.year || "Year not provided"} · {vehicle.fuelType || "Fuel not specified"} · {vehicle.transmission || "Transmission not specified"}</p>
                        </div>
                        <StatusBadge status={vehicle.status} />
                      </div>

                      <div className="owner-vehicle-price">
                        <strong>{formatCurrency(vehicle.pricePerDay)}</strong>
                        <span>/ day</span>
                      </div>

                      <div className="owner-vehicle-facts">
                        <span><MapPin size={14} /> {[vehicle.location?.city, vehicle.location?.area].filter(Boolean).join(", ") || "Location not provided"}</span>
                        <span><CalendarDays size={14} /> {vehicle.availability || "Availability not specified"}</span>
                        {formatDate(vehicle.createdAt) && (
                          <span className="owner-vehicle-listed">Listed {formatDate(vehicle.createdAt)}</span>
                        )}
                      </div>

                      <div className="owner-vehicle-actions">
                        <Link
                          className="owner-vehicle-edit"
                          href={`/dashboard/owner/vehicles/${encodeURIComponent(vehicleId)}/edit`}
                        >
                          <Pencil size={15} /> Edit
                        </Link>
                        <button
                          type="button"
                          className="owner-vehicle-delete"
                          onClick={() => handleDelete(vehicle)}
                          disabled={Boolean(deletingId)}
                        >
                          <Trash2 size={15} />
                          {deletingId === vehicleId ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && pagination.totalPages > 1 && (
            <div className="owner-vehicle-pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setLoading(true);
                  setPage((value) => Math.max(1, value - 1));
                }}
              >
                Previous
              </button>
              <span>Page {page} of {pagination.totalPages}</span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => {
                  setLoading(true);
                  setPage((value) => Math.min(pagination.totalPages, value + 1));
                }}
              >
                Next
              </button>
            </div>
          )}
        </Section>
      </div>
    </DashboardLayout>
  );
}

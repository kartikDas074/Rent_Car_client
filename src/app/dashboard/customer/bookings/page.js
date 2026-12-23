"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, CarFront, MapPin } from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, Section } from "@/Component/DashboardParts";
import { authClient } from "@/lib/auth-client";
import { getBookings } from "@/lib/vehicle";

const navItems = [
  { label: "Overview", href: "/dashboard/customer", icon: "LayoutDashboard" },
  { label: "My Bookings", href: "/dashboard/customer/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/customer/profile", icon: "UserRound" },
];

const bookingStatuses = [
  ["", "All statuses"],
  ["pending_payment", "Awaiting payment"],
  ["pending_owner_approval", "Awaiting owner approval"],
  ["confirmed", "Confirmed"],
  ["rejected", "Rejected"],
  ["expired", "Expired"],
  ["completed", "Completed"],
];
function titleCase(value) {
  return String(value || "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00.000Z`)
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
}

function formatMoney(value, currency = "BDT") {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "—";
  }
  const amount = new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 2,
  }).format(Number(value));
  return currency === "BDT" ? `৳${amount}` : `${currency} ${amount}`;
}

function validImageUrl(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value);
}

function BookingCard({ booking }) {
  const bookingId = String(booking._id);
  const vehicle = booking.vehicle;
  const image = Array.isArray(vehicle?.images)
    ? vehicle.images.find(validImageUrl)
    : null;
  const location = [vehicle?.location?.area, vehicle?.location?.city]
    .filter(Boolean)
    .join(", ");

  return (
    <article className="customer-booking-card">
      {image ? (
        <Image
          className="customer-booking-image"
          src={image}
          alt=""
          width={380}
          height={356}
          sizes="(max-width: 520px) 100vw, 190px"
          unoptimized
        />
      ) : (
        <div className="customer-booking-image-placeholder" aria-hidden="true">
          <CarFront size={28} />
        </div>
      )}
      <div className="customer-booking-content">
        <div className="customer-booking-heading">
          <div className="customer-booking-vehicle">
            <h3>
              {vehicle
                ? `${vehicle.brand || ""} ${vehicle.model || ""}`.trim() || "Vehicle"
                : "Vehicle no longer available"}
            </h3>
            <p>
              Booking #{bookingId.slice(-8)}
              {vehicle?.vehicleType && ` · ${titleCase(vehicle.vehicleType)}`}
              {vehicle?.year && ` · ${vehicle.year}`}
            </p>
          </div>
          <div className="booking-badges">
            <span className={`booking-badge status-${booking.status}`}>
              {titleCase(booking.status)}
            </span>
            <span className={`booking-badge payment-${booking.paymentStatus}`}>
              {titleCase(booking.paymentStatus)}
            </span>
            {booking.refund?.status && (
              <span className={`booking-badge refund-${booking.refund.status}`}>
                Refund {titleCase(booking.refund.status)}
              </span>
            )}
          </div>
        </div>
        <div className="customer-booking-summary">
          <p>
            <CalendarDays size={15} aria-hidden="true" />
            {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
            {booking.rentalDays ? ` · ${booking.rentalDays} days` : ""}
          </p>
          {location && (
            <p><MapPin size={15} aria-hidden="true" />{location}</p>
          )}
          <p>
            <span>Total</span>
            <strong>{formatMoney(booking.totalAmount, booking.currency)}</strong>
          </p>
        </div>
        <div className="customer-booking-footer">
          <span>Created {formatDate(booking.createdAt)}</span>
          <Link href={`/dashboard/customer/bookings/${encodeURIComponent(bookingId)}`}>
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function CustomerBookings() {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  const fetchBookings = useCallback(async () => {
    const { data, error: tokenError } = await authClient.token();
    if (tokenError || !data?.token) {
      const requestError = new Error("Please sign in again to view your bookings.");
      requestError.status = 401;
      throw requestError;
    }
    return getBookings({ page, limit: 10, status }, data.token);
  }, [page, status]);

  useEffect(() => {
    let active = true;
    fetchBookings()
      .then((result) => {
        if (!active) return;
        setBookings(Array.isArray(result?.data) ? result.data : []);
        setPagination(result?.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((requestError) => {
        if (!active) return;
        setBookings([]);
        setPagination({ page: 1, totalPages: 1, total: 0 });
        setError({
          message: requestError.message || "Bookings could not be loaded.",
          status: requestError.status,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchBookings, retry]);

  const changeStatus = (nextStatus) => {
    setLoading(true);
    setError(null);
    setPage(1);
    setStatus(nextStatus);
  };

  return (
    <DashboardLayout
      role="customer"
      title="My Bookings"
      subtitle="Manage and track all your vehicle rental bookings."
      navItems={navItems}
    >
      <Section
        title="Booking history"
        description={
          loading
            ? "Loading your bookings..."
            : error
              ? "Booking information is unavailable"
              : `${pagination.total} booking${pagination.total === 1 ? "" : "s"}`
        }
      >
        <div className="customer-booking-toolbar">
          <label className="booking-filter">
            <span>Filter by booking status</span>
            <select
              value={status}
              onChange={(event) => changeStatus(event.target.value)}
              aria-label="Filter bookings by status"
            >
              {bookingStatuses.map(([value, label]) => (
                <option key={value || "all"} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <div className="customer-booking-error" role="alert">
            <div>
              <strong>Bookings couldn’t be loaded</strong>
              <p>{error.message}</p>
              {error.status === 401 && (
                <Link href="/sign-in?next=%2Fdashboard%2Fcustomer%2Fbookings">
                  Sign in again
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError(null);
                setRetry((value) => value + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="booking-loading" role="status">
            <span className="dashboard-spinner" />
            Loading bookings...
          </div>
        ) : error ? null : bookings.length === 0 ? (
          <EmptyState
            title={status ? "No bookings with this status" : "No bookings yet"}
            description={
              status
                ? "Try another status filter to find a booking."
                : "Your vehicle rental bookings and payment status will appear here."
            }
            actionHref={status ? undefined : "/explore"}
            actionLabel="Explore vehicles"
          />
        ) : (
          <div className="customer-booking-list">
            {bookings.map((booking) => (
              <BookingCard key={String(booking._id)} booking={booking} />
            ))}
          </div>
        )}

        {!loading && !error && pagination.totalPages > 1 && (
          <div className="booking-pagination">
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
    </DashboardLayout>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense, useCallback, useEffect, useState } from "react";
import { ArrowLeft, CarFront, MapPin } from "lucide-react";
import { useParams } from "next/navigation";
import DashboardLayout from "@/Component/DashboardLayout";
import { authClient } from "@/lib/auth-client";
import { getBookingById } from "@/lib/vehicle";

const navItems = [
  { label: "Overview", href: "/dashboard/customer", icon: "LayoutDashboard" },
  { label: "My Bookings", href: "/dashboard/customer/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/customer/profile", icon: "UserRound" },
];
const paidStatuses = new Set(["paid", "partially_refunded", "refunded"]);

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
        month: "long",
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

function CustomerBookingDetailsContent() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  const fetchBooking = useCallback(async () => {
    const { data, error: tokenError } = await authClient.token();
    if (tokenError || !data?.token) {
      const requestError = new Error("Please sign in again to view this booking.");
      requestError.status = 401;
      throw requestError;
    }
    return getBookingById(id, data.token);
  }, [id]);

  useEffect(() => {
    let active = true;
    fetchBooking()
      .then((result) => {
        if (!active) return;
        if (!result?.success || !result?.data) {
          throw new Error(result?.message || "Booking details were not returned.");
        }
        setBooking(result.data);
      })
      .catch((requestError) => {
        if (!active) return;
        setBooking(null);
        setError({
          message: requestError.message || "Booking details could not be loaded.",
          status: requestError.status,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchBooking, retry]);

  const vehicle = booking?.vehicle;
  const image = Array.isArray(vehicle?.images)
    ? vehicle.images.find(validImageUrl)
    : null;
  const location = [vehicle?.location?.area, vehicle?.location?.city]
    .filter(Boolean)
    .join(", ");

  return (
    <DashboardLayout
      role="customer"
      title="Booking Details"
      subtitle="Review your rental and payment information"
      navItems={navItems}
    >
      <Link className="customer-booking-back" href="/dashboard/customer/bookings">
        <ArrowLeft size={16} /> Back to My Bookings
      </Link>

      {error && (
        <div className="customer-booking-error" role="alert">
          <div>
            <strong>Booking details couldn’t be loaded</strong>
            <p>{error.message}</p>
            {error.status === 401 && (
              <Link href={`/sign-in?next=${encodeURIComponent(`/dashboard/customer/bookings/${id}`)}`}>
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
          Loading booking details...
        </div>
      ) : booking ? (
        <section className="customer-booking-detail">
          <div className="customer-detail-vehicle">
            {image ? (
              <Image
                src={image}
                alt=""
                width={440}
                height={300}
                sizes="(max-width: 520px) 100vw, 220px"
                unoptimized
              />
            ) : (
              <div className="customer-detail-image-placeholder" aria-hidden="true">
                <CarFront size={34} />
              </div>
            )}
            <div>
              <p className="customer-detail-kicker">
                Booking #{String(booking._id).slice(-8)}
              </p>
              <h2>
                {vehicle
                  ? `${vehicle.brand || ""} ${vehicle.model || ""}`.trim() || "Vehicle"
                  : "Vehicle no longer available"}
              </h2>
              {vehicle && (
                <p className="customer-detail-vehicle-info">
                  {vehicle.vehicleType && titleCase(vehicle.vehicleType)}
                  {vehicle.year ? ` · ${vehicle.year}` : ""}
                  {location && (
                    <span><MapPin size={14} />{location}</span>
                  )}
                </p>
              )}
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
          </div>

          <div className="customer-detail-grid">
            <section>
              <h3>Rental information</h3>
              <dl>
                <div><dt>Start date</dt><dd>{formatDate(booking.startDate)}</dd></div>
                <div><dt>End date</dt><dd>{formatDate(booking.endDate)}</dd></div>
                <div><dt>Rental duration</dt><dd>{booking.rentalDays ? `${booking.rentalDays} days` : "—"}</dd></div>
                <div><dt>Price per day</dt><dd>{formatMoney(booking.pricePerDay, booking.currency)}</dd></div>
                <div><dt>Total booking amount</dt><dd>{formatMoney(booking.totalAmount, booking.currency)}</dd></div>
                <div><dt>Created</dt><dd>{formatDate(booking.createdAt)}</dd></div>
              </dl>
            </section>
            <section>
              <h3>Payment information</h3>
              <dl>
                <div><dt>Payment status</dt><dd>{titleCase(booking.paymentStatus)}</dd></div>
                {paidStatuses.has(booking.paymentStatus) && (
                  <div><dt>Paid amount</dt><dd>{formatMoney(booking.totalAmount, booking.currency)}</dd></div>
                )}
                {booking.paidAt && (
                  <div><dt>Payment date</dt><dd>{formatDate(booking.paidAt)}</dd></div>
                )}
                {booking.paymentMethod && (
                  <div><dt>Payment method</dt><dd>{titleCase(booking.paymentMethod)}</dd></div>
                )}
                {booking.refund && (
                  <>
                    <div><dt>Refund status</dt><dd>{titleCase(booking.refund.status)}</dd></div>
                    {booking.refund.amount !== undefined && (
                      <div><dt>Refund amount</dt><dd>{formatMoney(booking.refund.amount, booking.refund.currency || booking.currency)}</dd></div>
                    )}
                  </>
                )}
                {!booking.paidAt && !booking.paymentMethod && !booking.refund && (
                  <div><dt>Payment details</dt><dd>Payment has not been completed.</dd></div>
                )}
              </dl>
            </section>
          </div>
        </section>
      ) : null}
    </DashboardLayout>
  );
}

export default function CustomerBookingDetails() {
  return (
    <Suspense
      fallback={
        <div className="dashboard-loading" role="status">
          <span className="dashboard-spinner" />
          Loading booking details...
        </div>
      }
    >
      <CustomerBookingDetailsContent />
    </Suspense>
  );
}

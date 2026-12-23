"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  Clock3,
  RotateCcw,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  getBookings,
  retryBookingRefund,
  updateBookingStatus,
} from "@/lib/vehicle";
import { EmptyState, Section } from "@/Component/DashboardParts";

const bookingStatuses = [
  ["", "All booking statuses"],
  ["pending_payment", "Awaiting payment"],
  ["pending_owner_approval", "Awaiting owner approval"],
  ["confirmed", "Confirmed"],
  ["rejected", "Rejected"],
  ["expired", "Expired"],
  ["completed", "Completed"],
];

const paymentStatuses = [
  ["", "All payment statuses"],
  ["unpaid", "Unpaid"],
  ["paid", "Paid"],
  ["failed", "Failed"],
  ["refunded", "Refunded"],
  ["partially_refunded", "Partially refunded"],
];

const refundStatuses = [
  ["", "All refund statuses"],
  ["not_required", "No refund"],
  ["pending", "Refund pending"],
  ["succeeded", "Refunded"],
  ["failed", "Refund failed"],
];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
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

function titleCase(value) {
  return String(value || "unknown")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function SelectFilter({ label, value, options, onChange }) {
  return (
    <label className="booking-filter">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([optionValue, text]) => (
          <option key={optionValue} value={optionValue}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function BookingManagement({ role }) {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [refundStatus, setRefundStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeAction, setActiveAction] = useState("");
  const [refresh, setRefresh] = useState(0);

  const loadBookings = useCallback(async () => {
    const { data, error: tokenError } = await authClient.token();
    if (tokenError || !data?.token) {
      throw new Error("Your session expired. Please sign in again.");
    }
    return getBookings(
      { page, limit: 20, status, paymentStatus, refundStatus },
      data.token,
    );
  }, [page, paymentStatus, refundStatus, status]);

  useEffect(() => {
    let active = true;
    loadBookings()
      .then((result) => {
        if (!active) return;
        setBookings(Array.isArray(result.data) ? result.data : []);
        setPagination(result.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((loadError) => {
        if (!active) return;
        setError(loadError.message || "Bookings could not be loaded.");
        setBookings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadBookings, refresh]);

  const changeFilter = (setter) => (value) => {
    setLoading(true);
    setError("");
    setter(value);
    setPage(1);
    setNotice("");
  };

  const performAction = async (booking, action) => {
    const actionLabel =
      action === "reject"
        ? "reject this booking"
        : action === "retry-refund"
          ? "retry the full Stripe refund"
          : action === "completed"
            ? "mark this rental completed"
            : "approve this booking";
    if (!window.confirm(`Are you sure you want to ${actionLabel}?`)) return;

    setActiveAction(`${booking._id}:${action}`);
    setError("");
    setNotice("");
    try {
      const { data, error: tokenError } = await authClient.token();
      if (tokenError || !data?.token) {
        throw new Error("Your session expired. Please sign in again.");
      }
      if (action === "retry-refund") {
        await retryBookingRefund(booking._id, data.token);
      } else {
        const nextStatus =
          action === "reject" ? "rejected" : action;
        await updateBookingStatus(booking._id, nextStatus, data.token);
      }
      setNotice(
        action === "retry-refund"
          ? "Refund retry submitted."
          : `Booking ${action === "reject" ? "rejected" : action}.`,
      );
    } catch (actionError) {
      setError(
        actionError.message ||
          "The booking action could not be completed. Refresh and check its current status.",
      );
    } finally {
      setActiveAction("");
      setLoading(true);
      setRefresh((value) => value + 1);
    }
  };

  return (
    <>
      <Section
        title="Booking activity"
        description={`${pagination.total || 0} booking record${pagination.total === 1 ? "" : "s"}`}
      >
        <div className="booking-filters">
          <SelectFilter
            label="Booking"
            value={status}
            options={bookingStatuses}
            onChange={changeFilter(setStatus)}
          />
          <SelectFilter
            label="Payment"
            value={paymentStatus}
            options={paymentStatuses}
            onChange={changeFilter(setPaymentStatus)}
          />
          <SelectFilter
            label="Refund"
            value={refundStatus}
            options={refundStatuses}
            onChange={changeFilter(setRefundStatus)}
          />
        </div>

        {notice && <p className="booking-notice" role="status">{notice}</p>}
        {error && <p className="booking-error" role="alert">{error}</p>}

        {loading ? (
          <div className="booking-loading" role="status">
            <span className="dashboard-spinner" />
            Loading bookings...
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description="Bookings matching these filters will appear here."
          />
        ) : (
          <div className="booking-list">
            {bookings.map((booking) => {
              const bookingId = String(booking._id);
              const canApprove =
                booking.status === "pending_owner_approval" &&
                booking.paymentStatus === "paid";
              const canReject = [
                "pending_payment",
                "pending_owner_approval",
              ].includes(booking.status);
              const canComplete =
                booking.status === "confirmed" &&
                booking.paymentStatus === "paid";
              const canRetryRefund =
                role === "admin" &&
                booking.status === "rejected" &&
                booking.paymentStatus === "paid" &&
                (booking.refund?.status === "failed" ||
                  booking.paymentReviewStatus === "refund_required");

              return (
                <article className="booking-record" key={bookingId}>
                  <div className="booking-record-main">
                    <div className="booking-record-title">
                      <CalendarDays size={18} aria-hidden="true" />
                      <div>
                        <h3>
                          {booking.vehicle?.brand || "Vehicle"}{" "}
                          {booking.vehicle?.model || ""}
                        </h3>
                        <p>Booking #{bookingId.slice(-8)}</p>
                      </div>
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

                  <div className="booking-record-facts">
                    <div>
                      <span>Rental dates</span>
                      <strong>{formatDate(booking.startDate)} – {formatDate(booking.endDate)}</strong>
                    </div>
                    <div>
                      <span>Renter</span>
                      <strong>{booking.customer?.name || "Customer"}</strong>
                      {role === "admin" && booking.customer?.email && (
                        <small>{booking.customer.email}</small>
                      )}
                    </div>
                    <div>
                      <span>Total</span>
                      <strong>{formatMoney(booking.totalAmount, booking.currency)}</strong>
                    </div>
                  </div>

                  {(booking.paymentReviewStatus ||
                    booking.refund?.failureReason) && (
                    <p className="booking-review-note">
                      <Clock3 size={15} />
                      {booking.refund?.failureReason ||
                        `Payment review: ${titleCase(booking.paymentReviewStatus)}`}
                    </p>
                  )}

                  <div className="booking-record-footer">
                    <span>Created {formatDate(booking.createdAt)}</span>
                    <div className="booking-actions">
                      {canApprove && (
                        <button
                          type="button"
                          className="booking-action approve"
                          disabled={Boolean(activeAction)}
                          onClick={() => performAction(booking, "confirmed")}
                        >
                          <Check size={15} /> Approve
                        </button>
                      )}
                      {canComplete && (
                        <button
                          type="button"
                          className="booking-action"
                          disabled={Boolean(activeAction)}
                          onClick={() => performAction(booking, "completed")}
                        >
                          Mark completed
                        </button>
                      )}
                      {canReject && (
                        <button
                          type="button"
                          className="booking-action reject"
                          disabled={Boolean(activeAction)}
                          onClick={() => performAction(booking, "reject")}
                        >
                          <X size={15} /> Reject
                        </button>
                      )}
                      {canRetryRefund && (
                        <button
                          type="button"
                          className="booking-action retry"
                          disabled={Boolean(activeAction)}
                          onClick={() => performAction(booking, "retry-refund")}
                        >
                          <RotateCcw size={15} /> Retry refund
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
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
    </>
  );
}

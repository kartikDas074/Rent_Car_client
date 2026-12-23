"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  CarFront,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Eye,
  Search,
  X,
} from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, MetricCard, Section } from "@/Component/DashboardParts";
import { authClient } from "@/lib/auth-client";
import {
  getAdminPaymentDetails,
  getAdminPayments,
} from "@/lib/admin-payments";

const navItems = [
  { label: "Overview", href: "/dashboard/admin", icon: "LayoutDashboard" },
  { label: "Manage Users", href: "/dashboard/admin/users", icon: "Users" },
  { label: "Manage Vehicles", href: "/dashboard/admin/vehicles", icon: "Car" },
  { label: "Manage Bookings", href: "/dashboard/admin/bookings", icon: "CalendarDays" },
  { label: "Payments", href: "/dashboard/admin/payments", icon: "CreditCard" },
];

const paymentStatuses = [
  ["", "All payment statuses"],
  ["unpaid", "Unpaid"],
  ["paid", "Paid"],
  ["failed", "Failed"],
  ["refunded", "Refunded"],
  ["partially_refunded", "Partially refunded"],
];
const bookingStatuses = [
  ["", "All booking statuses"],
  ["pending_payment", "Awaiting payment"],
  ["pending_owner_approval", "Awaiting owner approval"],
  ["confirmed", "Confirmed"],
  ["rejected", "Rejected"],
  ["expired", "Expired"],
  ["completed", "Completed"],
];
const countFormatter = new Intl.NumberFormat("en-BD");
const amountFormatter = new Intl.NumberFormat("en-BD", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const emptyFilters = {
  search: "",
  paymentStatus: "",
  bookingStatus: "",
  fromDate: "",
  toDate: "",
  currency: "",
};

function formatCurrency(value, currency = "BDT") {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  if (!/^[A-Z]{3}$/.test(currency)) {
    return `${currency || "Unknown"} ${amountFormatter.format(amount)}`;
  }
  try {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amountFormatter.format(amount)}`;
  }
}

function formatDate(value, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(
    "en-BD",
    withTime
      ? {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        }
      : { day: "numeric", month: "short", year: "numeric" },
  ).format(date);
}

function statusLabel(value) {
  if (!value) return "Unknown";
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function PaymentStatus({ status }) {
  return (
    <span
      className={`admin-payment-status status-${String(status || "unknown").replace(/[^a-z_]/g, "")}`}
    >
      {statusLabel(status)}
    </span>
  );
}

function MetricSkeleton() {
  return (
    <article className="metric-card owner-metric-skeleton" aria-hidden="true">
      <span className="owner-skeleton-icon" />
      <span className="owner-skeleton-copy"><i /><i /></span>
    </article>
  );
}

function DetailField({ label, children, wide = false }) {
  return (
    <div className={wide ? "admin-payment-detail-field wide" : "admin-payment-detail-field"}>
      <dt>{label}</dt>
      <dd>{children || "—"}</dd>
    </div>
  );
}

function TransactionDetails({
  bookingId,
  details,
  loading,
  error,
  onClose,
  onRetry,
}) {
  useEffect(() => {
    if (!bookingId) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [bookingId, onClose]);

  if (!bookingId) return null;

  return (
    <div
      className="admin-payment-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="admin-payment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-payment-modal-title"
      >
        <header className="admin-payment-modal-header">
          <div>
            <span className="admin-payment-modal-kicker">Read-only record</span>
            <h2 id="admin-payment-modal-title">Transaction details</h2>
            <p>Booking ID: {bookingId}</p>
          </div>
          <button
            type="button"
            className="admin-payment-close"
            aria-label="Close transaction details"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </header>

        {loading ? (
          <div className="admin-payment-detail-loading" role="status">
            <span className="dashboard-spinner" />
            Loading transaction details...
          </div>
        ) : error ? (
          <div className="admin-payment-detail-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={onRetry}>Retry</button>
          </div>
        ) : details ? (
          <>
            <div className="admin-payment-detail-summary">
              <div>
                <span>Payment status</span>
                <PaymentStatus status={details.paymentStatus} />
              </div>
              <strong>{formatCurrency(details.totalAmount, details.currency)}</strong>
            </div>

            <section className="admin-payment-detail-section">
              <h3>Payment</h3>
              <dl className="admin-payment-detail-grid">
                <DetailField label="Payment status">
                  <PaymentStatus status={details.paymentStatus} />
                </DetailField>
                <DetailField label="Booking status">
                  {statusLabel(details.status)}
                </DetailField>
                <DetailField label="Amount">
                  {formatCurrency(details.totalAmount, details.currency)}
                </DetailField>
                <DetailField label="Currency">{details.currency || "—"}</DetailField>
                <DetailField label="Paid at">{formatDate(details.paidAt, true)}</DetailField>
                <DetailField label="Record created">
                  {formatDate(details.createdAt, true)}
                </DetailField>
                <DetailField label="Stripe PaymentIntent ID" wide>
                  <code>{details.stripePaymentIntentId || "Not recorded"}</code>
                </DetailField>
                <DetailField label="Stripe Checkout Session ID" wide>
                  <code>{details.stripeSessionId || "Not recorded"}</code>
                </DetailField>
              </dl>
            </section>

            <section className="admin-payment-detail-section">
              <h3>Customer and vehicle</h3>
              <dl className="admin-payment-detail-grid">
                <DetailField label="Customer">
                  {details.customer?.name || "Customer unavailable"}
                </DetailField>
                <DetailField label="Customer email">
                  {details.customer?.email || "—"}
                </DetailField>
                <DetailField label="Customer ID">
                  <code>{details.customerId || "—"}</code>
                </DetailField>
                <DetailField label="Vehicle">
                  {details.vehicle
                    ? `${details.vehicle.brand} ${details.vehicle.model}`.trim()
                    : "Vehicle unavailable"}
                </DetailField>
                <DetailField label="Vehicle type">
                  {details.vehicle?.vehicleType || "—"}
                </DetailField>
                <DetailField label="Vehicle ID">
                  <code>{details.vehicleId || "—"}</code>
                </DetailField>
                <DetailField label="Rental dates" wide>
                  {details.startDate || "—"} to {details.endDate || "—"}
                </DetailField>
              </dl>
            </section>

            {details.refund && (
              <section className="admin-payment-detail-section">
                <h3>Refund</h3>
                <dl className="admin-payment-detail-grid">
                  <DetailField label="Refund status">
                    {statusLabel(details.refund.status)}
                  </DetailField>
                  <DetailField label="Refund amount">
                    {formatCurrency(
                      details.refund.amount,
                      details.refund.currency || details.currency,
                    )}
                  </DetailField>
                  <DetailField label="Refund ID">
                    <code>{details.refund.stripeRefundId || "Not recorded"}</code>
                  </DetailField>
                  <DetailField label="Reason">
                    {details.refund.reason || "—"}
                  </DetailField>
                  <DetailField label="Requested at">
                    {formatDate(details.refund.requestedAt, true)}
                  </DetailField>
                  <DetailField label="Completed at">
                    {formatDate(details.refund.completedAt, true)}
                  </DetailField>
                  {details.refund.failureReason && (
                    <DetailField label="Failure reason" wide>
                      {details.refund.failureReason}
                    </DetailField>
                  )}
                </dl>
              </section>
            )}
          </>
        ) : null}
      </section>
    </div>
  );
}

export default function AdminPayments() {
  const [filters, setFilters] = useState(emptyFilters);
  const [filterDraft, setFilterDraft] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState(null);
  const [detailsRetry, setDetailsRetry] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error: tokenError } = await authClient.token();
      if (tokenError || !data?.token) {
        const requestError = new Error(
          "Please sign in again to view payment transactions.",
        );
        requestError.status = 401;
        throw requestError;
      }
      const response = await getAdminPayments(
        { ...filters, page, limit: 20 },
        data.token,
      );
      if (
        !response?.success ||
        !response?.data?.summary ||
        !Array.isArray(response.data.transactions) ||
        !response?.data?.pagination
      ) {
        throw new Error(response?.message || "Payment data was incomplete.");
      }
      if (active) setResult(response.data);
    })()
      .catch((requestError) => {
        if (!active) return;
        setResult(null);
        setError({
          message:
            requestError.message || "Payment transactions could not be loaded.",
          status: requestError.status,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, page, retry]);

  useEffect(() => {
    if (!selectedId) return undefined;
    let active = true;
    (async () => {
      const { data, error: tokenError } = await authClient.token();
      if (tokenError || !data?.token) {
        const requestError = new Error(
          "Your session expired. Sign in again to view this transaction.",
        );
        requestError.status = 401;
        throw requestError;
      }
      const response = await getAdminPaymentDetails(selectedId, data.token);
      if (!response?.success || !response?.data) {
        throw new Error(response?.message || "Transaction details were unavailable.");
      }
      if (active) setDetails(response.data);
    })()
      .catch((requestError) => {
        if (active) {
          setDetailsError(
            requestError.message || "Transaction details could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, detailsRetry]);

  const closeDetails = useCallback(() => {
    setSelectedId(null);
    setDetails(null);
    setDetailsError(null);
  }, []);

  const updateDraft = (event) => {
    const { name, value } = event.target;
    setFilterDraft((current) => ({ ...current, [name]: value }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setFilters({ ...filterDraft, search: filterDraft.search.trim() });
    setPage(1);
  };

  const clearFilters = () => {
    setLoading(true);
    setError(null);
    setFilterDraft(emptyFilters);
    setFilters(emptyFilters);
    setPage(1);
  };

  const changePage = (nextPage) => {
    setLoading(true);
    setError(null);
    setPage(nextPage);
  };

  const retryDetails = () => {
    setDetailsLoading(true);
    setDetailsError(null);
    setDetailsRetry((value) => value + 1);
  };

  const summary = result?.summary;
  const pagination = result?.pagination;
  const hasFilters = Object.values(filters).some(Boolean);
  const otherCurrencies = (summary?.revenueByCurrency || []).filter(
    (item) => item.currency !== "BDT" && Number(item.amount) > 0,
  );
  const revenueDetail = [
    "Net after successful refunds · BDT",
    ...(otherCurrencies.length
      ? [
          `Other currencies: ${otherCurrencies
            .map((item) => formatCurrency(item.amount, item.currency))
            .join(" · ")}`,
        ]
      : []),
  ].join(" · ");

  return (
    <DashboardLayout
      role="admin"
      title="Payments"
      subtitle="Read-only marketplace transactions"
      navItems={navItems}
    >
      {error && (
        <div className="owner-dashboard-error" role="alert">
          <div>
            <strong>Payment transactions couldn’t be loaded</strong>
            <p>{error.message}</p>
            {error.status === 401 && (
              <Link href="/sign-in?next=%2Fdashboard%2Fadmin%2Fpayments">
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

      <div
        className="metrics-grid"
        aria-label={loading ? "Loading payment summary" : "Payment summary"}
        aria-busy={loading}
      >
        {loading ? (
          Array.from({ length: 4 }, (_, index) => <MetricSkeleton key={index} />)
        ) : summary ? (
          <>
            <MetricCard
              icon={CreditCard}
              label="Total Transactions"
              value={countFormatter.format(summary.totalTransactions || 0)}
            />
            <MetricCard
              icon={CircleDollarSign}
              label="Successful Payments"
              value={countFormatter.format(summary.successfulPayments || 0)}
              tone="green"
            />
            <MetricCard
              icon={CalendarDays}
              label="Pending Payments"
              value={countFormatter.format(summary.pendingPayments || 0)}
              detail="Unpaid bookings"
              tone="amber"
            />
            <MetricCard
              icon={CircleDollarSign}
              label="Total Collected Revenue"
              value={formatCurrency(summary.totalCollectedRevenue || 0, "BDT")}
              detail={revenueDetail}
              tone="blue"
            />
          </>
        ) : null}
      </div>

      <Section
        title="Transactions"
        description="Payment attempts and verified payment outcomes stored with bookings."
      >
        <form className="admin-payment-filters" onSubmit={applyFilters}>
          <label className="admin-payment-search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Search transaction identifiers</span>
            <input
              name="search"
              value={filterDraft.search}
              onChange={updateDraft}
              placeholder="Booking ID, PaymentIntent, or Session ID"
              maxLength={160}
            />
          </label>
          <label className="admin-payment-filter">
            <span>Payment status</span>
            <select
              name="paymentStatus"
              value={filterDraft.paymentStatus}
              onChange={updateDraft}
            >
              {paymentStatuses.map(([value, label]) => (
                <option key={value || "all"} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="admin-payment-filter">
            <span>Booking status</span>
            <select
              name="bookingStatus"
              value={filterDraft.bookingStatus}
              onChange={updateDraft}
            >
              {bookingStatuses.map(([value, label]) => (
                <option key={value || "all"} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="admin-payment-filter">
            <span>Currency</span>
            <select
              name="currency"
              value={filterDraft.currency}
              onChange={updateDraft}
            >
              <option value="">All currencies</option>
              {(summary?.availableCurrencies || []).map((currency) => (
                <option key={currency} value={currency}>{currency}</option>
              ))}
            </select>
          </label>
          <label className="admin-payment-filter">
            <span>Paid from</span>
            <input
              type="date"
              name="fromDate"
              value={filterDraft.fromDate}
              onChange={updateDraft}
            />
          </label>
          <label className="admin-payment-filter">
            <span>Paid to</span>
            <input
              type="date"
              name="toDate"
              value={filterDraft.toDate}
              onChange={updateDraft}
            />
          </label>
          <div className="admin-payment-filter-actions">
            <button type="submit" className="admin-payment-apply">
              Apply filters
            </button>
            {hasFilters && (
              <button
                type="button"
                className="admin-payment-clear"
                onClick={clearFilters}
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {loading ? (
          <div className="admin-payment-loading" role="status">
            <span className="dashboard-spinner" />
            Loading transactions...
          </div>
        ) : error ? null : result?.transactions?.length ? (
          <>
            <div className="admin-payment-table-wrap">
              <table className="admin-payment-table">
                <thead>
                  <tr>
                    <th scope="col">Booking / Customer</th>
                    <th scope="col">Vehicle</th>
                    <th scope="col">Payment</th>
                    <th scope="col">Booking</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Payment date / activity</th>
                    <th scope="col"><span className="sr-only">Details</span></th>
                  </tr>
                </thead>
                <tbody>
                  {result.transactions.map((transaction) => {
                    const bookingId = String(transaction._id || "");
                    const vehicleName = [
                      transaction.vehicle?.brand,
                      transaction.vehicle?.model,
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <tr key={bookingId}>
                        <td>
                          <div className="admin-payment-identity">
                            <strong title={bookingId}>{bookingId || "Unknown booking"}</strong>
                            <small>
                              {transaction.customer?.name || "Customer unavailable"}
                            </small>
                            <small className="admin-payment-email">
                              {transaction.customer?.email || "—"}
                            </small>
                          </div>
                        </td>
                        <td>
                          <div className="admin-payment-vehicle">
                            <CarFront size={16} aria-hidden="true" />
                            <span>
                              <strong>{vehicleName || "Vehicle unavailable"}</strong>
                              <small>{transaction.vehicle?.vehicleType || "—"}</small>
                            </span>
                          </div>
                        </td>
                        <td><PaymentStatus status={transaction.paymentStatus} /></td>
                        <td>
                          <span className="admin-booking-status">
                            {statusLabel(transaction.status)}
                          </span>
                        </td>
                        <td className="admin-payment-amount">
                          {formatCurrency(transaction.totalAmount, transaction.currency)}
                          {transaction.paymentStatus === "partially_refunded" && (
                            <small>
                              Refund {formatCurrency(
                                transaction.refund?.amount,
                                transaction.refund?.currency || transaction.currency,
                              )}
                            </small>
                          )}
                        </td>
                        <td>
                          {formatDate(
                            transaction.paidAt ||
                              transaction.updatedAt ||
                              transaction.createdAt,
                            true,
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="admin-payment-view"
                            onClick={() => {
                              setDetailsRetry(0);
                              setDetails(null);
                              setDetailsLoading(true);
                              setDetailsError(null);
                              setSelectedId(bookingId);
                            }}
                            aria-label={`View transaction ${bookingId}`}
                          >
                            <Eye size={16} aria-hidden="true" />
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="admin-payment-pagination">
              <p>
                Showing{" "}
                {countFormatter.format((page - 1) * (pagination?.limit || 20) + 1)}
                {"–"}
                {countFormatter.format(
                  Math.min(page * (pagination?.limit || 20), pagination?.total || 0),
                )}
                {" of "}
                {countFormatter.format(pagination?.total || 0)} transactions
              </p>
              <div>
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => changePage(Math.max(1, page - 1))}
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>
                <span>
                  Page {page} of {Math.max(1, pagination?.totalPages || 1)}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= (pagination?.totalPages || 1)}
                  onClick={() =>
                    changePage(Math.min(pagination?.totalPages || 1, page + 1))
                  }
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            title={hasFilters ? "No matching transactions" : "No payment records yet"}
            description={
              hasFilters
                ? "No payment records match these filters. Try changing or clearing the filters."
                : "Payment attempts and completed payments will appear here when they are recorded with a booking."
            }
          />
        )}
      </Section>

      <TransactionDetails
        bookingId={selectedId}
        details={details}
        loading={detailsLoading}
        error={detailsError}
        onClose={closeDetails}
        onRetry={retryDetails}
      />
    </DashboardLayout>
  );
}

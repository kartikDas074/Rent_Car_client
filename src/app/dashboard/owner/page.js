"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  Car,
  CircleDollarSign,
  Clock3,
} from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, MetricCard, Section } from "@/Component/DashboardParts";
import { authClient } from "@/lib/auth-client";
import { getOwnerDashboard } from "@/lib/vehicle";

const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  { label: "Add Vehicle", href: "/dashboard/owner/add-vehicle", icon: "PlusCircle" },
  { label: "Bookings", href: "/dashboard/owner/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];

const countFormatter = new Intl.NumberFormat("en-BD");
const currencyFormatter = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
});

function formatCurrency(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "৳0";
  return `৳${currencyFormatter.format(amount)}`;
}

function MetricSkeleton() {
  return (
    <article className="metric-card owner-metric-skeleton" aria-hidden="true">
      <span className="owner-skeleton-icon" />
      <span className="owner-skeleton-copy">
        <i />
        <i />
      </span>
    </article>
  );
}

function MonthlyPerformanceChart({ data }) {
  const chartData = [...data].sort((a, b) => a.key.localeCompare(b.key));
  const width = 760;
  const height = 300;
  const left = 64;
  const right = 686;
  const top = 30;
  const bottom = 232;
  const plotHeight = bottom - top;
  const plotWidth = right - left;
  const maxBookings = Math.max(1, ...chartData.map((item) => Number(item.bookings) || 0));
  const maxEarnings = Math.max(1, ...chartData.map((item) => Number(item.earnings) || 0));
  const bookingTicks = [...new Set([0, Math.ceil(maxBookings / 2), maxBookings])];
  const pointX = (index) =>
    left + ((index + 0.5) * plotWidth) / Math.max(chartData.length, 1);
  const bookingY = (value) =>
    bottom - ((Number(value) || 0) / maxBookings) * plotHeight;
  const earningsY = (value) =>
    bottom - ((Number(value) || 0) / maxEarnings) * plotHeight;
  const earningsPath = chartData
    .map(
      (item, index) =>
        `${index === 0 ? "M" : "L"} ${pointX(index)} ${earningsY(item.earnings)}`,
    )
    .join(" ");

  return (
    <div className="owner-performance-chart">
      <div className="owner-chart-legend" aria-hidden="true">
        <span><i className="owner-legend-bookings" /> Bookings</span>
        <span><i className="owner-legend-earnings" /> Net earnings</span>
      </div>
      <div className="owner-chart-scroll">
        <svg
          className="owner-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby="owner-chart-title owner-chart-description"
        >
          <title id="owner-chart-title">Monthly bookings and net earnings</title>
          <desc id="owner-chart-description">
            A six-month chart. Bars show booking counts and the line shows net
            earnings in Bangladeshi Taka.
          </desc>

          {bookingTicks.map((tick) => {
            const y = bottom - (tick / maxBookings) * plotHeight;
            const earningsTick = (tick / maxBookings) * maxEarnings;
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={right}
                  y1={y}
                  y2={y}
                  className="owner-chart-gridline"
                />
                <text x={left - 12} y={y + 4} textAnchor="end" className="owner-chart-axis-label">
                  {countFormatter.format(tick)}
                </text>
                <text x={right + 12} y={y + 4} textAnchor="start" className="owner-chart-axis-label">
                  {formatCurrency(earningsTick)}
                </text>
              </g>
            );
          })}

          {chartData.map((item, index) => {
            const bookings = Number(item.bookings) || 0;
            const earnings = Number(item.earnings) || 0;
            const barWidth = Math.min(34, plotWidth / chartData.length / 2);
            const barY = bookingY(bookings);
            return (
              <g key={item.key}>
                <rect
                  x={pointX(index) - barWidth / 2}
                  y={barY}
                  width={barWidth}
                  height={Math.max(1, bottom - barY)}
                  rx="5"
                  className="owner-chart-bar"
                >
                  <title>{`${item.month}: ${countFormatter.format(bookings)} booking${bookings === 1 ? "" : "s"}`}</title>
                </rect>
                <text
                  x={pointX(index)}
                  y={bottom + 24}
                  textAnchor="middle"
                  className="owner-chart-month"
                >
                  {item.month}
                </text>
                <circle
                  cx={pointX(index)}
                  cy={earningsY(earnings)}
                  r="5"
                  className="owner-chart-point"
                >
                  <title>{`${item.month}: ${formatCurrency(earnings)} net earnings`}</title>
                </circle>
              </g>
            );
          })}
          <path d={earningsPath} className="owner-chart-earnings-line" />
        </svg>
      </div>
      <p className="owner-chart-axis-caption">
        Booking counts · Net earnings after successful refunds (BDT)
      </p>
    </div>
  );
}

export default function OwnerDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  const fetchDashboard = useCallback(async () => {
    const { data, error: tokenError } = await authClient.token();
    if (tokenError || !data?.token) {
      const requestError = new Error("Please sign in again to load your dashboard.");
      requestError.status = 401;
      throw requestError;
    }
    return getOwnerDashboard(data.token);
  }, []);

  useEffect(() => {
    let active = true;
    fetchDashboard()
      .then((result) => {
        if (!active) return;
        if (!result?.success || !result?.data?.metrics) {
          throw new Error(result?.message || "Dashboard data was incomplete.");
        }
        setDashboard(result.data);
      })
      .catch((requestError) => {
        if (!active) return;
        setDashboard(null);
        setError({
          message: requestError.message || "Dashboard data could not be loaded.",
          status: requestError.status,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchDashboard, retry]);

  const metrics = dashboard?.metrics;
  const performance = Array.isArray(dashboard?.monthlyPerformance)
    ? dashboard.monthlyPerformance
    : [];
  const hasVehicles = Number(metrics?.totalVehicles) > 0;
  const hasBookings = Number(metrics?.totalBookings) > 0;
  const hasRecentPerformance = performance.some(
    (month) => Number(month.bookings) > 0 || Number(month.earnings) > 0,
  );

  return (
    <DashboardLayout
      role="owner"
      title="Owner Overview"
      subtitle="Vehicle and booking performance"
      navItems={navItems}
    >
      {error && (
        <div className="owner-dashboard-error" role="alert">
          <div>
            <strong>Dashboard data couldn’t be loaded</strong>
            <p>{error.message}</p>
            {error.status === 401 && (
              <Link href="/sign-in?next=%2Fdashboard%2Fowner">Sign in again</Link>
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
        <>
          <div className="metrics-grid" aria-label="Loading dashboard metrics" aria-busy="true">
            {Array.from({ length: 4 }, (_, index) => (
              <MetricSkeleton key={index} />
            ))}
          </div>
          <Section
            title="Monthly Performance"
            description="Your booking and earnings performance over the last 6 months."
          >
            <div className="owner-chart-skeleton" role="status">
              <span className="dashboard-spinner" />
              Loading monthly performance...
            </div>
          </Section>
        </>
      ) : dashboard ? (
        <>
          <div className="metrics-grid">
            <MetricCard
              icon={Car}
              label="Total Vehicles"
              value={countFormatter.format(metrics.totalVehicles)}
            />
            <MetricCard
              icon={CalendarCheck}
              label="Total Bookings"
              value={countFormatter.format(metrics.totalBookings)}
              tone="blue"
            />
            <MetricCard
              icon={Clock3}
              label="Pending Bookings"
              value={countFormatter.format(metrics.pendingBookings)}
              tone="amber"
            />
            <MetricCard
              icon={CircleDollarSign}
              label="Total Earnings"
              value={formatCurrency(metrics.totalEarnings)}
              detail={`Gross paid: ${formatCurrency(metrics.grossEarnings)}`}
              tone="green"
            />
          </div>
          <Section
            title="Monthly Performance"
            description="Your booking and earnings performance over the last 6 months."
          >
            {performance.length > 0 ? (
              <MonthlyPerformanceChart data={performance} />
            ) : (
              <EmptyState
                title="No monthly performance data"
                description="Monthly bookings and verified payment earnings will appear here."
              />
            )}
            {!hasVehicles ? (
              <div className="owner-dashboard-empty-note">
                <p>You haven’t listed a vehicle yet.</p>
                <Link href="/dashboard/owner/add-vehicle">Add your first vehicle</Link>
              </div>
            ) : !hasBookings || !hasRecentPerformance ? (
              <p className="owner-dashboard-empty-note">
                {hasBookings
                  ? "There are no bookings or verified earnings in the last six months."
                  : "No bookings yet. Your monthly results will appear here when renters book your vehicles."}
              </p>
            ) : null}
          </Section>
        </>
      ) : null}
    </DashboardLayout>
  );
}

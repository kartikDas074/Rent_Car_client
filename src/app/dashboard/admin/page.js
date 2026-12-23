"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  Car,
  CircleDollarSign,
  Users,
} from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, MetricCard, Section } from "@/Component/DashboardParts";
import { authClient } from "@/lib/auth-client";
import { getAdminDashboard } from "@/lib/vehicle";

const navItems = [
  { label: "Overview", href: "/dashboard/admin", icon: "LayoutDashboard" },
  { label: "Manage Users", href: "/dashboard/admin/users", icon: "Users" },
  { label: "Payments", href: "/dashboard/admin/payments", icon: "CreditCard" },
];

const countFormatter = new Intl.NumberFormat("en-BD");
const moneyFormatter = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
});

function formatMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `৳${moneyFormatter.format(amount)}` : "৳0";
}

function MetricSkeleton() {
  return (
    <article className="metric-card owner-metric-skeleton" aria-hidden="true">
      <span className="owner-skeleton-icon" />
      <span className="owner-skeleton-copy"><i /><i /></span>
    </article>
  );
}

function MarketplaceChart({ data }) {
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
  const maxRevenue = Math.max(1, ...chartData.map((item) => Number(item.revenue) || 0));
  const ticks = [...new Set([0, Math.ceil(maxBookings / 2), maxBookings])];
  const pointX = (index) =>
    left + ((index + 0.5) * plotWidth) / Math.max(chartData.length, 1);
  const bookingY = (value) =>
    bottom - ((Number(value) || 0) / maxBookings) * plotHeight;
  const revenueY = (value) =>
    bottom - ((Number(value) || 0) / maxRevenue) * plotHeight;
  const revenuePath = chartData
    .map(
      (item, index) =>
        `${index === 0 ? "M" : "L"} ${pointX(index)} ${revenueY(item.revenue)}`,
    )
    .join(" ");

  return (
    <div className="admin-performance-chart">
      <div className="admin-chart-legend" aria-hidden="true">
        <span><i className="admin-legend-bookings" /> Bookings</span>
        <span><i className="admin-legend-revenue" /> Collected revenue</span>
      </div>
      <div className="admin-chart-scroll">
        <svg
          className="admin-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby="admin-chart-title admin-chart-description"
        >
          <title id="admin-chart-title">Marketplace bookings and collected revenue</title>
          <desc id="admin-chart-description">
            A six-month chart. Bars show booking counts and the line shows
            collected rental revenue in Bangladeshi Taka after successful refunds.
          </desc>
          {ticks.map((tick) => {
            const y = bottom - (tick / maxBookings) * plotHeight;
            const revenueTick = (tick / maxBookings) * maxRevenue;
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={right}
                  y1={y}
                  y2={y}
                  className="admin-chart-gridline"
                />
                <text x={left - 12} y={y + 4} textAnchor="end" className="admin-chart-axis-label">
                  {countFormatter.format(tick)}
                </text>
                <text x={right + 12} y={y + 4} textAnchor="start" className="admin-chart-axis-label">
                  {formatMoney(revenueTick)}
                </text>
              </g>
            );
          })}
          {chartData.map((item, index) => {
            const bookings = Number(item.bookings) || 0;
            const revenue = Number(item.revenue) || 0;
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
                  className="admin-chart-bar"
                >
                  <title>{`${item.month}: ${countFormatter.format(bookings)} booking${bookings === 1 ? "" : "s"}`}</title>
                </rect>
                <text
                  x={pointX(index)}
                  y={bottom + 24}
                  textAnchor="middle"
                  className="admin-chart-month"
                >
                  {item.month}
                </text>
                <circle
                  cx={pointX(index)}
                  cy={revenueY(revenue)}
                  r="5"
                  className="admin-chart-point"
                >
                  <title>{`${item.month}: ${formatMoney(revenue)} collected revenue`}</title>
                </circle>
              </g>
            );
          })}
          <path d={revenuePath} className="admin-chart-revenue-line" />
        </svg>
      </div>
      <p className="admin-chart-axis-caption">
        Booking counts · Collected rental revenue after successful refunds (BDT)
      </p>
    </div>
  );
}

function OverviewGroup({ title, items }) {
  return (
    <section className="admin-overview-group">
      <h3>{title}</h3>
      <dl>
        {items.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{countFormatter.format(Number(value) || 0)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  const fetchDashboard = useCallback(async () => {
    const { data, error: tokenError } = await authClient.token();
    if (tokenError || !data?.token) {
      const requestError = new Error("Please sign in again to load the admin dashboard.");
      requestError.status = 401;
      throw requestError;
    }
    return getAdminDashboard(data.token);
  }, []);

  useEffect(() => {
    let active = true;
    fetchDashboard()
      .then((result) => {
        if (!active) return;
        if (
          !result?.success ||
          !result?.data?.metrics ||
          !result?.data?.breakdown
        ) {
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
  const breakdown = dashboard?.breakdown;
  const monthlyPerformance = Array.isArray(dashboard?.monthlyPerformance)
    ? dashboard.monthlyPerformance
    : [];
  const hasMarketplaceData =
    Number(metrics?.totalVehicles) > 0 ||
    Number(metrics?.totalBookings) > 0;
  const hasMonthlyActivity = monthlyPerformance.some(
    (month) => Number(month.bookings) > 0 || Number(month.revenue) > 0,
  );

  return (
    <DashboardLayout
      role="admin"
      title="Admin Overview"
      subtitle="Marketplace summary"
      navItems={navItems}
    >
      {error && (
        <div className="owner-dashboard-error" role="alert">
          <div>
            <strong>Dashboard data couldn’t be loaded</strong>
            <p>{error.message}</p>
            {error.status === 401 && (
              <Link href="/sign-in?next=%2Fdashboard%2Fadmin">Sign in again</Link>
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
            {Array.from({ length: 4 }, (_, index) => <MetricSkeleton key={index} />)}
          </div>
          <Section
            title="Marketplace Performance"
            description="Monthly booking and revenue performance over the last 6 months."
          >
            <div className="owner-chart-skeleton" role="status">
              <span className="dashboard-spinner" />
              Loading marketplace performance...
            </div>
          </Section>
        </>
      ) : dashboard ? (
        <>
          <div className="metrics-grid">
            <MetricCard
              icon={Users}
              label="Total Users"
              value={countFormatter.format(metrics.totalUsers)}
            />
            <MetricCard
              icon={Car}
              label="Total Vehicles"
              value={countFormatter.format(metrics.totalVehicles)}
              tone="blue"
            />
            <MetricCard
              icon={CalendarCheck}
              label="Total Bookings"
              value={countFormatter.format(metrics.totalBookings)}
              tone="amber"
            />
            <MetricCard
              icon={CircleDollarSign}
              label="Total Revenue"
              value={formatMoney(metrics.totalRevenue)}
              detail="Collected rental revenue after successful refunds"
              tone="green"
            />
          </div>

          <Section
            title="Marketplace Performance"
            description="Monthly booking and revenue performance over the last 6 months."
          >
            {monthlyPerformance.length ? (
              <MarketplaceChart data={monthlyPerformance} />
            ) : (
              <EmptyState
                title="No monthly performance data"
                description="Monthly bookings and verified payment revenue will appear here."
              />
            )}
            {!hasMonthlyActivity && (
              <p className="admin-marketplace-empty">
                {hasMarketplaceData
                  ? "There are no bookings or collected revenues in the last six months."
                  : "Marketplace activity will appear here as users list vehicles and make bookings."}
              </p>
            )}
          </Section>

          <Section
            title="Marketplace Overview"
            description="Current user, vehicle, booking, and payment counts."
          >
            <div className="admin-overview-grid">
              <OverviewGroup
                title="User distribution"
                items={[
                  ["Customers", breakdown.customers],
                  ["Owners", breakdown.owners],
                  ["Admins", breakdown.admins],
                ]}
              />
              <OverviewGroup
                title="Vehicle distribution"
                items={[
                  ["Cars", breakdown.cars],
                  ["Bikes", breakdown.bikes],
                  ["Approved", breakdown.approvedVehicles],
                  ["Pending approval", breakdown.pendingVehicles],
                  ["Rejected", breakdown.rejectedVehicles],
                ]}
              />
              <OverviewGroup
                title="Booking overview"
                items={[
                  ["Awaiting payment", breakdown.pendingPaymentBookings],
                  ["Awaiting owner approval", breakdown.pendingBookings],
                  ["Confirmed", breakdown.confirmedBookings],
                  ["Completed", breakdown.completedBookings],
                  ["Rejected", breakdown.rejectedBookings],
                  ["Expired", breakdown.expiredBookings],
                ]}
              />
              <OverviewGroup
                title="Payments"
                items={[
                  ["Successful payments", breakdown.successfulPayments],
                ]}
              />
            </div>
          </Section>
        </>
      ) : null}
    </DashboardLayout>
  );
}

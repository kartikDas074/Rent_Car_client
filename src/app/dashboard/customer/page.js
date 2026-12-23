"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  CalendarClock,
  CalendarX2,
} from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, MetricCard, Section } from "@/Component/DashboardParts";
import { authClient } from "@/lib/auth-client";
import { getCustomerDashboard } from "@/lib/vehicle";

const navItems = [
  { label: "Overview", href: "/dashboard/customer", icon: "LayoutDashboard" },
  { label: "My Bookings", href: "/dashboard/customer/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/customer/profile", icon: "UserRound" },
];

const countFormatter = new Intl.NumberFormat("en-BD");
const moneyFormatter = new Intl.NumberFormat("en-BD", {
  maximumFractionDigits: 2,
});

function formatMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `৳${moneyFormatter.format(amount)}` : "৳0";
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
  const maxSpending = Math.max(1, ...chartData.map((item) => Number(item.spending) || 0));
  const ticks = [...new Set([0, Math.ceil(maxBookings / 2), maxBookings])];
  const pointX = (index) =>
    left + ((index + 0.5) * plotWidth) / Math.max(chartData.length, 1);
  const bookingY = (value) =>
    bottom - ((Number(value) || 0) / maxBookings) * plotHeight;
  const spendingY = (value) =>
    bottom - ((Number(value) || 0) / maxSpending) * plotHeight;
  const spendingPath = chartData
    .map(
      (item, index) =>
        `${index === 0 ? "M" : "L"} ${pointX(index)} ${spendingY(item.spending)}`,
    )
    .join(" ");

  return (
    <div className="customer-performance-chart">
      <div className="customer-chart-legend" aria-hidden="true">
        <span><i className="customer-legend-bookings" /> Bookings</span>
        <span><i className="customer-legend-spending" /> Net spending</span>
      </div>
      <div className="customer-chart-scroll">
        <svg
          className="customer-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-labelledby="customer-chart-title customer-chart-description"
        >
          <title id="customer-chart-title">Monthly bookings and rental spending</title>
          <desc id="customer-chart-description">
            A six-month chart. Bars show booking counts and the line shows net
            spending in Bangladeshi Taka after successful refunds.
          </desc>
          {ticks.map((tick) => {
            const y = bottom - (tick / maxBookings) * plotHeight;
            const spendingTick = (tick / maxBookings) * maxSpending;
            return (
              <g key={tick}>
                <line
                  x1={left}
                  x2={right}
                  y1={y}
                  y2={y}
                  className="customer-chart-gridline"
                />
                <text x={left - 12} y={y + 4} textAnchor="end" className="customer-chart-axis-label">
                  {countFormatter.format(tick)}
                </text>
                <text x={right + 12} y={y + 4} textAnchor="start" className="customer-chart-axis-label">
                  {formatMoney(spendingTick)}
                </text>
              </g>
            );
          })}
          {chartData.map((item, index) => {
            const bookings = Number(item.bookings) || 0;
            const spending = Number(item.spending) || 0;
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
                  className="customer-chart-bar"
                >
                  <title>{`${item.month}: ${countFormatter.format(bookings)} booking${bookings === 1 ? "" : "s"}`}</title>
                </rect>
                <text
                  x={pointX(index)}
                  y={bottom + 24}
                  textAnchor="middle"
                  className="customer-chart-month"
                >
                  {item.month}
                </text>
                <circle
                  cx={pointX(index)}
                  cy={spendingY(spending)}
                  r="5"
                  className="customer-chart-point"
                >
                  <title>{`${item.month}: ${formatMoney(spending)} net spending`}</title>
                </circle>
              </g>
            );
          })}
          <path d={spendingPath} className="customer-chart-spending-line" />
        </svg>
      </div>
      <p className="customer-chart-axis-caption">
        Booking counts · Net rental spending after successful refunds (BDT)
      </p>
    </div>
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

export default function CustomerDashboard() {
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
    return getCustomerDashboard(data.token);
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
  const monthlyPerformance = Array.isArray(dashboard?.monthlyPerformance)
    ? dashboard.monthlyPerformance
    : [];
  const hasBookings = Number(metrics?.totalBookings) > 0;
  const hasMonthlyActivity = monthlyPerformance.some(
    (month) => Number(month.bookings) > 0 || Number(month.spending) > 0,
  );

  return (
    <DashboardLayout
      role="customer"
      title="Customer Overview"
      subtitle="Your rental activity"
      navItems={navItems}
    >
      {error && (
        <div className="owner-dashboard-error" role="alert">
          <div>
            <strong>Dashboard data couldn’t be loaded</strong>
            <p>{error.message}</p>
            {error.status === 401 && (
              <Link href="/sign-in?next=%2Fdashboard%2Fcustomer">Sign in again</Link>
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
            {Array.from({ length: 3 }, (_, index) => <MetricSkeleton key={index} />)}
          </div>
          <Section
            title="Monthly Performance"
            description="Your booking and rental spending over the last 6 months."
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
              icon={CalendarCheck}
              label="Total Bookings"
              value={countFormatter.format(metrics.totalBookings)}
            />
            <MetricCard
              icon={CalendarClock}
              label="Active Bookings"
              value={countFormatter.format(metrics.activeBookings)}
              tone="blue"
            />
            <MetricCard
              icon={CalendarX2}
              label="Completed Bookings"
              value={countFormatter.format(metrics.completedBookings)}
              tone="green"
            />
          </div>
          <Section
            title="Monthly Performance"
            description="Your booking and rental spending over the last 6 months."
          >
            {monthlyPerformance.length ? (
              <MonthlyPerformanceChart data={monthlyPerformance} />
            ) : (
              <EmptyState
                title="No monthly performance data"
                description="Monthly bookings and verified payment spending will appear here."
              />
            )}
            {!hasBookings || !hasMonthlyActivity ? (
              <div className="owner-dashboard-empty-note">
                <p>
                  {hasBookings
                    ? "You have no bookings or successful rental spending in the last six months."
                    : "You haven’t made a booking yet. Find a vehicle to get started."}
                </p>
                {!hasBookings && <Link href="/explore">Explore vehicles</Link>}
              </div>
            ) : null}
          </Section>
        </>
      ) : null}
    </DashboardLayout>
  );
}

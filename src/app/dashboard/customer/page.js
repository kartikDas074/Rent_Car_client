"use client";

import { CalendarCheck, CalendarClock, CalendarX2 } from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, MetricCard, Section } from "@/Component/DashboardParts";

const navItems = [
  { label: "Overview", href: "/dashboard/customer", icon: "LayoutDashboard" },
  { label: "My Bookings", href: "/dashboard/customer/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/customer/profile", icon: "UserRound" },
];

export default function CustomerDashboard() {
  return (
    <DashboardLayout role="customer" title="Customer Overview" subtitle="Your rental activity" navItems={navItems}>
      <div className="metrics-grid">
        <MetricCard icon={CalendarCheck} label="Total Bookings" value="--" />
        <MetricCard icon={CalendarClock} label="Active Bookings" value="--" tone="blue" />
        <MetricCard icon={CalendarX2} label="Completed Bookings" value="--" tone="green" />
      </div>
      <Section title="Recent bookings" description="Your latest rental activity">
        <EmptyState
          title="No bookings to show"
          description="You have no booking data connected yet. Your recent trips and payment status will appear here."
          actionHref="/explore"
        />
      </Section>
    </DashboardLayout>
  );
}

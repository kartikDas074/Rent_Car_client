"use client";

import { CalendarCheck, CircleDollarSign, Clock3, Car } from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, MetricCard, Section } from "@/Component/DashboardParts";

const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  { label: "Add Vehicle", href: "/dashboard/owner/add-vehicle", icon: "PlusCircle" },
  { label: "Bookings", href: "/dashboard/owner/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];

export default function OwnerDashboard() {
  return (
    <DashboardLayout role="owner" title="Owner Overview" subtitle="Vehicle and booking performance" navItems={navItems}>
      <div className="metrics-grid">
        <MetricCard icon={Car} label="Total Vehicles" value="--" />
        <MetricCard icon={CalendarCheck} label="Total Bookings" value="--" tone="blue" />
        <MetricCard icon={Clock3} label="Pending Bookings" value="--" tone="amber" />
        <MetricCard icon={CircleDollarSign} label="Total Earnings" value="--" tone="green" />
      </div>
      <Section title="Recent activity" description="Latest bookings for your vehicles">
        <EmptyState
          title="No owner data available"
          description="Vehicle and booking endpoints are not available in the current frontend. Listing and earnings data will remain empty until a data source is connected."
          actionHref="/dashboard/owner/add-vehicle"
          actionLabel="Add vehicle"
        />
      </Section>
    </DashboardLayout>
  );
}

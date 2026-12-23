"use client";

import { CalendarCheck, Car, CircleDollarSign, Users } from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState, MetricCard, Section } from "@/Component/DashboardParts";

const navItems = [
  { label: "Overview", href: "/dashboard/admin", icon: "LayoutDashboard" },
  { label: "Manage Users", href: "/dashboard/admin/users", icon: "Users" },
  { label: "Manage Vehicles", href: "/dashboard/admin/vehicles", icon: "Car" },
  { label: "Manage Bookings", href: "/dashboard/admin/bookings", icon: "CalendarDays" },
  { label: "Payments", href: "/dashboard/admin/payments", icon: "CreditCard" },
];

export default function AdminDashboard() {
  return (
    <DashboardLayout role="admin" title="Admin Overview" subtitle="Marketplace summary" navItems={navItems}>
      <div className="metrics-grid">
        <MetricCard icon={Users} label="Total Users" value="--" />
        <MetricCard icon={Car} label="Total Vehicles" value="--" tone="blue" />
        <MetricCard icon={CalendarCheck} label="Total Bookings" value="--" tone="amber" />
        <MetricCard icon={CircleDollarSign} label="Total Revenue" value="--" tone="green" />
      </div>
      <Section title="Administration" description="Marketplace management areas">
        <EmptyState
          title="No admin data sources connected"
          description="User, vehicle, booking and payment endpoints are not available in the current frontend."
          actionHref="/dashboard/admin/users"
          actionLabel="Manage users"
        />
      </Section>
    </DashboardLayout>
  );
}

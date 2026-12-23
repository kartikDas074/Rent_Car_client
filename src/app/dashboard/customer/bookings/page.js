"use client";

import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState } from "@/Component/DashboardParts";

const navItems = [
  { label: "Overview", href: "/dashboard/customer", icon: "LayoutDashboard" },
  { label: "My Bookings", href: "/dashboard/customer/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/customer/profile", icon: "UserRound" },
];

export default function CustomerBookings() {
  return (
    <DashboardLayout role="customer" title="My Bookings" subtitle="Booking history" navItems={navItems}>
      <EmptyState
        title="No booking history available"
        description="No customer booking endpoint is available. Booking status and payment status cannot be displayed without existing API data."
        actionHref="/explore"
      />
    </DashboardLayout>
  );
}

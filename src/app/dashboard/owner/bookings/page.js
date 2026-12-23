"use client";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState } from "@/Component/DashboardParts";
const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  { label: "Add Vehicle", href: "/dashboard/owner/add-vehicle", icon: "PlusCircle" },
  { label: "Bookings", href: "/dashboard/owner/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];
export default function OwnerBookings() {
  return <DashboardLayout role="owner" title="Bookings" subtitle="Requests for your vehicles" navItems={navItems}><EmptyState title="No booking records" description="No owner booking endpoint is available. Booking statuses and earnings cannot be shown without existing API data." /></DashboardLayout>;
}

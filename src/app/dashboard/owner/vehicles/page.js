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
export default function OwnerVehicles() {
  return <DashboardLayout role="owner" title="My Vehicles" subtitle="Fleet management" navItems={navItems}><EmptyState title="No vehicle listings" description="There is no existing vehicle API to retrieve or manage your listings." actionHref="/dashboard/owner/add-vehicle" actionLabel="Add vehicle" /></DashboardLayout>;
}

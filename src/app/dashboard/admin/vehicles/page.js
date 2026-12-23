"use client";
import DashboardLayout from "@/Component/DashboardLayout";
import { EmptyState } from "@/Component/DashboardParts";
const navItems = [
  { label: "Overview", href: "/dashboard/admin", icon: "LayoutDashboard" },
  { label: "Manage Users", href: "/dashboard/admin/users", icon: "Users" },
  { label: "Manage Vehicles", href: "/dashboard/admin/vehicles", icon: "Car" },
  { label: "Manage Bookings", href: "/dashboard/admin/bookings", icon: "CalendarDays" },
  { label: "Payments", href: "/dashboard/admin/payments", icon: "CreditCard" },
];
export default function AdminVehicles() {
  return <DashboardLayout role="admin" title="Manage Vehicles" subtitle="All marketplace listings" navItems={navItems}><EmptyState title="No vehicle directory available" description="No existing vehicle listing or management API is available." /></DashboardLayout>;
}

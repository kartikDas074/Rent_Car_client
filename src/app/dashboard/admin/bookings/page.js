"use client";

import DashboardLayout from "@/Component/DashboardLayout";
import BookingManagement from "@/Component/BookingManagement";

const navItems = [
  { label: "Overview", href: "/dashboard/admin", icon: "LayoutDashboard" },
  { label: "Manage Users", href: "/dashboard/admin/users", icon: "Users" },
  { label: "Manage Vehicles", href: "/dashboard/admin/vehicles", icon: "Car" },
  {
    label: "Manage Bookings",
    href: "/dashboard/admin/bookings",
    icon: "CalendarDays",
  },
  { label: "Payments", href: "/dashboard/admin/payments", icon: "CreditCard" },
];

export default function AdminBookings() {
  return (
    <DashboardLayout
      role="admin"
      title="Manage Bookings"
      subtitle="All rental activity"
      navItems={navItems}
    >
      <BookingManagement role="admin" />
    </DashboardLayout>
  );
}

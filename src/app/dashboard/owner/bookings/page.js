"use client";

import DashboardLayout from "@/Component/DashboardLayout";
import BookingManagement from "@/Component/BookingManagement";

const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  {
    label: "Add Vehicle",
    href: "/dashboard/owner/add-vehicle",
    icon: "PlusCircle",
  },
  {
    label: "Bookings",
    href: "/dashboard/owner/bookings",
    icon: "CalendarDays",
  },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];

export default function OwnerBookings() {
  return (
    <DashboardLayout
      role="owner"
      title="Bookings"
      subtitle="Requests for your vehicles"
      navItems={navItems}
    >
      <BookingManagement role="owner" />
    </DashboardLayout>
  );
}

"use client";
import { useSession } from "@/lib/auth-client";
import DashboardLayout from "@/Component/DashboardLayout";
const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  { label: "Add Vehicle", href: "/dashboard/owner/add-vehicle", icon: "PlusCircle" },
  { label: "Bookings", href: "/dashboard/owner/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];
export default function OwnerProfile() {
  const { data } = useSession();
  const user = data?.user || data?.session?.user;
  return <DashboardLayout role="owner" title="Profile" subtitle="Owner account" navItems={navItems}><section className="profile-card"><h2>Personal information</h2><dl><div><dt>Name</dt><dd>{user?.name || "Not provided"}</dd></div><div><dt>Email</dt><dd>{user?.email || "Not provided"}</dd></div><div><dt>Role</dt><dd>{user?.role || "owner"}</dd></div></dl></section></DashboardLayout>;
}

"use client";

import { useSession } from "@/lib/auth-client";
import DashboardLayout from "@/Component/DashboardLayout";

const navItems = [
  { label: "Overview", href: "/dashboard/customer", icon: "LayoutDashboard" },
  { label: "My Bookings", href: "/dashboard/customer/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/customer/profile", icon: "UserRound" },
];

export default function CustomerProfile() {
  const { data } = useSession();
  const user = data?.user || data?.session?.user;
  return (
    <DashboardLayout role="customer" title="Profile" subtitle="Account details" navItems={navItems}>
      <section className="profile-card">
        <h2>Personal information</h2>
        <dl>
          <div><dt>Name</dt><dd>{user?.name || "Not provided"}</dd></div>
          <div><dt>Email</dt><dd>{user?.email || "Not provided"}</dd></div>
          <div><dt>Role</dt><dd>{user?.role || "customer"}</dd></div>
        </dl>
      </section>
    </DashboardLayout>
  );
}

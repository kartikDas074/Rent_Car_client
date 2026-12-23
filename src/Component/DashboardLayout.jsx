"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Car,
  CarFront,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  UserRound,
  Users,
  X,
  WalletCards,
  CreditCard,
} from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";

const icons = {
  LayoutDashboard,
  CalendarDays,
  UserRound,
  Car,
  PlusCircle,
  CircleDollarSign,
  Users,
  WalletCards,
  CreditCard,
};

export default function DashboardLayout({ role, title, subtitle, navItems, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isPending, error } = useSession();
  const user = data?.user || data?.session?.user;
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const actualRole = ["customer", "owner", "admin", "blocked"].includes(user?.role)
    ? user.role
    : "customer";
  const expectedRole = role === "admin" ? "admin" : role === "owner" ? "owner" : "customer";

  useEffect(() => {
    if (isPending) return;
    if (!user) {
      const next = encodeURIComponent(pathname || `/dashboard/${expectedRole}`);
      router.replace(`/login?next=${next}`);
      return;
    }
    if (actualRole === "blocked") return;
    if (actualRole !== expectedRole) {
      router.replace(`/dashboard/${actualRole}`);
    }
  }, [actualRole, expectedRole, isPending, pathname, router, user]);

  const logout = async () => {
    await authClient.signOut();
    router.replace("/");
    router.refresh();
  };

  if (isPending) {
    return (
      <main className="dashboard-loading" role="status" aria-live="polite">
        <span className="dashboard-spinner" />
        Loading dashboard...
      </main>
    );
  }

  if (error) {
    return (
      <main className="dashboard-state">
        <h1>Unable to load your session</h1>
        <p>Please refresh the page or sign in again.</p>
        <Link className="primary-link" href="/login">Go to login</Link>
      </main>
    );
  }

  if (user && actualRole === "blocked") {
    return (
      <main className="dashboard-state">
        <h1>Account blocked</h1>
        <p>Your RideNest account is blocked. Contact support if you believe this is a mistake.</p>
        <button type="button" className="dashboard-blocked-signout" onClick={logout}>
          Sign out
        </button>
      </main>
    );
  }

  if (!user || actualRole !== expectedRole) {
    return <main className="dashboard-loading">Redirecting...</main>;
  }

  const name = user.name?.trim() || user.email || "RideNest user";
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="dashboard-shell">
      <aside className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand-row">
          <Link className="sidebar-brand" href="/" aria-label="RideNest home">
            <span className="navbar-logo"><CarFront size={20} /></span>
            <span>RideNest</span>
          </Link>
          <button className="sidebar-close" type="button" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label={`${title} navigation`}>
          {navItems.map((item) => {
            const Icon = icons[item.icon];
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={active ? "active" : ""}
                onClick={() => setSidebarOpen(false)}
              >
                {Icon && <Icon size={18} />}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <button type="button" className="sidebar-logout" onClick={logout}>
          <LogOut size={18} /> Logout
        </button>
      </aside>

      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="dashboard-main">
        <header className="dashboard-header">
          <button
            className="sidebar-toggle"
            type="button"
            aria-label="Open sidebar"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="dashboard-heading">
            <p>{subtitle}</p>
            <h1>{title}</h1>
          </div>
          <div className="dashboard-user">
            {user.image ? (
              <Image src={user.image} alt="" width={38} height={38} unoptimized />
            ) : (
              <span>{initial}</span>
            )}
            <div>
              <strong>{name}</strong>
              <small>{expectedRole}</small>
            </div>
          </div>
        </header>
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  );
}

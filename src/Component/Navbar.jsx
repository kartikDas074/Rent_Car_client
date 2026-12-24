"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CarFront, ChevronDown, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore Vehicles" },
];

export function NavbarFallback() {
  return (
    <header className="site-navbar">
      <div className="navbar-inner">
        <Link className="navbar-brand" href="/" aria-label="RideNest home">
          <span className="navbar-logo"><CarFront size={22} strokeWidth={2.2} /></span>
          <span>RideNest</span>
        </Link>
        <nav className="navbar-links" aria-label="Primary navigation">
          {publicLinks.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
        <div className="navbar-actions">
          <Link className="navbar-login" href="/sign-in">Sign In</Link>
          <Link className="navbar-signup" href="/sign-up">Get Started</Link>
        </div>
      </div>
    </header>
  );
}

function getRole(user) {
  return ["customer", "owner", "admin"].includes(user?.role) ? user.role : "customer";
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isPending } = useSession();
  const user = data?.user || data?.session?.user;
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const closeProfileMenu = (event) => {
      if (!menuRef.current?.contains(event.target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", closeProfileMenu);
    return () => document.removeEventListener("mousedown", closeProfileMenu);
  }, []);

  const dashboardHref = `/dashboard/${getRole(user)}`;
  const name = user?.name?.trim() || user?.email || "RideNest user";
  const initial = name.charAt(0).toUpperCase();
  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname === href || pathname?.startsWith(`${href}/`);

  const logout = async () => {
    await authClient.signOut();
    setProfileOpen(false);
    setMobileOpen(false);
    router.replace("/");
    router.refresh();
  };

  return (
    <header className="site-navbar">
      <div className="navbar-inner">
        <Link className="navbar-brand" href="/" aria-label="RideNest home" onClick={() => setMobileOpen(false)}>
          <span className="navbar-logo"><CarFront size={22} strokeWidth={2.2} /></span>
          <span>RideNest</span>
        </Link>

        <nav className="navbar-links" aria-label="Primary navigation">
          {publicLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={isActive(href) ? "active" : ""}
              aria-current={isActive(href) ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="navbar-actions">
          {isPending ? (
            <span className="navbar-loading" aria-label="Loading session" />
          ) : user ? (
            <div className="profile-menu" ref={menuRef}>
              <button
                type="button"
                className="profile-trigger"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((value) => !value)}
              >
                {user.image ? (
                  <Image className="profile-avatar" src={user.image} alt="" width={36} height={36} unoptimized />
                ) : (
                  <span className="profile-avatar profile-initial">{initial}</span>
                )}
                <span className="profile-name">{name}</span>
                <ChevronDown size={15} />
              </button>
              {profileOpen && (
                <div className="profile-dropdown" role="menu">
                  <Link href={dashboardHref} role="menuitem" onClick={() => setProfileOpen(false)}>
                    <LayoutDashboard size={17} /> My Dashboard
                  </Link>
                  <button type="button" role="menuitem" onClick={logout}>
                    <LogOut size={17} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link className="navbar-login" href="/sign-in">Sign In</Link>
              <Link className="navbar-signup" href="/sign-up">Get Started</Link>
            </>
          )}
          <button
            type="button"
            className="navbar-menu-toggle"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav id="mobile-navigation" className="navbar-mobile-panel" aria-label="Mobile navigation">
          {publicLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={isActive(href) ? "active" : ""}
              aria-current={isActive(href) ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
            >
              {label}
            </Link>
          ))}
          {user ? (
            <>
              <Link href={dashboardHref} onClick={() => setMobileOpen(false)}>My Dashboard</Link>
              <button type="button" onClick={logout}>Sign Out</button>
            </>
          ) : !isPending ? (
            <div className="navbar-mobile-actions">
              <Link className="navbar-login" href="/sign-in" onClick={() => setMobileOpen(false)}>Sign In</Link>
              <Link className="navbar-signup" href="/sign-up" onClick={() => setMobileOpen(false)}>Get Started</Link>
            </div>
          ) : null}
        </nav>
      )}
    </header>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CarFront, ChevronDown, LogOut, LayoutDashboard } from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";

function getRole(user) {
  return ["customer", "owner", "admin"].includes(user?.role) ? user.role : "customer";
}

export default function Navbar() {
  const router = useRouter();
  const { data, isPending } = useSession();
  const user = data?.user || data?.session?.user;
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const closeMenu = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, []);

  const dashboardHref = `/dashboard/${getRole(user)}`;
  const name = user?.name?.trim() || user?.email || "RideNest user";
  const initial = name.charAt(0).toUpperCase();

  const logout = async () => {
    await authClient.signOut();
    router.replace("/");
    router.refresh();
  };

  return (
    <header className="site-navbar">
      <div className="navbar-inner">
        <Link className="navbar-brand" href="/" aria-label="RideNest home">
          <span className="navbar-logo"><CarFront size={22} strokeWidth={2.2} /></span>
          <span>RideNest</span>
        </Link>

        <nav className="navbar-links" aria-label="Primary navigation">
          <Link href="/">Home</Link>
          <Link href="/explore">Explore</Link>
        </nav>

        <div className="navbar-actions">
          {isPending ? (
            <span className="navbar-loading" aria-label="Loading session" />
          ) : user ? (
            <div className="profile-menu" ref={menuRef}>
              <button
                type="button"
                className="profile-trigger"
                aria-expanded={open}
                aria-haspopup="menu"
                onClick={() => setOpen((value) => !value)}
              >
                {user.image ? (
                  <Image className="profile-avatar" src={user.image} alt="" width={36} height={36} unoptimized />
                ) : (
                  <span className="profile-avatar profile-initial">{initial}</span>
                )}
                <span className="profile-name">{name}</span>
                <ChevronDown size={15} />
              </button>
              {open && (
                <div className="profile-dropdown" role="menu">
                  <Link href={dashboardHref} role="menuitem" onClick={() => setOpen(false)}>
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
              <Link className="navbar-login" href="/login">Login</Link>
              <Link className="navbar-signup" href="/signup">Create Account</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

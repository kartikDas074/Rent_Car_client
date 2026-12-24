"use client";

import Link from "next/link";
import { CarFront } from "lucide-react";
import { useSession } from "@/lib/auth-client";

const quickLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore Vehicles" },
];

export default function Footer({ year }) {
  const { data } = useSession();
  const user = data?.user || data?.session?.user;
  const role = ["customer", "owner", "admin"].includes(user?.role) ? user.role : "customer";

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link className="navbar-brand" href="/" aria-label="RideNest home">
            <span className="navbar-logo"><CarFront size={21} strokeWidth={2.2} /></span>
            <span>RideNest</span>
          </Link>
          <p>Making vehicle rentals simple, reliable, and accessible.</p>
        </div>
        <nav className="footer-column" aria-label="Quick links">
          <h2>Quick Links</h2>
          {quickLinks.map(({ href, label }) => (
            <Link key={href} href={href}>{label}</Link>
          ))}
        </nav>
        <nav className="footer-column" aria-label="Account">
          <h2>Account</h2>
          {user ? (
            <Link href={`/dashboard/${role}`}>Dashboard</Link>
          ) : (
            <>
              <Link href="/sign-in">Sign In</Link>
              <Link href="/sign-up">Sign Up</Link>
            </>
          )}
        </nav>
      </div>
      <div className="footer-bottom">
        <p>© {year} RideNest. All rights reserved.</p>
      </div>
    </footer>
  );
}

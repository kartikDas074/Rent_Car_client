import Navbar from "@/Component/Navbar";
import Link from "next/link";
import { Compass, ShieldCheck, WalletCards } from "lucide-react";

export default function Home() {
  return (
    <main>
      <Navbar />
      <section className="home-hero">
        <div>
          <p className="home-eyebrow">CAR & BIKE RENTALS</p>
          <h1>Find the right ride for every journey.</h1>
          <p>Browse available vehicles, compare options and manage your rentals from one simple place.</p>
          <Link className="primary-link" href="/explore">Explore vehicles</Link>
        </div>
      </section>
      <section className="home-features">
        <article><Compass size={22} /><h2>Discover nearby</h2><p>Find vehicles that fit your plans.</p></article>
        <article><ShieldCheck size={22} /><h2>Rental confidence</h2><p>Manage bookings clearly and securely.</p></article>
        <article><WalletCards size={22} /><h2>Simple payments</h2><p>Keep trip and payment details organized.</p></article>
      </section>
    </main>
  );
}
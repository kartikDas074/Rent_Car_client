import Image from "next/image";
import { CarFront } from "lucide-react";

export default function AuthLayout({ children, eyebrow, title, subtitle }) {
  return (
    <main className="auth-shell">
      <section className="auth-visual" aria-label="RideNest">
        <div className="auth-brand">
          <span className="auth-brand-mark"><CarFront size={22} /></span>
          <span>RideNest</span>
        </div>
        <div className="auth-visual-copy">
          <p className="auth-eyebrow">CAR & BIKE RENTALS</p>
          <h1>Move freely.<br />Go anywhere.</h1>
          <p>Discover vehicles near you or turn your idle ride into an opportunity.</p>
        </div>
        <div className="auth-image-wrap">
          <Image src="/Assets/NavCar.png" alt="Premium rental vehicle" fill priority sizes="(max-width: 900px) 100vw, 50vw" />
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          {eyebrow && <p className="auth-kicker">{eyebrow}</p>}
          {title && <h2>{title}</h2>}
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
        </div>
      </section>
    </main>
  );
}

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Bike,
  CalendarCheck2,
  CarFront,
  CreditCard,
  ReceiptText,
} from "lucide-react";
import HomeAvailableVehicles from "@/Component/HomeAvailableVehicles";

export const metadata = {
  title: "Car & Bike Rentals",
  description: "Discover reliable cars and bikes, book with confidence, and make every journey yours with RideNest.",
};

const features = [
  {
    title: "Easy Booking",
    description: "Find your preferred vehicle, choose your dates, and book in just a few simple steps.",
    icon: CalendarCheck2,
  },
  {
    title: "Cars & Bikes",
    description: "From everyday commutes to weekend adventures, choose a vehicle that fits your journey.",
    icon: CarFront,
  },
  {
    title: "Secure Payments",
    description: "Pay confidently with our secure and reliable online payment system.",
    icon: CreditCard,
  },
  {
    title: "Transparent Pricing",
    description: "Know exactly what you're paying for with clear daily rates and no unnecessary surprises.",
    icon: ReceiptText,
  },
];

const faqs = [
  {
    question: "What kinds of vehicles can I rent?",
    answer: "RideNest listings include both cars and bikes. Browse the available vehicles to find one that suits your trip.",
  },
  {
    question: "How do I check whether a vehicle is available for my dates?",
    answer: "Open a vehicle’s details, choose your pickup and return dates, and RideNest will check availability for that date range.",
  },
  {
    question: "How is the rental price shown?",
    answer: "Vehicle listings show a daily rate. On the vehicle details page, choose your dates to see the rental duration and estimated total before continuing.",
  },
  {
    question: "Do I need an account to book a vehicle?",
    answer: "Yes. Sign in to your RideNest account to continue with a booking.",
  },
  {
    question: "How can I list my car or bike?",
    answer: "Create an account as an owner, then use the owner dashboard to add your vehicle listing.",
  },
];

export default function Home() {
  return (
    <main className="landing-page">
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="home-hero-inner">
          <div className="home-hero-copy">
            <p className="home-eyebrow"><span /> THE SMARTER WAY TO RENT</p>
            <h1 id="hero-title">Your Next Ride Is Just a <span>Click Away.</span></h1>
            <p className="home-hero-description">
              Discover reliable cars and bikes, book with confidence, and make every journey yours.
              RideNest makes vehicle rentals simple, flexible, and hassle-free.
            </p>
            <div className="home-hero-actions">
              <Link className="home-primary-button" href="/explore">
                Explore Vehicles <ArrowRight size={18} />
              </Link>
              <Link className="home-secondary-button" href="/dashboard/owner/add-vehicle">
                List Your Vehicle
              </Link>
            </div>
            <div className="home-hero-note">
              <span className="home-hero-note-icon"><Bike size={17} /></span>
              <span>Cars and bikes for wherever the road takes you.</span>
            </div>
          </div>
          <div className="home-hero-visual">
            <div className="home-hero-image-wrap">
              <Image
                src="/Assets/NavCar.png"
                alt="Modern dark gray sedan available for your next journey"
                fill
                priority
                sizes="(max-width: 760px) 100vw, 55vw"
                className="home-hero-image"
              />
            </div>
            <div className="home-image-caption">
              <span className="home-image-caption-icon"><CarFront size={19} /></span>
              <span><strong>Find your kind of drive</strong><small>Explore cars & bikes</small></span>
              <ArrowRight size={17} aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      <HomeAvailableVehicles />

      <section className="home-features-section" aria-labelledby="features-title">
        <div className="home-features-inner">
          <div className="home-section-heading">
            <p className="home-section-kicker">A BETTER WAY TO GET THERE</p>
            <h2 id="features-title">Why Choose RideNest?</h2>
            <p>Everything you need for a better rental experience, all in one place.</p>
          </div>
          <div className="home-features">
            {features.map(({ title, description, icon: Icon }, index) => (
              <article className="home-feature" key={title}>
                <span className="home-feature-icon"><Icon size={22} strokeWidth={1.8} /></span>
                <span className="home-feature-index">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-faq-section" aria-labelledby="faq-title">
        <div className="home-faq-inner">
          <div className="home-faq-heading">
            <p className="home-section-kicker">GOOD TO KNOW</p>
            <h2 id="faq-title">Frequently Asked Questions</h2>
            <p>Quick answers to help you get started with RideNest.</p>
          </div>
          <div className="home-faq-list">
            {faqs.map(({ question, answer }) => (
              <details className="home-faq-item" key={question}>
                <summary>{question}<span aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="home-cta-section" aria-labelledby="cta-title">
        <div className="home-cta-inner">
          <div>
            <p className="home-section-kicker">YOUR JOURNEY STARTS HERE</p>
            <h2 id="cta-title">Ready for your next journey?</h2>
            <p>Explore available cars and bikes, or share your vehicle with the RideNest community.</p>
          </div>
          <div className="home-cta-actions">
            <Link className="home-primary-button" href="/explore">
              Browse Vehicles <ArrowRight size={18} />
            </Link>
            <Link className="home-secondary-button" href="/dashboard/owner/add-vehicle">
              List Your Vehicle
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
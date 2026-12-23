"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/Component/Navbar";
import { authClient, useSession } from "@/lib/auth-client";
import { reconcileBookingPayment } from "@/lib/vehicle";
import { AlertCircle, CheckCircle2, Clock3, RotateCcw } from "lucide-react";

function getOutcome(data) {
  if (data?.paymentStatus === "paid") {
    if (data.status === "pending_owner_approval") return "approval";
    if (data.status === "confirmed") return "confirmed";
    if (data.status === "rejected") return "review";
  }
  if (data?.paymentStatus === "partially_refunded") return "review";
  if (data?.paymentStatus === "refunded") return "refunded";
  return "pending";
}

function BookingSuccessContent() {
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId") || "";
  const { data: sessionData, isPending: sessionPending } = useSession();
  const user = sessionData?.user || sessionData?.session?.user;
  const [booking, setBooking] = useState(null);
  const [checking, setChecking] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const fetchPayment = useCallback(async () => {
    if (!bookingId || !user) return null;
    const { data, error: tokenError } = await authClient.token();
    if (tokenError || !data?.token) {
      const requestError = new Error(
        "Please sign in again to verify this booking.",
      );
      requestError.status = 401;
      throw requestError;
    }
    return reconcileBookingPayment(bookingId, data.token);
  }, [bookingId, user]);

  useEffect(() => {
    if (!bookingId || sessionPending || !user) return;
    let active = true;
    fetchPayment()
      .then((result) => {
        if (active) setBooking(result?.data || null);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError.status === 401) {
          setAuthRequired(true);
        } else if (requestError.data) {
          setBooking(requestError.data);
          setError(requestError.message || "Payment needs additional review.");
        } else {
          setError(requestError.message || "Payment status could not be checked.");
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [attempt, bookingId, fetchPayment, sessionPending, user]);

  const outcome = getOutcome(booking);
  const loginRequired =
    authRequired || (!sessionPending && !user && Boolean(bookingId));
  const returnPath = bookingId
    ? `/booking/success?bookingId=${encodeURIComponent(bookingId)}`
    : "/booking/success";
  const loginHref = `/sign-in?next=${encodeURIComponent(returnPath)}`;

  let title = "Verifying your payment";
  let description = "RideNest is checking the Checkout Session directly with Stripe.";
  let Icon = Clock3;
  if (loginRequired) {
    title = "Sign in to verify your payment";
    description = "Your booking is only visible after you sign in to the account that created it.";
    Icon = AlertCircle;
  } else if (outcome === "confirmed") {
    title = "Payment confirmed";
    description = "Your booking is confirmed. You can review it in your customer dashboard.";
    Icon = CheckCircle2;
  } else if (outcome === "approval") {
    title = "Payment received";
    description = "Your payment is verified. The vehicle owner still needs to approve this booking.";
    Icon = CheckCircle2;
  } else if (outcome === "review") {
    title = "Payment received — review required";
    description = "The booking could not be reserved automatically. RideNest will review the refund.";
    Icon = AlertCircle;
  } else if (outcome === "refunded") {
    title = "Payment refunded";
    description = "The verified payment has been refunded.";
    Icon = CheckCircle2;
  } else if (outcome === "pending" && booking) {
    title = "Payment is not confirmed yet";
    description = "The backend has not verified a paid Checkout Session. You can safely check again.";
    Icon = Clock3;
  }

  return (
    <>
      <Navbar />
      <main className="payment-result-page">
        <section className="payment-result-card" aria-live="polite">
          <div className={`payment-result-icon ${outcome}`}>
            <Icon size={28} aria-hidden="true" />
          </div>
          <p className="payment-result-kicker">RIDENEST PAYMENT STATUS</p>
          <h1>{title}</h1>
          <p className="payment-result-copy">{description}</p>

          {checking && bookingId && !loginRequired && (
            <p className="payment-result-loading">
              <span className="dashboard-spinner" />
              Contacting the payment service...
            </p>
          )}
          {error && <p className="payment-result-error" role="alert">{error}</p>}
          {!bookingId && (
            <p className="payment-result-error" role="alert">
              This page needs a booking ID. Open it from the checkout return link.
            </p>
          )}

          {booking && (
            <dl className="payment-result-details">
              <div><dt>Booking</dt><dd>#{String(booking._id || bookingId).slice(-8)}</dd></div>
              <div><dt>Booking status</dt><dd>{String(booking.status || "pending").replaceAll("_", " ")}</dd></div>
              <div><dt>Payment status</dt><dd>{String(booking.paymentStatus || "unpaid").replaceAll("_", " ")}</dd></div>
            </dl>
          )}

          {loginRequired ? (
            <Link className="payment-result-primary" href={loginHref}>
              Sign in to verify
            </Link>
          ) : outcome === "pending" ? (
            <button
              type="button"
              className="payment-result-primary"
              onClick={() => {
                setChecking(true);
                setError("");
                setAuthRequired(false);
                setAttempt((value) => value + 1);
              }}
              disabled={checking || !bookingId || !user}
            >
              <RotateCcw size={16} /> Check payment again
            </button>
          ) : null}
          <Link className="payment-result-secondary" href="/dashboard/customer">
            View my bookings
          </Link>
          <Link className="payment-result-secondary" href="/explore">
            Return to Explore
          </Link>
        </section>
      </main>
    </>
  );
}

export default function BookingSuccessPage() {
  return (
    <Suspense
      fallback={
        <>
          <Navbar />
          <main className="payment-result-page">
            <section className="payment-result-card" role="status">
              <span className="dashboard-spinner" />
              Loading payment status...
            </section>
          </main>
        </>
      }
    >
      <BookingSuccessContent />
    </Suspense>
  );
}

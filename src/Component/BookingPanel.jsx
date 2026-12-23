"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  checkVehicleAvailability,
  createBooking,
  createCheckoutSession,
} from "@/lib/vehicle";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  X,
} from "lucide-react";

const DAY_MS = 24 * 60 * 60 * 1000;

function localDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateOrdinal(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return null;
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return Math.floor(date.getTime() / DAY_MS);
}

function nextDate(value) {
  const ordinal = dateOrdinal(value);
  if (ordinal === null) return "";
  const date = new Date((ordinal + 1) * DAY_MS);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getRentalDays(startDate, endDate) {
  const start = dateOrdinal(startDate);
  const end = dateOrdinal(endDate);
  return start !== null && end !== null && end > start ? end - start : null;
}

function isValidDateRange(startDate, endDate, today) {
  if (!today || !startDate || !endDate || dateOrdinal(startDate) === null || dateOrdinal(endDate) === null) {
    return false;
  }
  return (!today || startDate >= today) && endDate > startDate;
}

function formatCurrency(value, currency = "BDT") {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) {
    return "";
  }
  const amount = Number(value).toLocaleString("en-BD");
  return currency === "BDT" ? `৳${amount}` : `${currency} ${amount}`;
}

function errorForBooking(error) {
  if (error.status === 401) {
    return { status: 401, message: "Please sign in to continue with your booking." };
  }
  if (error.status === 403) {
    return {
      status: 403,
      message: error.message || "You do not have permission to book this vehicle.",
    };
  }
  if (error.status === 404) {
    return {
      status: 404,
      message: "This vehicle was not found or is no longer available.",
    };
  }
  if (error.status === 409) {
    return {
      status: 409,
      message: error.message || "Another renter booked this vehicle first. Availability is being checked again.",
    };
  }
  if (error.status >= 500) {
    return {
      status: error.status,
      message: "The booking service is temporarily unavailable. Please try again.",
    };
  }
  return {
    status: error.status || 0,
    message: error.message || "We couldn't create your booking. Please try again.",
  };
}

export default function BookingPanel({ vehicle, vehicleId, isLoggedIn }) {
  const [today, setToday] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [availability, setAvailability] = useState(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [pendingBooking, setPendingBooking] = useState(null);
  const availabilityRequestId = useRef(0);
  const bookingLock = useRef(false);

  const datesValid = isValidDateRange(startDate, endDate, today);
  const datesKey = `${startDate}|${endDate}`;
  const currentAvailability = availability?.datesKey === datesKey ? availability : null;
  const availabilityData = currentAvailability?.data;
  const rentalDays = Number.isFinite(Number(availabilityData?.rentalDays)) &&
    Number(availabilityData?.rentalDays) > 0
    ? Number(availabilityData.rentalDays)
    : getRentalDays(startDate, endDate);
  const pricePerDay = availabilityData?.pricePerDay !== null &&
    availabilityData?.pricePerDay !== undefined &&
    Number.isFinite(Number(availabilityData.pricePerDay))
    ? Number(availabilityData.pricePerDay)
    : Number(vehicle.pricePerDay);
  const estimatedTotal = availabilityData?.totalAmount !== null &&
    availabilityData?.totalAmount !== undefined &&
    Number.isFinite(Number(availabilityData.totalAmount))
    ? Number(availabilityData.totalAmount)
    : rentalDays && Number.isFinite(pricePerDay)
      ? rentalDays * pricePerDay
      : null;
  const signInHref = `/sign-in?next=${encodeURIComponent(`/vehicles/${vehicleId}`)}`;

  useEffect(() => {
    const timer = setTimeout(() => setToday(localDateInputValue()), 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!vehicleId || !isValidDateRange(startDate, endDate, today)) return undefined;

    const requestId = ++availabilityRequestId.current;
    let active = true;
    const timer = setTimeout(() => {
      if (!active || availabilityRequestId.current !== requestId) return;
      setCheckingAvailability(true);
      setAvailabilityError("");

      checkVehicleAvailability(vehicleId, startDate, endDate)
        .then((result) => {
          if (!active || availabilityRequestId.current !== requestId) return;
          if (typeof result?.data?.isAvailable !== "boolean") {
            throw new Error("The availability service returned an unexpected response.");
          }
          setAvailability({
            datesKey,
            data: result.data,
            message: result.message || "",
          });
        })
        .catch((error) => {
          if (!active || availabilityRequestId.current !== requestId) return;
          setAvailabilityError(error.message || "Availability could not be checked.");
        })
        .finally(() => {
          if (active && availabilityRequestId.current === requestId) {
            setCheckingAvailability(false);
          }
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
      if (availabilityRequestId.current === requestId) {
        availabilityRequestId.current += 1;
      }
    };
  }, [availabilityRetry, datesKey, endDate, startDate, today, vehicleId]);

  const clearBookingFeedback = () => {
    setBookingError(null);
  };

  const updateStartDate = (event) => {
    const nextStartDate = event.target.value;
    setStartDate(nextStartDate);
    if (endDate && nextStartDate && endDate <= nextStartDate) {
      setEndDate("");
    }
    setAvailability(null);
    setAvailabilityError("");
    setCheckingAvailability(false);
    clearBookingFeedback();
    setPendingBooking(null);
  };

  const updateEndDate = (event) => {
    setEndDate(event.target.value);
    setAvailability(null);
    setAvailabilityError("");
    setCheckingAvailability(false);
    clearBookingFeedback();
    setPendingBooking(null);
  };

  const retryAvailability = () => {
    setAvailability(null);
    setAvailabilityError("");
    setCheckingAvailability(false);
    setAvailabilityRetry((count) => count + 1);
  };

  const handleBooking = async () => {
    if (bookingLock.current) return;
    setBookingError(null);

    if (!isLoggedIn) {
      setBookingError({ status: 401, message: "Please sign in to book this vehicle." });
      return;
    }
    if (!datesValid) {
      setBookingError({ status: 0, message: "Choose a valid pickup and return date first." });
      return;
    }
    if (
      checkingAvailability ||
      !currentAvailability ||
      availabilityData?.isAvailable !== true
    ) {
      setBookingError({ status: 0, message: "Wait for availability to be confirmed before booking." });
      return;
    }

    bookingLock.current = true;
    setBookingLoading(true);
    try {
      const { data, error } = await authClient.token();
      if (error || !data?.token) {
        setBookingError({ status: 401, message: "Please sign in again to continue." });
        return;
      }

      let booking = pendingBooking;
      if (!booking) {
        const result = await createBooking(
          vehicleId,
          startDate,
          endDate,
          data.token,
        );
        if (!result?.data?._id) {
          throw new Error(
            result?.message || "The booking service returned an unexpected response.",
          );
        }
        booking = result.data;
        setPendingBooking(booking);
      }

      const checkout = await createCheckoutSession(booking._id, data.token);
      const checkoutUrl = checkout?.data?.url;
      if (typeof checkoutUrl !== "string") {
        throw new Error("The checkout service returned an unexpected response.");
      }

      const checkoutDestination = new URL(checkoutUrl);
      if (
        checkoutDestination.protocol !== "https:" ||
        checkoutDestination.hostname !== "checkout.stripe.com"
      ) {
        throw new Error("The checkout service returned an invalid destination.");
      }

      window.location.assign(checkoutDestination.href);
    } catch (error) {
      const nextError = errorForBooking(error);
      setBookingError(nextError);
      if (nextError.status === 401) {
        return;
      }
      if (nextError.status === 409) {
        setPendingBooking(null);
        setAvailability(null);
        setAvailabilityRetry((count) => count + 1);
      }
    } finally {
      bookingLock.current = false;
      setBookingLoading(false);
    }
  };

  const dateError = startDate && today && startDate < today
    ? "Pickup date cannot be in the past."
    : endDate && !startDate
      ? "Choose a pickup date first."
    : endDate && startDate && endDate <= startDate
      ? "Return date must be after the pickup date."
      : "";
  const canBook = datesValid &&
    !checkingAvailability &&
    !bookingLoading &&
    currentAvailability &&
    availabilityData?.isAvailable === true;
  return (
    <>
      <aside className="vehicle-booking-card">
        <p className="vehicle-booking-kicker">RENTAL PRICE</p>
        <div className="vehicle-booking-price">
          <strong>{formatCurrency(vehicle.pricePerDay) || "—"}</strong>
          <span>/ day</span>
        </div>

        <div className="vehicle-booking-dates">
          <label>
            <span>Pickup date</span>
            <span className="vehicle-booking-date-input">
              <CalendarDays size={16} aria-hidden="true" />
              <input
                type="date"
                value={startDate}
                min={today || undefined}
                onChange={updateStartDate}
                aria-label="Pickup date"
              />
            </span>
          </label>
          <label>
            <span>Return date</span>
            <span className="vehicle-booking-date-input">
              <CalendarDays size={16} aria-hidden="true" />
              <input
                type="date"
                value={endDate}
                min={startDate ? nextDate(startDate) : today || undefined}
                onChange={updateEndDate}
                aria-label="Return date"
              />
            </span>
          </label>
        </div>
        {dateError && <p className="vehicle-booking-inline-error" role="alert">{dateError}</p>}

        <div className="vehicle-booking-divider" />
        <div className="vehicle-booking-breakdown">
          <p><span>Rental duration</span><strong>{rentalDays ? `${rentalDays} ${rentalDays === 1 ? "day" : "days"}` : "—"}</strong></p>
          <p><span>Price per day</span><strong>{formatCurrency(pricePerDay) || "—"}</strong></p>
          <p className="total"><span>Estimated total</span><strong>{formatCurrency(estimatedTotal) || "—"}</strong></p>
        </div>
        <p className="vehicle-booking-estimate-note">Final amount is confirmed by the booking service.</p>

        <div className="vehicle-booking-divider" />
        <div className="vehicle-booking-availability" aria-live="polite">
          {checkingAvailability ? (
            <p className="checking"><LoaderCircle size={17} className="spin" /> Checking availability...</p>
          ) : availabilityError ? (
            <div className="availability-error">
              <p>{availabilityError}</p>
              <button type="button" onClick={retryAvailability}>Retry check</button>
            </div>
          ) : currentAvailability && availabilityData?.isAvailable === true ? (
            <div className="available">
              <p><CheckCircle2 size={17} /> Available for selected dates</p>
              {currentAvailability.message && <small>{currentAvailability.message}</small>}
            </div>
          ) : currentAvailability && availabilityData?.isAvailable === false ? (
            <div className="unavailable">
              <p><X size={17} /> This vehicle is already booked for the selected dates</p>
              {currentAvailability.message && <small>{currentAvailability.message}</small>}
            </div>
          ) : (
            <p className="availability-prompt"><Clock3 size={16} /> Select pickup and return dates to check availability.</p>
          )}
        </div>

        {bookingError && (
          <div className={`vehicle-booking-error ${bookingError.status === 409 ? "conflict" : ""}`} role="alert">
            <p>{bookingError.message}</p>
            {bookingError.status === 401 && <Link href={signInHref}>Sign in to continue</Link>}
            {bookingError.status >= 500 && (
              <button type="button" onClick={handleBooking} disabled={!canBook || bookingLoading}>
                Retry booking
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          className="vehicle-book-now"
          disabled={!canBook}
          onClick={handleBooking}
        >
          {bookingLoading && <LoaderCircle size={18} className="spin" />}
          {bookingLoading ? "Preparing Checkout..." : "Book This Vehicle"}
        </button>
        {!isLoggedIn && (
          <p className="vehicle-booking-note">
            <Link href={signInHref}>Sign in</Link> to book this vehicle.
          </p>
        )}
        <p className="vehicle-booking-note">Availability is confirmed again when you book.</p>
        <Link href="/explore" className="vehicle-back-explore"><ArrowLeft size={15} /> Back to Explore</Link>
      </aside>

    </>
  );
}

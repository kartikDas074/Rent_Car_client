"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { authClient, useSession } from "@/lib/auth-client";
import { getVehicleById } from "@/lib/vehicle";
import BookingPanel from "@/Component/BookingPanel";
import {
  Bike,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Fuel,
  Gauge,
  MapPin,
  Settings2,
  Users,
  UserRound,
} from "lucide-react";

function formattedDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-BD", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function titleCase(value) {
  if (typeof value !== "string" || !value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function Gallery({ vehicle }) {
  const images = Array.isArray(vehicle.images)
    ? vehicle.images.filter((image) => typeof image === "string" && image.trim())
    : [];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [imageLoading, setImageLoading] = useState(Boolean(images[0]));
  const [imageFailed, setImageFailed] = useState(false);
  const [failedThumbnails, setFailedThumbnails] = useState({});
  const currentImage = images[selectedIndex];
  const Icon = vehicle.vehicleType === "bike" ? Bike : CarFront;

  const selectImage = (index) => {
    setSelectedIndex(index);
    setImageLoading(true);
    setImageFailed(false);
  };

  const moveImage = (direction) => {
    if (images.length < 2) return;
    const nextIndex = (selectedIndex + direction + images.length) % images.length;
    selectImage(nextIndex);
  };

  return (
    <section className="vehicle-gallery" aria-label="Vehicle images">
      <div className="vehicle-gallery-main">
        {currentImage && !imageFailed ? (
          <>
            <Image
              key={currentImage}
              src={currentImage}
              alt={`${vehicle.brand || ""} ${vehicle.model || ""}`.trim() || "Vehicle"}
              fill
              sizes="(max-width: 760px) 100vw, (max-width: 1100px) 65vw, 760px"
              priority
              unoptimized
              onLoad={() => setImageLoading(false)}
              onError={() => {
                setImageLoading(false);
                setImageFailed(true);
              }}
            />
            {imageLoading && <div className="vehicle-gallery-loading" aria-label="Loading image" />}
          </>
        ) : (
          <div className="vehicle-gallery-fallback">
            <Icon size={64} strokeWidth={1.3} />
            <span>Image unavailable</span>
          </div>
        )}

        {images.length > 1 && (
          <>
            <button type="button" className="vehicle-gallery-arrow previous" onClick={() => moveImage(-1)} aria-label="Previous image">
              <ChevronLeft size={22} />
            </button>
            <button type="button" className="vehicle-gallery-arrow next" onClick={() => moveImage(1)} aria-label="Next image">
              <ChevronRight size={22} />
            </button>
            <span className="vehicle-gallery-count">{selectedIndex + 1} / {images.length}</span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="vehicle-gallery-thumbnails" aria-label="Choose an image">
          {images.map((image, index) => (
            <button
              type="button"
              key={`${image}-${index}`}
              className={selectedIndex === index ? "selected" : ""}
              onClick={() => selectImage(index)}
              aria-label={`Show image ${index + 1}`}
              aria-pressed={selectedIndex === index}
            >
              {failedThumbnails[index] ? (
                <Icon size={23} />
              ) : (
                <Image
                  src={image}
                  alt=""
                  width={120}
                  height={80}
                  unoptimized
                  onError={() => setFailedThumbnails((current) => ({ ...current, [index]: true }))}
                />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function VehicleSkeleton() {
  return (
    <div className="vehicle-details-skeleton" aria-label="Loading vehicle details" aria-busy="true">
      <div className="vehicle-skeleton-breadcrumb" />
      <div className="vehicle-skeleton-heading" />
      <div className="vehicle-details-skeleton-layout">
        <div className="vehicle-skeleton-main">
          <div className="vehicle-skeleton-gallery" />
          <div className="vehicle-skeleton-copy" />
          <div className="vehicle-skeleton-specs"><i /><i /><i /><i /></div>
        </div>
        <div className="vehicle-skeleton-booking" />
      </div>
    </div>
  );
}

function DetailsMessage({ title, message, children }) {
  return (
    <main className="vehicle-details-state">
      <div className="vehicle-details-state-icon"><CarFront size={27} /></div>
      <h1>{title}</h1>
      <p>{message}</p>
      <div className="vehicle-details-state-actions">{children}</div>
    </main>
  );
}

export default function VehicleDetails({ vehicleId }) {
  const { data: sessionData, isPending: sessionPending } = useSession();
  const [view, setView] = useState({ status: "loading", vehicle: null, message: "" });
  const [retryCount, setRetryCount] = useState(0);
  const requestId = useRef(0);
  const user = sessionData?.user || sessionData?.session?.user;
  const signInHref = `/sign-in?next=${encodeURIComponent(`/vehicles/${vehicleId}`)}`;

  useEffect(() => {
    if (sessionPending) return undefined;

    const id = ++requestId.current;
    let active = true;
    const startTimer = setTimeout(() => {
      if (!active || requestId.current !== id) return;
      setView({ status: "loading", vehicle: null, message: "" });

      if (!user) {
        setView({
          status: "unauthorized",
          vehicle: null,
          message: "Sign in to view this vehicle's details.",
        });
        return;
      }

      const loadVehicle = async () => {
        try {
          const { data, error } = await authClient.token();
          if (error || !data?.token) {
            setView({
              status: "unauthorized",
              vehicle: null,
              message: "Your session may have expired. Sign in again to continue.",
            });
            return;
          }

          const result = await getVehicleById(vehicleId, data.token);
          if (!active || requestId.current !== id) return;
          if (!result?.data) {
            setView({ status: "notFound", vehicle: null, message: "" });
            return;
          }
          setView({ status: "success", vehicle: result.data, message: "" });
        } catch (error) {
          if (!active || requestId.current !== id) return;
          if (error.status === 401) {
            setView({
              status: "unauthorized",
              vehicle: null,
              message: "Your session may have expired. Sign in again to continue.",
            });
          } else if (error.status === 404) {
            setView({ status: "notFound", vehicle: null, message: "" });
          } else {
            setView({
              status: "error",
              vehicle: null,
              message: error.message || "We couldn't load this vehicle. Please try again.",
            });
          }
        }
      };

      loadVehicle();
    }, 0);

    return () => {
      active = false;
      clearTimeout(startTimer);
      if (requestId.current === id) requestId.current += 1;
    };
  }, [retryCount, sessionPending, user, vehicleId]);

  if (sessionPending || view.status === "loading") {
    return <VehicleSkeleton />;
  }

  if (view.status === "unauthorized") {
    return (
      <DetailsMessage
        title="Sign in to view vehicle details"
        message={view.message}
      >
        <Link href={signInHref} className="vehicle-details-primary-link">Sign in</Link>
        <Link href="/explore" className="vehicle-details-secondary-link">Back to Explore</Link>
      </DetailsMessage>
    );
  }

  if (view.status === "notFound") {
    return (
      <DetailsMessage
        title="Vehicle not found"
        message="This vehicle may have been removed or is no longer available."
      >
        <Link href="/explore" className="vehicle-details-primary-link">Explore vehicles</Link>
      </DetailsMessage>
    );
  }

  if (view.status === "error") {
    return (
      <DetailsMessage title="Unable to load vehicle" message={view.message}>
        <button type="button" className="vehicle-details-primary-link" onClick={() => setRetryCount((count) => count + 1)}>
          Try again
        </button>
        <Link href="/explore" className="vehicle-details-secondary-link">Back to Explore</Link>
      </DetailsMessage>
    );
  }

  const vehicle = view.vehicle;
  const isCar = vehicle.vehicleType === "car";
  const typeLabel = vehicle.vehicleType === "car" ? "Car" : vehicle.vehicleType === "bike" ? "Bike" : "";
  const locationParts = [vehicle.location?.city, vehicle.location?.area].filter(
    (part) => typeof part === "string" && part.trim(),
  );
  const location = locationParts.join(", ");
  const year = vehicle.year !== null && vehicle.year !== undefined ? String(vehicle.year) : "";
  const availability = typeof vehicle.availability === "string" ? titleCase(vehicle.availability) : "";

  const specifications = [
    { label: "Brand", value: vehicle.brand, icon: CarFront },
    { label: "Model", value: vehicle.model, icon: CarFront },
    { label: "Year", value: year, icon: CalendarDays },
    { label: "Fuel type", value: titleCase(vehicle.fuelType), icon: Fuel },
    { label: "Transmission", value: titleCase(vehicle.transmission), icon: Settings2 },
    { label: "Vehicle type", value: typeLabel, icon: isCar ? CarFront : Bike },
    { label: "Location", value: location, icon: MapPin },
  ];

  if (isCar && vehicle.seatingCapacity !== null && vehicle.seatingCapacity !== undefined) {
    specifications.push({
      label: "Seating capacity",
      value: `${vehicle.seatingCapacity} ${Number(vehicle.seatingCapacity) === 1 ? "seat" : "seats"}`,
      icon: Users,
    });
  } else if (
    vehicle.vehicleType === "bike" &&
    vehicle.engineCapacity !== null &&
    vehicle.engineCapacity !== undefined
  ) {
    specifications.push({
      label: "Engine capacity",
      value: `${vehicle.engineCapacity} cc`,
      icon: Gauge,
    });
  }
  if (typeof vehicle.withDriver === "boolean") {
    specifications.push({
      label: "Driver availability",
      value: vehicle.withDriver ? "With driver" : "Without driver",
      icon: UserRound,
    });
  }

  const listedDate = formattedDate(vehicle.createdAt);
  const updatedDate = formattedDate(vehicle.updatedAt);

  return (
    <main className="vehicle-details-page">
      <div className="vehicle-details-container">
        <nav className="vehicle-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/explore">Explore</Link>
          <span>/</span>
          <span aria-current="page">Vehicle Details</span>
        </nav>

        <header className="vehicle-details-header">
          <div className="vehicle-details-title">
            <div className="vehicle-details-title-line">
              <h1>{[vehicle.brand, vehicle.model].filter(Boolean).join(" ")}</h1>
              {typeLabel && <span className="vehicle-detail-type">{typeLabel}</span>}
            </div>
            <p className="vehicle-details-subtitle">
              {[year, typeLabel, location].filter(Boolean).join(" · ")}
            </p>
          </div>
          {availability && (
            <span className={`vehicle-availability ${vehicle.availability.toLowerCase() === "available" ? "available" : ""}`}>
              {vehicle.availability.toLowerCase() === "available" && <CheckCircle2 size={15} />}
              {availability}
            </span>
          )}
        </header>

        <div className="vehicle-details-layout">
          <div className="vehicle-details-main-column">
            <Gallery key={String(vehicle._id || vehicleId)} vehicle={vehicle} />

            <section className="vehicle-details-section">
              <div className="vehicle-details-section-heading">
                <span className="vehicle-details-section-mark"><Settings2 size={18} /></span>
                <div><h2>Vehicle specifications</h2><p>Key details to help you choose your ride.</p></div>
              </div>
              <div className="vehicle-specification-grid">
                {specifications.filter((item) => item.value !== null && item.value !== undefined && item.value !== "").map(({ label, value, icon: Icon }) => (
                  <div className="vehicle-specification" key={label}>
                    <span className="vehicle-specification-icon"><Icon size={17} /></span>
                    <div><span>{label}</span><strong>{value}</strong></div>
                  </div>
                ))}
              </div>
            </section>

            {typeof vehicle.description === "string" && vehicle.description && (
              <section className="vehicle-details-section vehicle-about-section">
                <div className="vehicle-details-section-heading">
                  <span className="vehicle-details-section-mark"><CarFront size={18} /></span>
                  <div><h2>About this vehicle</h2><p>Details provided by the vehicle owner.</p></div>
                </div>
                <p className="vehicle-description">{vehicle.description}</p>
              </section>
            )}

            {(listedDate || updatedDate) && (
              <section className="vehicle-details-section vehicle-additional-section">
                <div className="vehicle-details-section-heading">
                  <span className="vehicle-details-section-mark"><Clock3 size={18} /></span>
                  <div><h2>Additional information</h2><p>Listing dates from RideNest.</p></div>
                </div>
                <div className="vehicle-date-list">
                  {listedDate && <p><span>Listed</span><strong>{listedDate}</strong></p>}
                  {updatedDate && <p><span>Last updated</span><strong>{updatedDate}</strong></p>}
                </div>
              </section>
            )}
          </div>

          <BookingPanel
            vehicle={vehicle}
            vehicleId={vehicleId}
            isLoggedIn={Boolean(user)}
          />
        </div>
      </div>
    </main>
  );
}

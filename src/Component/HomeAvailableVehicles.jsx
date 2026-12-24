"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, CarFront, MapPin } from "lucide-react";
import { getVehicles } from "@/lib/vehicle";

function getImageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const markdownUrl = value.match(/\]\((https?:\/\/[^)]+)\)/);
  return markdownUrl ? markdownUrl[1] : value.trim();
}

function getLocation(vehicle) {
  return [vehicle.location?.area, vehicle.location?.city].filter(Boolean).join(", ");
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) {
    return null;
  }
  return `৳${Number(value).toLocaleString("en-BD")} / day`;
}

export default function HomeAvailableVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    getVehicles({ page: 1, limit: 12, vehicleType: "car" })
      .then((result) => {
        if (!Array.isArray(result?.data)) {
          throw new Error("The vehicle service returned an unexpected response.");
        }

        const availableCars = result.data.filter(
          (vehicle) =>
            vehicle.vehicleType?.toLowerCase() === "car" &&
            vehicle.availability?.toLowerCase() === "available" &&
            vehicle._id,
        );
        if (active) setVehicles(availableCars.slice(0, 6));
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || "Available cars could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="home-available-section" aria-labelledby="available-cars-title">
      <div className="home-available-inner">
        <div className="home-available-heading">
          <div>
            <p className="home-section-kicker">FIND YOUR NEXT RIDE</p>
            <h2 id="available-cars-title">Available Cars</h2>
            <p>Explore cars currently listed and available to rent.</p>
          </div>
          <Link className="home-available-all" href="/explore">
            Explore all vehicles <ArrowUpRight size={17} />
          </Link>
        </div>

        {loading ? (
          <div className="home-available-state" role="status">Finding available cars...</div>
        ) : error ? (
          <div className="home-available-state home-available-error" role="alert">
            {error} <Link href="/explore">Browse all vehicles</Link>
          </div>
        ) : vehicles.length === 0 ? (
          <div className="home-available-state">
            No cars are available right now. <Link href="/explore">Explore all vehicles</Link>
          </div>
        ) : (
          <div className="home-available-grid">
            {vehicles.map((vehicle) => {
              const id = String(vehicle._id);
              const name = [vehicle.brand, vehicle.model].filter(Boolean).join(" ") || "Car";
              const imageUrl = getImageUrl(vehicle.images?.[0]);
              const location = getLocation(vehicle);
              const price = formatPrice(vehicle.pricePerDay);

              return (
                <article className="home-available-card" key={id}>
                  <Link
                    className="home-available-image"
                    href={`/vehicles/${encodeURIComponent(id)}`}
                    aria-label={`View ${name} details`}
                  >
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={`${name}${vehicle.year ? `, ${vehicle.year}` : ""}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 980px) 50vw, 33vw"
                        unoptimized
                      />
                    ) : (
                      <span className="home-available-image-fallback" aria-hidden="true">
                        <CarFront size={42} strokeWidth={1.5} />
                      </span>
                    )}
                    <span className="home-available-badge">Available</span>
                  </Link>
                  <div className="home-available-card-body">
                    <div className="home-available-title">
                      <h3>{name}</h3>
                      {vehicle.year && <span>{vehicle.year}</span>}
                    </div>
                    <p className="home-available-location">
                      <MapPin size={15} /> {location || "Location not listed"}
                    </p>
                    <div className="home-available-card-bottom">
                      <strong>{price || "Price unavailable"}</strong>
                      <Link href={`/vehicles/${encodeURIComponent(id)}`} aria-label={`Details for ${name}`}>
                        Details <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

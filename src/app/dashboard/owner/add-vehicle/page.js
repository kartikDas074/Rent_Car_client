"use client";

import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Bike, CarFront, ImagePlus, LoaderCircle, Trash2, Upload } from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { authClient } from "@/lib/auth-client";
import { addVehicle } from "@/lib/vehicle";

const currentYear = new Date().getFullYear();

const optionalNumber = (schema) =>
  z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    schema.optional(),
  );

const vehicleFormSchema = z
  .object({
    vehicleType: z.enum(["car", "bike"]),
    brand: z.string().trim().min(2, "Brand must be at least 2 characters").max(50, "Brand must be 50 characters or fewer"),
    model: z.string().trim().min(1, "Model is required").max(50, "Model must be 50 characters or fewer"),
    year: z.coerce.number().int("Enter a whole year").min(1990, "Year must be 1990 or later").max(currentYear + 1, `Year cannot be later than ${currentYear + 1}`),
    description: z.string().trim().min(20, "Description must be at least 20 characters").max(1000, "Description must be 1000 characters or fewer"),
    images: z.array(z.string().trim().url("Enter a valid image URL")).min(1, "Add at least one image URL").max(8, "You can add up to 8 images"),
    fuelType: z.enum(["petrol", "diesel", "hybrid", "electric"], { error: "Select a fuel type" }),
    transmission: z.enum(["automatic", "manual"], { error: "Select a transmission type" }),
    seatingCapacity: optionalNumber(z.coerce.number().int("Enter a whole number").min(1, "Capacity must be at least 1").max(8, "Capacity cannot exceed 8")),
    engineCapacity: optionalNumber(z.coerce.number().int("Enter a whole number").positive("Engine capacity must be greater than 0")),
    pricePerDay: z.coerce.number().positive("Price must be greater than 0").max(1000000, "Price cannot exceed BDT 1,000,000"),
    location: z.object({
      city: z.string().trim().min(2, "City must be at least 2 characters").max(50, "City must be 50 characters or fewer"),
      area: z.string().trim().min(2, "Area must be at least 2 characters").max(100, "Area must be 100 characters or fewer"),
    }),
    withDriver: z.boolean().default(false),
    registrationNumber: z.string().trim().max(30, "Registration number must be 30 characters or fewer").optional(),
  })
  .superRefine((values, context) => {
    if (values.vehicleType === "car" && values.seatingCapacity === undefined) {
      context.addIssue({
        code: "custom",
        path: ["seatingCapacity"],
        message: "Seating capacity is required for cars",
      });
    }
    if (values.vehicleType === "bike" && values.engineCapacity === undefined) {
      context.addIssue({
        code: "custom",
        path: ["engineCapacity"],
        message: "Engine capacity is required for bikes",
      });
    }
  });

const defaultValues = {
  vehicleType: "car",
  brand: "",
  model: "",
  year: "",
  description: "",
  images: [],
  fuelType: "",
  transmission: "",
  seatingCapacity: undefined,
  engineCapacity: undefined,
  pricePerDay: "",
  location: { city: "", area: "" },
  withDriver: false,
  registrationNumber: "",
};

const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  { label: "Add Vehicle", href: "/dashboard/owner/add-vehicle", icon: "PlusCircle" },
  { label: "Bookings", href: "/dashboard/owner/bookings", icon: "CalendarDays" },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];

function FieldError({ id, children }) {
  if (!children) return null;
  return <p className="vehicle-field-error" id={id} role="alert">{children}</p>;
}

function apiErrorMessage(error) {
  const details = error?.details;
  if (typeof details === "string") return details;
  if (Array.isArray(details)) {
    const messages = details
      .map((item) => (typeof item === "string" ? item : item?.message))
      .filter(Boolean);
    if (messages.length) return messages.join(" ");
  }
  if (details && typeof details === "object") {
    const messages = Object.values(details)
      .flatMap((value) => (Array.isArray(value) ? value : [value]))
      .map((item) => (typeof item === "string" ? item : item?.message))
      .filter(Boolean);
    if (messages.length) return messages.join(" ");
  }
  return error?.message || "We couldn't add your vehicle. Please try again.";
}

export default function AddVehiclePage() {
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [failedImages, setFailedImages] = useState([]);
  const imageInputRef = useRef(null);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    unregister,
    reset,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues,
    shouldUnregister: true,
  });
  const vehicleType = useWatch({ control, name: "vehicleType" });
  const description = useWatch({ control, name: "description" }) || "";
  const images = useWatch({ control, name: "images" }) || [];

  const selectVehicleType = (type) => {
    if (type !== vehicleType) {
      unregister(type === "car" ? "engineCapacity" : "seatingCapacity");
      setValue(type === "car" ? "seatingCapacity" : "engineCapacity", undefined);
      setValue("vehicleType", type, { shouldValidate: true, shouldDirty: true });
    }
    setNotice(null);
  };

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const currentImages = getValues("images") || [];
    if (currentImages.length >= 8) {
      setNotice({ type: "error", message: "You can upload up to 8 images." });
      return;
    }
    if (!file.type.startsWith("image/")) {
      setNotice({ type: "error", message: "Choose an image file to upload." });
      return;
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      setNotice({
        type: "error",
        message: "Image uploads are not configured. Set NEXT_PUBLIC_CLOUD_NAME and NEXT_PUBLIC_UPLOAD_PRESET.",
      });
      return;
    }

    setNotice(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", uploadPreset);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        { method: "POST", body: formData },
      );
      const result = await response.json();
      if (!response.ok || !result.secure_url) {
        throw new Error(result.error?.message || "Image upload failed. Please try another image.");
      }

      const latestImages = getValues("images") || [];
      if (latestImages.length >= 8) {
        setNotice({ type: "error", message: "You can upload up to 8 images." });
        return;
      }
      setValue("images", [...latestImages, result.secure_url], {
        shouldDirty: true,
        shouldValidate: true,
      });
      await trigger("images");
      setNotice({ type: "success", message: "Image uploaded successfully." });
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "There was a problem uploading the image.",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async (index) => {
    const currentImages = getValues("images") || [];
    setValue(
      "images",
      currentImages.filter((_, imageIndex) => imageIndex !== index),
      { shouldDirty: true, shouldValidate: true },
    );
    setFailedImages((failed) => failed.filter((imageIndex) => imageIndex !== index).map((imageIndex) => imageIndex > index ? imageIndex - 1 : imageIndex));
    await trigger("images");
  };

  const onSubmit = async (values) => {
    setNotice(null);
    try {
      const { data, error } = await authClient.token();
      if (error || !data?.token) {
        throw new Error("Please login first");
      }

      const vehicleData = {
        vehicleType: values.vehicleType,
        brand: values.brand.trim(),
        model: values.model.trim(),
        year: Number(values.year),
        description: values.description.trim(),
        images: values.images.map((url) => url.trim()),
        fuelType: values.fuelType,
        transmission: values.transmission,
        pricePerDay: Number(values.pricePerDay),
        location: {
          city: values.location.city.trim(),
          area: values.location.area.trim(),
        },
        withDriver: Boolean(values.withDriver),
      };

      if (values.vehicleType === "car") {
        vehicleData.seatingCapacity = Number(values.seatingCapacity);
      } else {
        vehicleData.engineCapacity = Number(values.engineCapacity);
      }
      if (values.registrationNumber?.trim()) {
        vehicleData.registrationNumber = values.registrationNumber.trim();
      }

      const result = await addVehicle(vehicleData, data.token);
      setNotice({
        type: "success",
        message: result?.message || "Vehicle added successfully.",
      });
      reset(defaultValues);
      setFailedImages([]);
    } catch (error) {
      setNotice({ type: "error", message: apiErrorMessage(error) });
    }
  };

  return (
    <DashboardLayout
      role="owner"
      title="Add a New Vehicle"
      subtitle="List your car or bike and start receiving rental bookings."
      navItems={navItems}
    >
      <div className="vehicle-form-page">
        <div className="vehicle-form-topline">
          <div>
            <h2>Vehicle details</h2>
            <p>Provide accurate information to help renters choose your vehicle.</p>
          </div>
          <Link className="vehicle-back-link" href="/dashboard/owner">Back to dashboard</Link>
        </div>

        {notice && (
          <div className={`vehicle-notice ${notice.type}`} role={notice.type === "error" ? "alert" : "status"}>
            <span>{notice.message}</span>
            {notice.type === "success" && (
              <Link href="/dashboard/owner">Go to dashboard</Link>
            )}
          </div>
        )}

        <form className="vehicle-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <section className="vehicle-form-section">
            <div className="vehicle-section-title">
              <span>01</span>
              <div><h3>Basic Information</h3><p>Tell renters what you are listing.</p></div>
            </div>

            <fieldset className="vehicle-type-field">
              <legend>Vehicle type <span>*</span></legend>
              <div className="vehicle-type-options">
                <button
                  type="button"
                  className={`vehicle-type-card ${vehicleType === "car" ? "selected" : ""}`}
                  aria-pressed={vehicleType === "car"}
                  onClick={() => selectVehicleType("car")}
                >
                  <CarFront size={22} />
                  <span><strong>Car</strong><small>Passenger vehicle</small></span>
                </button>
                <button
                  type="button"
                  className={`vehicle-type-card ${vehicleType === "bike" ? "selected" : ""}`}
                  aria-pressed={vehicleType === "bike"}
                  onClick={() => selectVehicleType("bike")}
                >
                  <Bike size={22} />
                  <span><strong>Bike</strong><small>Motorcycle</small></span>
                </button>
              </div>
              <FieldError id="vehicleType-error">{errors.vehicleType?.message}</FieldError>
            </fieldset>

            <div className="vehicle-form-grid">
              <div className="vehicle-field">
                <label htmlFor="brand">Brand <span>*</span></label>
                <input id="brand" placeholder="e.g. Toyota" maxLength={50} {...register("brand")} aria-invalid={Boolean(errors.brand)} />
                <FieldError id="brand-error">{errors.brand?.message}</FieldError>
              </div>
              <div className="vehicle-field">
                <label htmlFor="model">Model <span>*</span></label>
                <input id="model" placeholder="e.g. Axio" maxLength={50} {...register("model")} aria-invalid={Boolean(errors.model)} />
                <FieldError id="model-error">{errors.model?.message}</FieldError>
              </div>
              <div className="vehicle-field">
                <label htmlFor="year">Manufacturing year <span>*</span></label>
                <input id="year" type="number" min="1990" max={currentYear + 1} placeholder={String(currentYear)} {...register("year")} aria-invalid={Boolean(errors.year)} />
                <FieldError id="year-error">{errors.year?.message}</FieldError>
              </div>
              <div className="vehicle-field vehicle-field-wide">
                <label htmlFor="description">Description <span>*</span></label>
                <textarea
                  id="description"
                  rows={4}
                  maxLength={1000}
                  placeholder="Share details about your vehicle, condition, and what renters can expect."
                  {...register("description")}
                  aria-invalid={Boolean(errors.description)}
                />
                <div className="vehicle-input-meta">
                  <FieldError id="description-error">{errors.description?.message}</FieldError>
                  <span className={description.length > 1000 ? "over-limit" : ""}>{description.length}/1000</span>
                </div>
              </div>
            </div>
          </section>

          <section className="vehicle-form-section">
            <div className="vehicle-section-title">
              <span>02</span>
              <div><h3>Vehicle Specifications</h3><p>Help renters understand the essentials.</p></div>
            </div>
            <div className="vehicle-form-grid">
              <div className="vehicle-field">
                <label htmlFor="fuelType">Fuel type <span>*</span></label>
                <select id="fuelType" defaultValue="" {...register("fuelType")} aria-invalid={Boolean(errors.fuelType)}>
                  <option value="" disabled>Select fuel type</option>
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="electric">Electric</option>
                </select>
                <FieldError id="fuelType-error">{errors.fuelType?.message}</FieldError>
              </div>
              <div className="vehicle-field">
                <label htmlFor="transmission">Transmission <span>*</span></label>
                <select id="transmission" defaultValue="" {...register("transmission")} aria-invalid={Boolean(errors.transmission)}>
                  <option value="" disabled>Select transmission</option>
                  <option value="automatic">Automatic</option>
                  <option value="manual">Manual</option>
                </select>
                <FieldError id="transmission-error">{errors.transmission?.message}</FieldError>
              </div>
              {vehicleType === "car" ? (
                <div className="vehicle-field vehicle-conditional-field" key="seatingCapacity">
                  <label htmlFor="seatingCapacity">Seating capacity <span>*</span></label>
                  <input id="seatingCapacity" type="number" min="1" max="8" placeholder="e.g. 5" {...register("seatingCapacity")} aria-invalid={Boolean(errors.seatingCapacity)} />
                  <FieldError id="seatingCapacity-error">{errors.seatingCapacity?.message}</FieldError>
                </div>
              ) : (
                <div className="vehicle-field vehicle-conditional-field" key="engineCapacity">
                  <label htmlFor="engineCapacity">Engine capacity (CC) <span>*</span></label>
                  <input id="engineCapacity" type="number" min="1" step="1" placeholder="e.g. 150" {...register("engineCapacity")} aria-invalid={Boolean(errors.engineCapacity)} />
                  <FieldError id="engineCapacity-error">{errors.engineCapacity?.message}</FieldError>
                </div>
              )}
            </div>
          </section>

          <section className="vehicle-form-section">
            <div className="vehicle-section-title">
              <span>03</span>
              <div><h3>Vehicle Images</h3><p>Upload clear photos from your device (up to 8).</p></div>
              <span className="vehicle-image-count">{images.length}/8</span>
            </div>
            <div className="vehicle-image-upload-row">
              <input
                ref={imageInputRef}
                id="vehicleImageFile"
                className="vehicle-file-input"
                type="file"
                accept="image/*"
                onChange={uploadImage}
                disabled={images.length >= 8 || uploading || isSubmitting}
              />
              <button
                type="button"
                className="vehicle-upload-button"
                onClick={() => imageInputRef.current?.click()}
                disabled={images.length >= 8 || uploading || isSubmitting}
              >
                {uploading ? <LoaderCircle className="spin" size={17} /> : <Upload size={17} />}
                {uploading ? "Uploading image..." : "Choose image"}
              </button>
              <p>Image files only. Your photo is uploaded securely before this listing is submitted.</p>
            </div>
            {images.length === 0 ? (
              <div className="vehicle-image-empty">
                <ImagePlus size={23} />
                <strong>No images added yet</strong>
                <span>Choose an image from your device to get started. At least one photo is required.</span>
              </div>
            ) : (
              <div className="vehicle-image-grid">
                {images.map((url, index) => (
                  <article className="vehicle-image-card" key={`${url}-${index}`}>
                    {failedImages.includes(index) ? (
                      <div className="vehicle-image-preview-error">Preview unavailable</div>
                    ) : (
                      <Image
                        src={url}
                        alt={`Vehicle preview ${index + 1}`}
                        width={240}
                        height={150}
                        unoptimized
                        onError={() => setFailedImages((failed) => [...failed, index])}
                      />
                    )}
                    <div className="vehicle-image-card-footer">
                      <span>Image {index + 1}</span>
                      <button type="button" onClick={() => removeImage(index)} aria-label={`Remove image ${index + 1}`} disabled={uploading || isSubmitting}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <FieldError id="images-error">{errors.images?.message || errors.images?.root?.message}</FieldError>
          </section>

          <section className="vehicle-form-section">
            <div className="vehicle-section-title">
              <span>04</span>
              <div><h3>Rental Pricing</h3><p>Set your daily rate in Bangladeshi Taka.</p></div>
            </div>
            <div className="vehicle-field vehicle-price-field">
              <label htmlFor="pricePerDay">Price per day <span>*</span></label>
              <div className="vehicle-price-input">
                <span>BDT</span>
                <input id="pricePerDay" type="number" min="0.01" max="1000000" step="any" placeholder="e.g. 3500" {...register("pricePerDay")} aria-invalid={Boolean(errors.pricePerDay)} />
              </div>
              <FieldError id="pricePerDay-error">{errors.pricePerDay?.message}</FieldError>
              <small>Maximum price: BDT 1,000,000 per day.</small>
            </div>
          </section>

          <section className="vehicle-form-section">
            <div className="vehicle-section-title">
              <span>05</span>
              <div><h3>Location &amp; Additional Information</h3><p>Let renters know where the vehicle is available.</p></div>
            </div>
            <div className="vehicle-form-grid">
              <div className="vehicle-field">
                <label htmlFor="city">City <span>*</span></label>
                <input id="city" placeholder="e.g. Dhaka" maxLength={50} {...register("location.city")} aria-invalid={Boolean(errors.location?.city)} />
                <FieldError id="city-error">{errors.location?.city?.message}</FieldError>
              </div>
              <div className="vehicle-field">
                <label htmlFor="area">Area <span>*</span></label>
                <input id="area" placeholder="e.g. Banani" maxLength={100} {...register("location.area")} aria-invalid={Boolean(errors.location?.area)} />
                <FieldError id="area-error">{errors.location?.area?.message}</FieldError>
              </div>
              <div className="vehicle-field vehicle-field-wide">
                <label htmlFor="registrationNumber">Registration number <span className="optional-label">Optional</span></label>
                <input id="registrationNumber" placeholder="e.g. DHAKA-METRO-123" maxLength={30} {...register("registrationNumber")} aria-invalid={Boolean(errors.registrationNumber)} />
                <FieldError id="registrationNumber-error">{errors.registrationNumber?.message}</FieldError>
              </div>
              <label className="vehicle-driver-toggle">
                <input type="checkbox" {...register("withDriver")} />
                <span className="vehicle-toggle-control" aria-hidden="true" />
                <span><strong>Offer this vehicle with a driver</strong><small>Let renters know a driver is available.</small></span>
              </label>
            </div>
          </section>

          <div className="vehicle-form-actions">
            <Link className="vehicle-cancel-button" href="/dashboard/owner">Cancel</Link>
            <button type="submit" className="primary-button vehicle-submit-button" disabled={isSubmitting || uploading}>
              {(isSubmitting || uploading) && <LoaderCircle className="spin" size={18} />}
              {isSubmitting ? "Adding Vehicle..." : "Add Vehicle"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  Bike,
  CarFront,
  ImagePlus,
  LoaderCircle,
  Trash2,
  Upload,
} from "lucide-react";
import DashboardLayout from "@/Component/DashboardLayout";
import { authClient } from "@/lib/auth-client";
import {
  getVehicleById,
  updateVehicle,
  uploadVehicleImage,
} from "@/lib/vehicle";

const currentYear = new Date().getFullYear();
const optionalNumber = (schema) =>
  z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    schema.optional(),
  );

const vehicleFormSchema = z
  .object({
    vehicleType: z.enum(["car", "bike"]),
    brand: z.string().trim().min(2, "Brand must be at least 2 characters").max(50),
    model: z.string().trim().min(1, "Model is required").max(50),
    year: z.coerce
      .number()
      .int("Enter a whole year")
      .min(1990, "Year must be 1990 or later")
      .max(currentYear + 1, `Year cannot be later than ${currentYear + 1}`),
    description: z
      .string()
      .trim()
      .min(20, "Description must be at least 20 characters")
      .max(1000, "Description must be 1000 characters or fewer"),
    images: z
      .array(z.string().trim().url("Image URL is invalid"))
      .min(1, "Add at least one image")
      .max(8, "You can add up to 8 images"),
    fuelType: z.enum(["petrol", "diesel", "hybrid", "electric"], {
      error: "Select a fuel type",
    }),
    transmission: z.enum(["automatic", "manual"], {
      error: "Select a transmission type",
    }),
    seatingCapacity: optionalNumber(
      z.coerce.number().int().min(1).max(8),
    ),
    engineCapacity: optionalNumber(
      z.coerce.number().int().positive("Engine capacity must be greater than 0"),
    ),
    pricePerDay: z.coerce
      .number()
      .positive("Price must be greater than 0")
      .max(1000000, "Price cannot exceed BDT 1,000,000"),
    location: z.object({
      city: z.string().trim().min(2, "City must be at least 2 characters").max(50),
      area: z.string().trim().min(2, "Area must be at least 2 characters").max(100),
    }),
    withDriver: z.boolean().default(false),
    registrationNumber: z
      .string()
      .trim()
      .max(30, "Registration number must be 30 characters or fewer")
      .optional(),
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
  seatingCapacity: "",
  engineCapacity: "",
  pricePerDay: "",
  location: { city: "", area: "" },
  withDriver: false,
  registrationNumber: "",
};

const navItems = [
  { label: "Overview", href: "/dashboard/owner", icon: "LayoutDashboard" },
  { label: "My Vehicles", href: "/dashboard/owner/vehicles", icon: "Car" },
  {
    label: "Add Vehicle",
    href: "/dashboard/owner/add-vehicle",
    icon: "PlusCircle",
  },
  {
    label: "Bookings",
    href: "/dashboard/owner/bookings",
    icon: "CalendarDays",
  },
  { label: "Profile", href: "/dashboard/owner/profile", icon: "UserRound" },
];

function FieldError({ children }) {
  return children ? (
    <p className="vehicle-field-error" role="alert">{children}</p>
  ) : null;
}

function formValuesFromVehicle(vehicle) {
  return {
    vehicleType: vehicle.vehicleType,
    brand: vehicle.brand || "",
    model: vehicle.model || "",
    year: vehicle.year ?? "",
    description: vehicle.description || "",
    images: Array.isArray(vehicle.images) ? vehicle.images : [],
    fuelType: vehicle.fuelType || "",
    transmission: vehicle.transmission || "",
    seatingCapacity: vehicle.seatingCapacity ?? "",
    engineCapacity: vehicle.engineCapacity ?? "",
    pricePerDay: vehicle.pricePerDay ?? "",
    location: {
      city: vehicle.location?.city || "",
      area: vehicle.location?.area || "",
    },
    withDriver: Boolean(vehicle.withDriver),
    registrationNumber: vehicle.registrationNumber || "",
  };
}

function EditVehicleContent() {
  const params = useParams();
  const router = useRouter();
  const vehicleId = typeof params.id === "string" ? params.id : "";
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState(null);
  const [uploading, setUploading] = useState(false);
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
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues,
    shouldUnregister: true,
  });
  const vehicleType = useWatch({ control, name: "vehicleType" });
  const images = useWatch({ control, name: "images" }) || [];
  const description = useWatch({ control, name: "description" }) || "";

  const loadVehicle = useCallback(async () => {
    const { data: tokenData, error: tokenError } = await authClient.token();
    if (tokenError || !tokenData?.token) {
      throw new Error("Please sign in again to edit this vehicle.");
    }
    const result = await getVehicleById(vehicleId, tokenData.token);
    if (!result?.data) {
      throw new Error(result?.message || "Vehicle details were not returned.");
    }
    return result.data;
  }, [vehicleId]);

  useEffect(() => {
    if (!vehicleId) return;
    let active = true;
    loadVehicle()
      .then((result) => {
        if (!active) return;
        setVehicle(result);
        reset(formValuesFromVehicle(result));
      })
      .catch((error) => {
        if (active) setLoadError(error.message || "Vehicle could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadVehicle, reset, vehicleId]);

  const selectVehicleType = (type) => {
    if (type !== vehicleType) {
      unregister(type === "car" ? "engineCapacity" : "seatingCapacity");
      setValue(type === "car" ? "seatingCapacity" : "engineCapacity", "", {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("vehicleType", type, { shouldValidate: true, shouldDirty: true });
    }
    setNotice(null);
  };

  const uploadImage = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;
    const currentImages = getValues("images") || [];
    const remainingSlots = 8 - currentImages.length;
    if (remainingSlots <= 0) {
      setNotice({ type: "error", message: "You can upload up to 8 images." });
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    const skippedCount = files.length - filesToUpload.length;
    setUploading(true);
    setNotice(null);
    try {
      let addedCount = 0;
      for (const file of filesToUpload) {
        const imageUrl = await uploadVehicleImage(file);
        const latestImages = getValues("images") || [];
        if (latestImages.includes(imageUrl)) continue;
        if (latestImages.length >= 8) break;
        setValue("images", [...latestImages, imageUrl], {
          shouldDirty: true,
          shouldValidate: true,
        });
        await trigger("images");
        addedCount += 1;
      }
      setNotice({
        type: "success",
        message:
          addedCount > 0
            ? `${addedCount} image${addedCount === 1 ? "" : "s"} uploaded.${skippedCount ? ` ${skippedCount} skipped because the 8-image limit was reached.` : ""}`
            : "Those image URLs are already in this listing.",
      });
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
    setValue(
      "images",
      getValues("images").filter((_, imageIndex) => imageIndex !== index),
      { shouldDirty: true, shouldValidate: true },
    );
    setFailedImages((failed) =>
      failed
        .filter((imageIndex) => imageIndex !== index)
        .map((imageIndex) => (imageIndex > index ? imageIndex - 1 : imageIndex)),
    );
    await trigger("images");
  };

  const onSubmit = async (values) => {
    setNotice(null);
    try {
      const { data: tokenData, error: tokenError } = await authClient.token();
      if (tokenError || !tokenData?.token) {
        throw new Error("Please sign in again to update this vehicle.");
      }
      const formData = {
        vehicleType: values.vehicleType,
        brand: values.brand.trim(),
        model: values.model.trim(),
        year: Number(values.year),
        description: values.description.trim(),
        images: values.images.map((image) => image.trim()),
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
        formData.seatingCapacity = Number(values.seatingCapacity);
      } else {
        formData.engineCapacity = Number(values.engineCapacity);
      }
      if (values.registrationNumber?.trim()) {
        formData.registrationNumber = values.registrationNumber.trim();
      } else if (values.registrationNumber === "") {
        formData.registrationNumber = "";
      }

      const updatedData = {};
      for (const field of [
        "vehicleType",
        "brand",
        "model",
        "year",
        "description",
        "images",
        "fuelType",
        "transmission",
        "seatingCapacity",
        "engineCapacity",
        "pricePerDay",
        "withDriver",
        "registrationNumber",
      ]) {
        if (dirtyFields[field]) {
          updatedData[field] = formData[field];
        }
      }
      updatedData.images = formData.images;
      const changedLocation = {};
      if (dirtyFields.location?.city) {
        changedLocation.city = values.location.city.trim();
      }
      if (dirtyFields.location?.area) {
        changedLocation.area = values.location.area.trim();
      }
      if (Object.keys(changedLocation).length) {
        updatedData.location = changedLocation;
      }
      const result = await updateVehicle(vehicleId, updatedData, tokenData.token);
      if (!result?.success) {
        throw new Error(result?.message || "Vehicle could not be updated.");
      }
      const savedVehicle = result?.data || {
        ...vehicle,
        ...updatedData,
        location: { ...vehicle.location, ...updatedData.location },
      };
      setVehicle(savedVehicle);
      reset(formValuesFromVehicle(savedVehicle));
      setNotice({
        type: "success",
        message: result?.message || "Vehicle updated successfully.",
      });
      await new Promise((resolve) => setTimeout(resolve, 800));
      router.push("/dashboard/owner/vehicles");
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Vehicle could not be updated.",
      });
    }
  };

  const errorState = loadError ? (
    <section className="vehicle-edit-state">
      <h2>Unable to load this vehicle</h2>
      <p>{loadError}</p>
      <button
        type="button"
        className="owner-add-vehicle"
        onClick={() => {
          setLoading(true);
          setLoadError("");
          loadVehicle()
            .then((result) => {
              setVehicle(result);
              reset(formValuesFromVehicle(result));
            })
            .catch((error) =>
              setLoadError(error.message || "Vehicle could not be loaded."),
            )
            .finally(() => setLoading(false));
        }}
      >
        Try again
      </button>
    </section>
  ) : null;

  return (
    <DashboardLayout
      role="owner"
      title="Edit Vehicle"
      subtitle="Update your vehicle listing"
      navItems={navItems}
    >
      <div className="vehicle-form-page">
        <div className="vehicle-form-topline">
          <div>
            <h2>Edit vehicle details</h2>
            <p>Changes will update the information renters see on this listing.</p>
          </div>
          <Link className="vehicle-back-link" href="/dashboard/owner/vehicles">
            Back to My Vehicles
          </Link>
        </div>

        {loading ? (
          <div className="vehicle-edit-loading" role="status">
            <span className="dashboard-spinner" /> Loading vehicle details...
          </div>
        ) : errorState || !vehicle ? (
          errorState
        ) : (
          <>
            <div className="vehicle-edit-listing-status">
              <span>Listing status</span>
              <strong className={`owner-vehicle-status status-${vehicle.status || "unknown"}`}>
                {(vehicle.status || "unknown").replaceAll("_", " ")}
              </strong>
              <small>Listing status is managed by RideNest and cannot be changed here.</small>
            </div>

            {notice && (
              <div
                className={`vehicle-notice ${notice.type}`}
                role={notice.type === "error" ? "alert" : "status"}
              >
                {notice.message}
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
                </fieldset>
                <div className="vehicle-form-grid">
                  <div className="vehicle-field">
                    <label htmlFor="brand">Brand <span>*</span></label>
                    <input id="brand" maxLength={50} {...register("brand")} aria-invalid={Boolean(errors.brand)} />
                    <FieldError>{errors.brand?.message}</FieldError>
                  </div>
                  <div className="vehicle-field">
                    <label htmlFor="model">Model <span>*</span></label>
                    <input id="model" maxLength={50} {...register("model")} aria-invalid={Boolean(errors.model)} />
                    <FieldError>{errors.model?.message}</FieldError>
                  </div>
                  <div className="vehicle-field">
                    <label htmlFor="year">Manufacturing year <span>*</span></label>
                    <input id="year" type="number" min="1990" max={currentYear + 1} {...register("year")} aria-invalid={Boolean(errors.year)} />
                    <FieldError>{errors.year?.message}</FieldError>
                  </div>
                  <div className="vehicle-field">
                    <label htmlFor="fuelType">Fuel type <span>*</span></label>
                    <select id="fuelType" {...register("fuelType")} aria-invalid={Boolean(errors.fuelType)}>
                      <option value="">Select fuel type</option>
                      <option value="petrol">Petrol</option>
                      <option value="diesel">Diesel</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="electric">Electric</option>
                    </select>
                    <FieldError>{errors.fuelType?.message}</FieldError>
                  </div>
                  <div className="vehicle-field">
                    <label htmlFor="transmission">Transmission <span>*</span></label>
                    <select id="transmission" {...register("transmission")} aria-invalid={Boolean(errors.transmission)}>
                      <option value="">Select transmission</option>
                      <option value="automatic">Automatic</option>
                      <option value="manual">Manual</option>
                    </select>
                    <FieldError>{errors.transmission?.message}</FieldError>
                  </div>
                  {vehicleType === "car" ? (
                    <div className="vehicle-field">
                      <label htmlFor="seatingCapacity">Seating capacity <span>*</span></label>
                      <input id="seatingCapacity" type="number" min="1" max="8" {...register("seatingCapacity")} aria-invalid={Boolean(errors.seatingCapacity)} />
                      <FieldError>{errors.seatingCapacity?.message}</FieldError>
                    </div>
                  ) : (
                    <div className="vehicle-field">
                      <label htmlFor="engineCapacity">Engine capacity (CC) <span>*</span></label>
                      <input id="engineCapacity" type="number" min="1" step="1" {...register("engineCapacity")} aria-invalid={Boolean(errors.engineCapacity)} />
                      <FieldError>{errors.engineCapacity?.message}</FieldError>
                    </div>
                  )}
                  <div className="vehicle-field vehicle-field-wide">
                    <label htmlFor="description">Description <span>*</span></label>
                    <textarea id="description" maxLength={1000} {...register("description")} aria-invalid={Boolean(errors.description)} />
                    <div className="vehicle-input-meta"><FieldError>{errors.description?.message}</FieldError><span>{description.length}/1000</span></div>
                  </div>
                </div>
              </section>

              <section className="vehicle-form-section">
                <div className="vehicle-section-title">
                  <span>02</span>
                  <div><h3>Vehicle Images</h3><p>Upload or remove clear photos (1 to 8).</p></div>
                  <span className="vehicle-image-count">{images.length}/8</span>
                </div>
                <div className="vehicle-image-upload-row">
                  <input
                    ref={imageInputRef}
                    className="vehicle-file-input"
                    type="file"
                    accept="image/*"
                    multiple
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
                  <p>Your photos are uploaded to the existing Cloudinary account.</p>
                </div>
                {images.length === 0 ? (
                  <div className="vehicle-image-empty">
                    <ImagePlus size={23} />
                    <strong>No images added</strong>
                    <span>At least one vehicle photo is required.</span>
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
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            aria-label={`Remove image ${index + 1}`}
                            disabled={uploading || isSubmitting}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                <FieldError>{errors.images?.message || errors.images?.root?.message}</FieldError>
              </section>

              <section className="vehicle-form-section">
                <div className="vehicle-section-title">
                  <span>03</span>
                  <div><h3>Rental Pricing</h3><p>Set your daily rate in Bangladeshi Taka.</p></div>
                </div>
                <div className="vehicle-field vehicle-price-field">
                  <label htmlFor="pricePerDay">Price per day <span>*</span></label>
                  <div className="vehicle-price-input">
                    <span>BDT</span>
                    <input id="pricePerDay" type="number" min="0.01" max="1000000" step="any" {...register("pricePerDay")} aria-invalid={Boolean(errors.pricePerDay)} />
                  </div>
                  <FieldError>{errors.pricePerDay?.message}</FieldError>
                </div>
              </section>

              <section className="vehicle-form-section">
                <div className="vehicle-section-title">
                  <span>04</span>
                  <div><h3>Location &amp; Additional Information</h3><p>Let renters know where the vehicle is available.</p></div>
                </div>
                <div className="vehicle-form-grid">
                  <div className="vehicle-field">
                    <label htmlFor="city">City <span>*</span></label>
                    <input id="city" maxLength={50} {...register("location.city")} aria-invalid={Boolean(errors.location?.city)} />
                    <FieldError>{errors.location?.city?.message}</FieldError>
                  </div>
                  <div className="vehicle-field">
                    <label htmlFor="area">Area <span>*</span></label>
                    <input id="area" maxLength={100} {...register("location.area")} aria-invalid={Boolean(errors.location?.area)} />
                    <FieldError>{errors.location?.area?.message}</FieldError>
                  </div>
                  <div className="vehicle-field vehicle-field-wide">
                    <label htmlFor="registrationNumber">Registration number <span className="optional-label">Optional</span></label>
                    <input id="registrationNumber" maxLength={30} {...register("registrationNumber")} aria-invalid={Boolean(errors.registrationNumber)} />
                    <FieldError>{errors.registrationNumber?.message}</FieldError>
                  </div>
                  <label className="vehicle-driver-toggle">
                    <input type="checkbox" {...register("withDriver")} />
                    <span className="vehicle-toggle-control" aria-hidden="true" />
                    <span><strong>Offer this vehicle with a driver</strong><small>Let renters know a driver is available.</small></span>
                  </label>
                </div>
              </section>

              <div className="vehicle-form-actions">
                <Link className="vehicle-cancel-button" href="/dashboard/owner/vehicles">Cancel</Link>
                <button type="submit" className="primary-button vehicle-submit-button" disabled={isSubmitting || uploading}>
                  {(isSubmitting || uploading) && <LoaderCircle className="spin" size={18} />}
                  {isSubmitting ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function EditVehiclePage() {
  return (
    <Suspense
      fallback={
        <main className="dashboard-loading" role="status">
          <span className="dashboard-spinner" />
          Loading vehicle editor...
        </main>
      }
    >
      <EditVehicleContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import Navbar from "@/Component/Navbar";
import VehicleDetails from "@/Component/VehicleDetails";

async function VehicleDetailsContent({ params }) {
  const { id } = await params;
  return <VehicleDetails vehicleId={id} />;
}

export default function VehicleDetailsPage({ params }) {
  return (
    <>
      <Navbar />
      <Suspense
        fallback={
          <main className="vehicle-details-state" role="status">
            <span className="vehicle-details-loader" />
            <p>Loading vehicle details...</p>
          </main>
        }
      >
        <VehicleDetailsContent params={params} />
      </Suspense>
    </>
  );
}

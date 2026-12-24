import { Suspense } from "react";
import VehicleDetails from "@/Component/VehicleDetails";

async function VehicleDetailsContent({ params }) {
  const { id } = await params;
  return <VehicleDetails vehicleId={id} />;
}

export default function VehicleDetailsPage({ params }) {
  return (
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
  );
}

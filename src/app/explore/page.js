import Navbar from "@/Component/Navbar";
import ExploreVehicles from "@/Component/ExploreVehicles";

export const metadata = {
  title: "Explore Vehicles | RideNest",
  description: "Explore cars and bikes for your next journey.",
};

export default function ExplorePage() {
  return (
    <>
      <Navbar />
      <ExploreVehicles />
    </>
  );
}

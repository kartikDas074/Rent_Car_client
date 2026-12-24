import { Suspense } from "react";
import { cacheLife } from "next/cache";
import Footer from "@/Component/Footer";
import Navbar, { NavbarFallback } from "@/Component/Navbar";

async function getCurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function PublicLayout({ children }) {
  const year = await getCurrentYear();

  return (
    <>
      <Suspense fallback={<NavbarFallback />}>
        <Navbar />
      </Suspense>
      {children}
      <Footer year={year} />
    </>
  );
}

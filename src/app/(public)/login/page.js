import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LoginRedirect({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  const rawNext = resolvedSearchParams?.next;
  const next = typeof rawNext === "string" ? rawNext : "";
  const safeNext =
    next.startsWith("/") && !next.startsWith("//") ? next : "";

  redirect(
    safeNext ? `/sign-in?next=${encodeURIComponent(safeNext)}` : "/sign-in",
  );
}

export default function LoginAlias({ searchParams }) {
  return (
    <Suspense fallback={<main className="dashboard-loading">Redirecting...</main>}>
      <LoginRedirect searchParams={searchParams} />
    </Suspense>
  );
}

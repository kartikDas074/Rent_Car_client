import { redirect } from "next/navigation";

export default function LoginAlias({ searchParams }) {
  const next = searchParams?.next;
  redirect(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
}

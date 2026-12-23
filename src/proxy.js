import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export async function proxy(request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (session?.user) {
    return NextResponse.next();
  }

  const signInUrl = new URL("/sign-in", request.url);
  const destination = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  signInUrl.searchParams.set("next", destination);
  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: ["/vehicles/:path*"],
};

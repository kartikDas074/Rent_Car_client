import { jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

const resolveAuthBaseUrl = () => {
  const configured = (process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "")
    .trim()
    .replace(/\/+$/, "");

  if (configured) return configured;

  // Better Auth API routes are hosted on the same Next.js app (/api/auth/*).
  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return undefined;
};

export const authClient = createAuthClient({
  baseURL: resolveAuthBaseUrl(),
  plugins: [jwtClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;

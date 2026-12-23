"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function GoogleAuthButton({
  role,
  label = "Continue with Google",
  disabled = false,
  onError,
}) {
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    if (disabled || loading) return;
    setLoading(true);
    onError?.("");

    try {
      const selectedRole =
        role === "owner" || role === "customer" ? role : undefined;

      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
        additionalData: selectedRole ? { role: selectedRole } : undefined,
      });

      if (result?.error) {
        onError?.(
          result.error.message || "Google sign-in could not be completed."
        );
        setLoading(false);
      }
    } catch {
      onError?.("Unable to start Google sign-in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      className="google-button"
      onClick={handleGoogle}
      disabled={disabled || loading}
    >
      {loading ? (
        <LoaderCircle className="spin" size={18} aria-hidden="true" />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
          <path
            fill="#4285F4"
            d="M21.6 12.23c0-.71-.06-1.24-.2-1.79H12v3.4h5.5a4.7 4.7 0 0 1-2.04 3.08v2.44h3.3c1.93-1.78 2.84-4.4 2.84-7.13Z"
          />
          <path
            fill="#34A853"
            d="M12 22c2.76 0 5.07-.91 6.76-2.48l-3.3-2.56c-.91.61-2.08.97-3.46.97-2.65 0-4.9-1.79-5.71-4.21H2.9v2.61A10 10 0 0 0 12 22Z"
          />
          <path
            fill="#FBBC05"
            d="M6.29 13.72A6 6 0 0 1 5.98 12c0-.6.1-1.18.31-1.72V7.67H2.9A10 10 0 0 0 2 12c0 1.56.37 3.04 1.03 4.33l3.26-2.61Z"
          />
          <path
            fill="#EA4335"
            d="M12 6.07c1.5 0 2.84.52 3.9 1.53l2.93-2.93A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9.1 5.67l3.39 2.61C7.1 7.86 9.35 6.07 12 6.07Z"
          />
        </svg>
      )}
      {loading ? "Redirecting to Google..." : label}
    </button>
  );
}

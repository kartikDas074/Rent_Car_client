"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { loginSchema } from "@/lib/auth-schema";
import GoogleAuthButton from "./GoogleAuthButton";
import PasswordInput from "./PasswordInput";

export default function SignInForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: true },
  });

  const onSubmit = async (values) => {
    setServerError("");
    setSubmitting(true);
    try {
      const { data, error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
        rememberMe: values.rememberMe,
        callbackURL: "/",
      });
      if (error) {
        setServerError(error.message || "Email or password is incorrect.");
        return;
      }
      if (data) {
        await authClient.getSession();
        await authClient.token();
        const next = new URLSearchParams(window.location.search).get("next");
        const safeNext =
          next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
        router.replace(safeNext);
        router.refresh();
      }
    } catch {
      setServerError("Sign-in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {serverError && <div className="auth-error" role="alert">{serverError}</div>}
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
        {errors.email && <p className="field-error">{errors.email.message}</p>}
      </div>
      <PasswordInput label="Password" placeholder="Enter your password" registration={register("password")} error={errors.password} />
      <label className="remember-row">
        <input type="checkbox" {...register("rememberMe")} />
        <span>Remember me</span>
      </label>
      <button type="submit" className="primary-button" disabled={busy}>
        {busy && <LoaderCircle className="spin" size={18} />}
        {busy ? "Signing in..." : "Sign in"}
      </button>
      <div className="auth-divider"><span>or</span></div>
      <GoogleAuthButton disabled={busy} onError={setServerError} />
    </form>
  );
}

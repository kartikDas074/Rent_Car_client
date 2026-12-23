"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";

import { registerSchema } from "@/lib/auth-schema";
import AccountTypeSelector from "./AccountTypeSelector";
import GoogleAuthButton from "./GoogleAuthButton";
import PasswordInput from "./PasswordInput";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export default function SignUpForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "", role: "customer" },
  });
  const role = watch("role");

  const completeAuthentication = async () => {
    await authClient.getSession();
    await authClient.token();
    router.replace("/");
    router.refresh();
  };

  const onSubmit = async (formData) => {
    setServerError("");
    setSubmitting(true);
    //console.log(values);
    const finalUserData = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: formData.role
    };
    console.log(formData);
    try {
      const { data, error } =await authClient.signUp.email({
        ...formData
      })
      if (error) {
        console.log(`Error:${error}`)
        //setServerError(error.message || "Account creation failed.");
        return;
      }
     if (data) {
      console.log("Dhuke to geci rey");
      await completeAuthentication();
     }
    } catch {
      console.log(`Errorws:Duktei pari nai`)
      //setServerError("Account creation failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {serverError && <div className="auth-error" role="alert">{serverError}</div>}
      <div className="auth-field">
        <label htmlFor="name">Full name</label>
        <input id="name" placeholder="Alex Morgan" autoComplete="name" {...register("name")} />
        {errors.name && <p className="field-error">{errors.name.message}</p>}
      </div>
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
        {errors.email && <p className="field-error">{errors.email.message}</p>}
      </div>
      <div className="auth-two-columns">
        <PasswordInput label="Password" placeholder="Min. 8 characters" registration={register("password")} error={errors.password} />
        <PasswordInput label="Confirm password" placeholder="Repeat password" registration={register("confirmPassword")} error={errors.confirmPassword} />
      </div>
      <AccountTypeSelector
        value={role}
        onChange={(value) => setValue("role", value, { shouldValidate: true })}
        error={errors.role}
      />
      <button type="submit" className="primary-button" disabled={busy}>
        {busy && <LoaderCircle className="spin" size={18} />}
        {busy ? "Creating account..." : "Create account"}
      </button>
      <div className="auth-divider"><span>or</span></div>
      <GoogleAuthButton role={role} disabled={busy} onError={setServerError} />
    </form>
  );
}

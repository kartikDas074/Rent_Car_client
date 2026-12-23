import Link from "next/link";
import AuthLayout from "@/Component/AuthLayout";
import SignInForm from "@/Component/SignInForm";

export const metadata = {
  title: "Sign in | RideNest",
};

export default function SignInPage({ searchParams }) {
  return (
    <AuthLayout
      eyebrow="WELCOME BACK"
      title="Sign in to RideNest"
      subtitle="Your next journey is closer than you think."
    >
      <SignInForm />
      <p className="auth-switch">New to RideNest? <Link href="/sign-up">Create an account</Link></p>
    </AuthLayout>
  );
}

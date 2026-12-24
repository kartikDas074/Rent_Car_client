import Link from "next/link";
import AuthLayout from "@/Component/AuthLayout";
import SignUpForm from "@/Component/SignUpForm";

export const metadata = {
  title: "Create account | RideNest",
};

export default function SignUpPage() {
  return (
    <AuthLayout
      eyebrow="JOIN RIDENEST"
      title="Create your account"
      subtitle="Choose how you want to use RideNest."
    >
      <SignUpForm />
      <p className="auth-switch">Already have an account? <Link href="/sign-in">Sign in</Link></p>
    </AuthLayout>
  );
}

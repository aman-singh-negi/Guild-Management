import type { Metadata } from "next";
import { SetupBanner } from "@/components/setup-banner";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign In | Guild Commander",
};

export default function LoginPage() {
  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold">Welcome back, Commander</h2>
      <SetupBanner />
      <LoginForm />
    </div>
  );
}

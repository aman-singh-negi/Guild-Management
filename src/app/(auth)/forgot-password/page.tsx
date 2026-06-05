import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Password | Guild Commander",
};

export default function ForgotPasswordPage() {
  return (
    <div>
      <h2 className="mb-2 text-xl font-semibold">Reset your password</h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Enter your email and we&apos;ll send you a reset link.
      </p>
      <ForgotPasswordForm />
    </div>
  );
}

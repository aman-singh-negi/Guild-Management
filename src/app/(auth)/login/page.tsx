import type { Metadata } from "next";
import { SetupBanner } from "@/components/setup-banner";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign In | Guild Commander",
};

const ERROR_MESSAGES: Record<string, string> = {
  auth_callback_failed: "Sign-in failed. Please try again.",
  auth_error: "Authentication error. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const callbackError = params.error
    ? (ERROR_MESSAGES[params.error] ?? "Something went wrong. Please try again.")
    : undefined;

  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold">Welcome back, Commander</h2>
      <SetupBanner />
      <LoginForm callbackError={callbackError} />
    </div>
  );
}

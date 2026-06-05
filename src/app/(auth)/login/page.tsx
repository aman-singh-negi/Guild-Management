import type { Metadata } from "next";
import { SetupBanner } from "@/components/setup-banner";
import { DiscordButton } from "@/features/auth/components/discord-button";

export const metadata: Metadata = {
  title: "Sign In | Guild Commander",
};

const ERROR_MESSAGES: Record<string, string> = {
  auth_callback_failed:
    "Discord sign-in failed. Check Supabase redirect URLs and try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const authError = params.error
    ? (ERROR_MESSAGES[params.error] ??
      "Sign-in failed. Please try again.")
    : null;

  return (
    <div className="space-y-6 text-center">
      <div>
        <h2 className="text-xl font-semibold">Welcome, Commander</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Guild Commander is for Lords Mobile{" "}
          <span className="text-amber-400">R4 Officers</span> and{" "}
          <span className="text-amber-400">R5 Guild Leaders</span>.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Sign in with the Discord account linked to your guild leadership role.
        </p>
      </div>

      {authError && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {authError}
        </p>
      )}

      <SetupBanner />

      <DiscordButton label="Continue with Discord" />
    </div>
  );
}

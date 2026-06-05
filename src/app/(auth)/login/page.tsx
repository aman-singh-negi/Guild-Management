import type { Metadata } from "next";
import { SetupBanner } from "@/components/setup-banner";
import { DiscordButton } from "@/features/auth/components/discord-button";

export const metadata: Metadata = {
  title: "Sign In | Guild Commander",
};

export default function LoginPage() {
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

      <SetupBanner />

      <DiscordButton label="Continue with Discord" />
    </div>
  );
}

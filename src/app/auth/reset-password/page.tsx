import { Shield } from "lucide-react";
import { ResetPasswordContent } from "@/features/auth/components/reset-password-content";

export const dynamic = "force-dynamic";

export default function ResetPasswordPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/20 via-background to-background" />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="rounded-xl bg-amber-500/10 p-3 ring-1 ring-amber-500/20">
            <Shield className="size-10 text-amber-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-wider text-amber-400">
            GUILD COMMANDER
          </h1>
        </div>
        <ResetPasswordContent />
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  login,
  resendConfirmationEmail,
  type AuthActionState,
} from "@/features/auth/actions";
import { GoogleButton } from "./google-button";
import { AuthDivider } from "./auth-divider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthActionState = {};

interface LoginFormProps {
  callbackError?: string;
}

export function LoginForm({ callbackError }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(login, initialState);
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);

  const needsConfirmation =
    state.error?.toLowerCase().includes("confirm") ?? false;

  useEffect(() => {
    if (callbackError) toast.error(callbackError);
  }, [callbackError]);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state.error]);

  const handleResend = async () => {
    if (!email) {
      toast.error("Enter your email address first.");
      return;
    }
    setResending(true);
    const result = await resendConfirmationEmail(email);
    setResending(false);
    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success(result.success ?? "Confirmation email sent.");
    }
  };

  return (
    <div className="space-y-5">
      <GoogleButton />

      <AuthDivider />

      <form action={formAction} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="commander@guild.com"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs text-amber-400/80 hover:text-amber-300"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
          />
        </div>

        {state.error && (
          <div className="space-y-2">
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
            {needsConfirmation && (
              <Button
                type="button"
                variant="outline"
                className="w-full text-sm"
                onClick={handleResend}
                disabled={resending}
              >
                {resending ? "Sending…" : "Resend confirmation email"}
              </Button>
            )}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign In with Email"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        No account?{" "}
        <Link href="/register" className="text-amber-400 hover:text-amber-300">
          Register
        </Link>
      </p>
    </div>
  );
}

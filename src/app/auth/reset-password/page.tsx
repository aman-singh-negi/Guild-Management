import Link from "next/link";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { useAuth } from "@/hooks/useAuth";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function AuthResetPasswordInner() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Reset Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!session) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Reset Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm">
            <AlertCircle className="mt-0.5 size-4 text-amber-400" />
            <div>
              <p className="font-medium">This reset link is invalid or expired.</p>
              <p className="mt-1 text-muted-foreground">
                Request a new reset link to continue.
              </p>
            </div>
          </div>
          <Link
            href="/forgot-password"
            className={cn(buttonVariants({ variant: "outline" }), "w-full")}
          >
            Request new reset link
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reset Password</CardTitle>
      </CardHeader>
      <CardContent>
        <ResetPasswordForm />
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return <AuthResetPasswordInner />;
}


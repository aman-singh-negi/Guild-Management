import { isSupabaseConfigured } from "@/lib/env";

export function SetupBanner() {
  if (isSupabaseConfigured()) return null;

  return (
    <div className="mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
      <p className="font-medium text-amber-300">Supabase not configured</p>
      <p className="mt-1 text-muted-foreground">
        Add{" "}
        <code className="text-amber-400">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="text-amber-400">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
        to your <code className="text-amber-400">.env.local</code> (local) or
        Vercel Environment Variables (production). See{" "}
        <code className="text-amber-400">.env.local.example</code>.
      </p>
    </div>
  );
}

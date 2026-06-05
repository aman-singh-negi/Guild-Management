import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/env";
import { getSiteUrl } from "@/lib/site-url";
import { syncDiscordGuildAccess } from "@/features/auth/discord-guild-sync";
import {
  extractDiscordProfile,
  syncDiscordProfile,
} from "@/features/auth/discord-profile";

export async function GET(request: NextRequest) {
  const env = getSupabaseEnv();
  const siteUrl = getSiteUrl(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  let next = searchParams.get("next") ?? "/dashboard";
  if (!next.startsWith("/")) {
    next = "/dashboard";
  }

  if (errorParam) {
    console.error("OAuth error:", errorParam, errorDescription);
    return NextResponse.redirect(
      `${siteUrl}/login?error=auth_callback_failed`
    );
  }

  if (!code || !env) {
    return NextResponse.redirect(
      `${siteUrl}/login?error=auth_callback_failed`
    );
  }

  // Cookies MUST be set on the redirect response (Route Handler pattern)
  let response = NextResponse.redirect(`${siteUrl}${next}`);

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.redirect(`${siteUrl}${next}`);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    console.error("exchangeCodeForSession failed:", error?.message);
    return NextResponse.redirect(
      `${siteUrl}/login?error=auth_callback_failed`
    );
  }

  try {
    await syncDiscordProfile(supabase, data.user);
  } catch (profileError) {
    console.error("Discord profile sync failed:", profileError);
  }

  try {
    const profile = extractDiscordProfile(data.user);
    const syncResult = await syncDiscordGuildAccess(supabase, profile.id);
    if (syncResult.error) {
      console.warn("Discord guild access sync:", syncResult.error);
    } else if (syncResult.granted.length > 0) {
      console.info(
        `Discord sync granted access to ${syncResult.granted.length} guild(s)`
      );
    }
  } catch (syncError) {
    console.error("Discord guild access sync failed:", syncError);
  }

  return response;
}

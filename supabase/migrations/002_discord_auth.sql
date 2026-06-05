-- Discord-only authentication: user profiles + future guild verification

-- Extend users with Discord identity fields
ALTER TABLE public.users ALTER COLUMN email DROP NOT NULL;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS discord_id TEXT,
  ADD COLUMN IF NOT EXISTS discord_username TEXT,
  ADD COLUMN IF NOT EXISTS discord_avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS discord_display_name TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS users_discord_id_unique
  ON public.users(discord_id)
  WHERE discord_id IS NOT NULL;

-- Future Discord server / role verification (per Lords Mobile guild)
ALTER TABLE public.guild_settings
  ADD COLUMN IF NOT EXISTS discord_guild_id TEXT,
  ADD COLUMN IF NOT EXISTS discord_officer_role_id TEXT,
  ADD COLUMN IF NOT EXISTS discord_leader_role_id TEXT,
  ADD COLUMN IF NOT EXISTS discord_verification_enabled BOOLEAN NOT NULL DEFAULT FALSE;

-- Sync Discord profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (
    id,
    email,
    discord_id,
    discord_username,
    discord_avatar_url,
    discord_display_name
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'provider_id', NEW.raw_user_meta_data->>'sub'),
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'global_name',
      NEW.raw_user_meta_data->>'name'
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

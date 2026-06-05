-- Discord server + role verification (auto-assign R4/R5 access on login)

ALTER TABLE public.guild_users
  ADD COLUMN IF NOT EXISTS joined_via TEXT NOT NULL DEFAULT 'manual';

-- Creator path
CREATE OR REPLACE FUNCTION public.create_guild_for_user(
  p_name TEXT,
  p_tag TEXT,
  p_kingdom TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_guild_id UUID;
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.users (id, email)
  VALUES (v_user_id, (SELECT email FROM auth.users WHERE id = v_user_id))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.guilds (name, tag, kingdom)
  VALUES (p_name, UPPER(TRIM(p_tag)), NULLIF(TRIM(p_kingdom), ''))
  RETURNING id INTO v_guild_id;

  INSERT INTO public.guild_users (guild_id, user_id, role, joined_via)
  VALUES (v_guild_id, v_user_id, 'guild_leader', 'creator');

  RETURN v_guild_id;
END;
$$;

-- Invite path
CREATE OR REPLACE FUNCTION public.join_guild_with_invite(
  p_tag TEXT,
  p_invite_code TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_guild_id UUID;
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.users (id, email)
  VALUES (v_user_id, (SELECT email FROM auth.users WHERE id = v_user_id))
  ON CONFLICT (id) DO NOTHING;

  SELECT g.id INTO v_guild_id
  FROM public.guilds g
  INNER JOIN public.guild_settings gs ON gs.guild_id = g.id
  WHERE upper(trim(g.tag)) = upper(trim(p_tag))
    AND upper(trim(gs.invite_code)) = upper(trim(p_invite_code));

  IF v_guild_id IS NULL THEN
    RAISE EXCEPTION 'Invalid guild tag or invite code';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.guild_users
    WHERE guild_id = v_guild_id AND user_id = v_user_id
  ) THEN
    RETURN v_guild_id;
  END IF;

  INSERT INTO public.guild_users (guild_id, user_id, role, joined_via)
  VALUES (v_guild_id, v_user_id, 'officer', 'invite');

  RETURN v_guild_id;
END;
$$;

-- List guilds with Discord verification enabled (callable before user is a member)
CREATE OR REPLACE FUNCTION public.list_discord_verified_guilds()
RETURNS TABLE (
  guild_id UUID,
  discord_guild_id TEXT,
  discord_officer_role_id TEXT,
  discord_leader_role_id TEXT
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT
    gs.guild_id,
    gs.discord_guild_id,
    gs.discord_officer_role_id,
    gs.discord_leader_role_id
  FROM public.guild_settings gs
  WHERE gs.discord_verification_enabled = true
    AND gs.discord_guild_id IS NOT NULL
    AND (
      gs.discord_officer_role_id IS NOT NULL
      OR gs.discord_leader_role_id IS NOT NULL
    );
$$;

GRANT EXECUTE ON FUNCTION public.list_discord_verified_guilds() TO authenticated;

-- Grant or revoke Discord-synced membership for the current user
CREATE OR REPLACE FUNCTION public.sync_discord_guild_membership(
  p_guild_id UUID,
  p_role guild_role DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_role IS NULL THEN
    DELETE FROM public.guild_users
    WHERE guild_id = p_guild_id
      AND user_id = v_user_id
      AND joined_via = 'discord';
    RETURN;
  END IF;

  INSERT INTO public.guild_users (guild_id, user_id, role, joined_via)
  VALUES (p_guild_id, v_user_id, p_role, 'discord')
  ON CONFLICT (guild_id, user_id) DO UPDATE SET
    role = CASE
      WHEN guild_users.joined_via = 'creator' THEN guild_users.role
      WHEN guild_users.role = 'guild_leader' AND guild_users.joined_via IN ('creator', 'manual', 'invite')
        THEN guild_users.role
      WHEN EXCLUDED.role = 'guild_leader' THEN 'guild_leader'::guild_role
      ELSE EXCLUDED.role
    END,
    joined_via = CASE
      WHEN guild_users.joined_via IN ('creator', 'manual', 'invite') THEN guild_users.joined_via
      ELSE 'discord'
    END;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_discord_guild_membership(UUID, guild_role) TO authenticated;

-- Guild invite codes so R4 officers can join an existing guild workspace

CREATE OR REPLACE FUNCTION public.generate_invite_code()
RETURNS TEXT
LANGUAGE sql
AS $$
  SELECT upper(substring(replace(uuid_generate_v4()::text, '-', '') from 1 for 8));
$$;

ALTER TABLE public.guild_settings
  ADD COLUMN IF NOT EXISTS invite_code TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS guild_settings_invite_code_unique
  ON public.guild_settings(invite_code)
  WHERE invite_code IS NOT NULL;

-- Backfill existing guilds
UPDATE public.guild_settings
SET invite_code = public.generate_invite_code()
WHERE invite_code IS NULL;

ALTER TABLE public.guild_settings
  ALTER COLUMN invite_code SET NOT NULL;

-- Auto-generate invite code when guild settings row is created
CREATE OR REPLACE FUNCTION public.handle_new_guild()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.guild_settings (guild_id, invite_code)
  VALUES (NEW.id, public.generate_invite_code());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure create_guild_for_user sets invite code (settings row from trigger)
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

  INSERT INTO public.guild_users (guild_id, user_id, role)
  VALUES (v_guild_id, v_user_id, 'guild_leader');

  RETURN v_guild_id;
END;
$$;

-- R4 officers join with guild tag + invite code (grants officer role)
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

  INSERT INTO public.guild_users (guild_id, user_id, role)
  VALUES (v_guild_id, v_user_id, 'officer');

  RETURN v_guild_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.join_guild_with_invite(TEXT, TEXT) TO authenticated;

-- Leaders can rotate invite code
CREATE OR REPLACE FUNCTION public.regenerate_guild_invite_code(p_guild_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT;
BEGIN
  IF NOT public.is_guild_leader(p_guild_id) THEN
    RAISE EXCEPTION 'Only guild leaders can regenerate invite codes';
  END IF;

  v_code := public.generate_invite_code();

  UPDATE public.guild_settings
  SET invite_code = v_code
  WHERE guild_id = p_guild_id;

  RETURN v_code;
END;
$$;

GRANT EXECUTE ON FUNCTION public.regenerate_guild_invite_code(UUID) TO authenticated;

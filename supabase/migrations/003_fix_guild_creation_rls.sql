-- Fix guild creation under RLS (Discord OAuth users)

-- Allow users to upsert their own profile (Discord sync on login)
CREATE POLICY "Users can insert own profile"
  ON public.users FOR INSERT
  WITH CHECK (id = auth.uid());

-- Atomic guild creation bypassing SELECT-after-INSERT RLS gap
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

  -- Ensure public.users row exists (Discord OAuth may skip trigger edge cases)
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

GRANT EXECUTE ON FUNCTION public.create_guild_for_user(TEXT, TEXT, TEXT) TO authenticated;

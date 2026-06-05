-- Guild Commander — Initial Schema + RLS
-- Run this in the Supabase SQL Editor or via Supabase CLI

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE guild_role AS ENUM ('guild_leader', 'officer', 'member');
CREATE TYPE recruitment_status AS ENUM ('pending', 'accepted', 'rejected');

-- Users profile (extends auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  is_platform_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guilds
CREATE TABLE public.guilds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  tag TEXT NOT NULL,
  kingdom TEXT,
  description TEXT,
  logo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT guilds_tag_unique UNIQUE (tag)
);

-- Guild membership (multi-tenancy junction)
CREATE TABLE public.guild_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role guild_role NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT guild_users_unique UNIQUE (guild_id, user_id)
);

CREATE INDEX idx_guild_users_user_id ON public.guild_users(user_id);
CREATE INDEX idx_guild_users_guild_id ON public.guild_users(guild_id);

-- Guild settings
CREATE TABLE public.guild_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE UNIQUE,
  minimum_hunts INTEGER NOT NULL DEFAULT 0,
  minimum_guild_fest_points INTEGER NOT NULL DEFAULT 0,
  minimum_dragon_arena_attendance INTEGER NOT NULL DEFAULT 0,
  warning_limit INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Members (in-game players, not app users)
CREATE TABLE public.members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  player_name TEXT NOT NULL,
  rank TEXT,
  join_date DATE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT members_guild_name_unique UNIQUE (guild_id, player_name)
);

CREATE INDEX idx_members_guild_id ON public.members(guild_id);

-- Weekly stats
CREATE TABLE public.weekly_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  might BIGINT NOT NULL DEFAULT 0,
  kills BIGINT NOT NULL DEFAULT 0,
  destroyed_might BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT weekly_stats_unique UNIQUE (guild_id, member_id, week_start)
);

CREATE INDEX idx_weekly_stats_guild_week ON public.weekly_stats(guild_id, week_start);

-- Monster hunts
CREATE TABLE public.monster_hunts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  hunt_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT monster_hunts_unique UNIQUE (guild_id, member_id, week_start)
);

CREATE INDEX idx_monster_hunts_guild_week ON public.monster_hunts(guild_id, week_start);

-- Guild fest
CREATE TABLE public.guild_fest (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT guild_fest_unique UNIQUE (guild_id, member_id, week_start)
);

CREATE INDEX idx_guild_fest_guild_week ON public.guild_fest(guild_id, week_start);

-- Dragon arena
CREATE TABLE public.dragon_arena (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  participated BOOLEAN NOT NULL DEFAULT FALSE,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT dragon_arena_unique UNIQUE (guild_id, member_id, week_start)
);

CREATE INDEX idx_dragon_arena_guild_week ON public.dragon_arena(guild_id, week_start);

-- KvK
CREATE TABLE public.kvk (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  kills BIGINT NOT NULL DEFAULT 0,
  destroyed_might BIGINT NOT NULL DEFAULT 0,
  participated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT kvk_unique UNIQUE (guild_id, member_id, week_start)
);

CREATE INDEX idx_kvk_guild_week ON public.kvk(guild_id, week_start);

-- Warnings
CREATE TABLE public.warnings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  issued_by UUID NOT NULL REFERENCES public.users(id),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_warnings_guild_member ON public.warnings(guild_id, member_id);

-- Badges
CREATE TABLE public.badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  badge_name TEXT NOT NULL,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_badges_guild_member ON public.badges(guild_id, member_id);

-- Uploads
CREATE TABLE public.uploads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES public.users(id),
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_uploads_guild_id ON public.uploads(guild_id);

-- Recruitment tracker
CREATE TABLE public.recruitment (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guild_id UUID NOT NULL REFERENCES public.guilds(id) ON DELETE CASCADE,
  applicant_name TEXT NOT NULL,
  might BIGINT,
  kills BIGINT,
  notes TEXT,
  status recruitment_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recruitment_guild_id ON public.recruitment(guild_id);

-- Auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-create guild settings when guild is created
CREATE OR REPLACE FUNCTION public.handle_new_guild()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.guild_settings (guild_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_guild_created
  AFTER INSERT ON public.guilds
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_guild();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guilds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monster_hunts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guild_fest ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dragon_arena ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kvk ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment ENABLE ROW LEVEL SECURITY;

-- Helper: check platform admin
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(
    (SELECT is_platform_admin FROM public.users WHERE id = auth.uid()),
    FALSE
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: check guild membership
CREATE OR REPLACE FUNCTION public.is_guild_member(p_guild_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.guild_users
    WHERE guild_id = p_guild_id AND user_id = auth.uid()
  ) OR public.is_platform_admin();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: get guild role
CREATE OR REPLACE FUNCTION public.get_guild_role(p_guild_id UUID)
RETURNS guild_role AS $$
  SELECT role FROM public.guild_users
  WHERE guild_id = p_guild_id AND user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: check officer or leader
CREATE OR REPLACE FUNCTION public.is_guild_officer_or_leader(p_guild_id UUID)
RETURNS BOOLEAN AS $$
  SELECT public.is_platform_admin() OR EXISTS (
    SELECT 1 FROM public.guild_users
    WHERE guild_id = p_guild_id
      AND user_id = auth.uid()
      AND role IN ('guild_leader', 'officer')
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: check guild leader
CREATE OR REPLACE FUNCTION public.is_guild_leader(p_guild_id UUID)
RETURNS BOOLEAN AS $$
  SELECT public.is_platform_admin() OR EXISTS (
    SELECT 1 FROM public.guild_users
    WHERE guild_id = p_guild_id
      AND user_id = auth.uid()
      AND role = 'guild_leader'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- USERS policies
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  USING (id = auth.uid() OR public.is_platform_admin());

CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (id = auth.uid());

-- GUILDS policies
CREATE POLICY "Members can view their guilds"
  ON public.guilds FOR SELECT
  USING (public.is_guild_member(id));

CREATE POLICY "Leaders can create guilds"
  ON public.guilds FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Leaders can update their guilds"
  ON public.guilds FOR UPDATE
  USING (public.is_guild_leader(id));

CREATE POLICY "Leaders can delete their guilds"
  ON public.guilds FOR DELETE
  USING (public.is_guild_leader(id));

CREATE POLICY "Platform admin can view all guilds"
  ON public.guilds FOR SELECT
  USING (public.is_platform_admin());

-- GUILD_USERS policies
CREATE POLICY "Members can view guild membership"
  ON public.guild_users FOR SELECT
  USING (public.is_guild_member(guild_id));

CREATE POLICY "Leaders can manage guild membership"
  ON public.guild_users FOR INSERT
  WITH CHECK (public.is_guild_leader(guild_id) OR (
    -- Allow creator to add themselves as leader on new guild
    user_id = auth.uid() AND role = 'guild_leader'
  ));

CREATE POLICY "Leaders can update guild membership"
  ON public.guild_users FOR UPDATE
  USING (public.is_guild_leader(guild_id));

CREATE POLICY "Leaders can remove guild membership"
  ON public.guild_users FOR DELETE
  USING (public.is_guild_leader(guild_id) OR user_id = auth.uid());

-- GUILD_SETTINGS policies
CREATE POLICY "Members can view guild settings"
  ON public.guild_settings FOR SELECT
  USING (public.is_guild_member(guild_id));

CREATE POLICY "Leaders can update guild settings"
  ON public.guild_settings FOR UPDATE
  USING (public.is_guild_leader(guild_id));

-- Generic guild-owned table policies (members, stats, etc.)
-- MEMBERS
CREATE POLICY "Members can view guild members"
  ON public.members FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can manage guild members"
  ON public.members FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Officers can update guild members"
  ON public.members FOR UPDATE USING (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Leaders can delete guild members"
  ON public.members FOR DELETE USING (public.is_guild_leader(guild_id));

-- WEEKLY_STATS
CREATE POLICY "Members can view weekly stats"
  ON public.weekly_stats FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can insert weekly stats"
  ON public.weekly_stats FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Officers can update weekly stats"
  ON public.weekly_stats FOR UPDATE USING (public.is_guild_officer_or_leader(guild_id));

-- MONSTER_HUNTS
CREATE POLICY "Members can view monster hunts"
  ON public.monster_hunts FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can insert monster hunts"
  ON public.monster_hunts FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Officers can update monster hunts"
  ON public.monster_hunts FOR UPDATE USING (public.is_guild_officer_or_leader(guild_id));

-- GUILD_FEST
CREATE POLICY "Members can view guild fest"
  ON public.guild_fest FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can insert guild fest"
  ON public.guild_fest FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Officers can update guild fest"
  ON public.guild_fest FOR UPDATE USING (public.is_guild_officer_or_leader(guild_id));

-- DRAGON_ARENA
CREATE POLICY "Members can view dragon arena"
  ON public.dragon_arena FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can insert dragon arena"
  ON public.dragon_arena FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Officers can update dragon arena"
  ON public.dragon_arena FOR UPDATE USING (public.is_guild_officer_or_leader(guild_id));

-- KVK
CREATE POLICY "Members can view kvk"
  ON public.kvk FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can insert kvk"
  ON public.kvk FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Officers can update kvk"
  ON public.kvk FOR UPDATE USING (public.is_guild_officer_or_leader(guild_id));

-- WARNINGS
CREATE POLICY "Members can view warnings"
  ON public.warnings FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can issue warnings"
  ON public.warnings FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));

-- BADGES
CREATE POLICY "Members can view badges"
  ON public.badges FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can award badges"
  ON public.badges FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));

-- UPLOADS
CREATE POLICY "Members can view uploads"
  ON public.uploads FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can create uploads"
  ON public.uploads FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));

-- RECRUITMENT
CREATE POLICY "Members can view recruitment"
  ON public.recruitment FOR SELECT USING (public.is_guild_member(guild_id));
CREATE POLICY "Officers can manage recruitment"
  ON public.recruitment FOR INSERT WITH CHECK (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Officers can update recruitment"
  ON public.recruitment FOR UPDATE USING (public.is_guild_officer_or_leader(guild_id));
CREATE POLICY "Leaders can delete recruitment"
  ON public.recruitment FOR DELETE USING (public.is_guild_leader(guild_id));

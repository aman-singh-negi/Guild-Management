-- Auto-post weekly leaderboards to a Discord channel after uploads

ALTER TABLE public.guild_settings
  ADD COLUMN IF NOT EXISTS discord_report_channel_id TEXT,
  ADD COLUMN IF NOT EXISTS discord_auto_post_reports BOOLEAN NOT NULL DEFAULT FALSE;

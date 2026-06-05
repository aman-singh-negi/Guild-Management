# Guild Commander

Multi-guild Lords Mobile management and analytics platform.

## Tech Stack

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend:** Next.js Server Actions & Route Handlers
- **Database:** Supabase PostgreSQL with Row Level Security
- **Auth:** Supabase Auth (Discord OAuth only)
- **State:** Zustand (guild switcher)
- **Charts:** Recharts (Phase 4)
- **Excel:** xlsx (Phase 2)

## Getting Started

### 1. Clone and install

```bash
cd guild-commander
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Copy `.env.local.example` to `.env.local` and fill in your keys
3. Run migrations in order via the Supabase SQL Editor:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_discord_auth.sql`
   - `supabase/migrations/003_fix_guild_creation_rls.sql`

### 3. Configure Discord Auth

1. Supabase → **Authentication → Providers → Discord** → Enable
2. Add Discord Client ID and Secret from the [Discord Developer Portal](https://discord.com/developers/applications)
3. Supabase → **Authentication → URL Configuration**:
   - **Site URL:** `https://lords-mobile-guild-manager.vercel.app`
   - **Redirect URLs:**
     - `https://lords-mobile-guild-manager.vercel.app/auth/callback`
     - `http://localhost:3000/auth/callback`
4. Vercel → **Environment Variables** → set `NEXT_PUBLIC_SITE_URL` to `https://lords-mobile-guild-manager.vercel.app`

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Architecture

### Multi-Tenancy

Every guild is isolated via `guild_users` membership. All guild-owned tables include `guild_id` and enforce RLS policies so users can only access data for guilds they belong to.

### Roles

| Role | Permissions |
|------|-------------|
| Platform Admin | View all guilds, platform settings |
| Guild Leader | Full guild management |
| Officer | Upload reports, manage members, view analytics |
| Member | View personal profile and stats |

### Feature Structure

```
src/features/
  auth/       — Login, register, password reset
  guilds/     — Multi-guild switcher, guild creation
  members/    — Phase 2
  uploads/    — Phase 2
  reports/    — Phase 3
  analytics/  — Phase 4
  settings/   — Phase 4+
```

## Development Phases

- [x] **Phase 1:** Auth, multi-guild architecture, database schema, RLS
- [x] **Phase 2:** Members management, upload center, Excel parsing
- [ ] **Phase 3:** Monster hunts, weekly stats, reports
- [ ] **Phase 4:** Analytics dashboard, charts, compliance
- [ ] **Phase 5:** Achievements, warnings, recruitment
- [ ] **Phase 6:** Discord export, final polish

## Deploy to Vercel

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables from `.env.local.example`
4. Deploy

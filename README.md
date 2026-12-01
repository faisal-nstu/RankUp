# RankUp 🏆

A bold, mobile-first win tracker and shared leaderboard for friends who play UNO and other tabletop/party games together. Built with a Swiss-brutalist golden-yellow & deep-black editorial design, peer majority approval for session logs, and Supabase PostgreSQL.

---

## 🌟 Key Features

1. **Invite-Only Username Authentication (No Email Required)**:
   - No public sign-up page and no Google OAuth setup required.
   - Super Admin is created once in Supabase, and friends join via a shareable invitation URL (`#/join/:code`) where they enter their **Name**, **Username**, and **Set Password**.
   - Supports optional pre-filled `?name=...&username=...` links and on-demand invite code rotation (`↻`).

2. **App-Wide Players & Multi-Game Leaderboard**:
   - Players join the app once and can participate in any game (`UNO`, `DART`, `29`, etc.).
   - **Leaderboard**:
     - Filter by **`ALL`** games combined or any individual game box.
     - Toggle **`[ # | % ]`** at the top right between total wins (`#`) and win percentage (`%`).
     - Clean rows with player name on the left and score on the right.

3. **Box-Based Session Recording**:
   - Tap-to-select **Game** boxes and **Player** boxes (no dropdowns).
   - Real-time win count inputs (`-` / number / `+`) appear as soon as players are selected.
   - Automatic total match calculation and duplicate-date warnings.

4. **Strict Peer Approval Workflow**:
   - Every new session starts as **`pending`** — pending and rejected sessions never affect leaderboard totals.
   - Only session participants can vote, and the submitter **cannot** vote on their own submission.
   - Approval or rejection requires a strict **> 50% majority** of eligible voters, enforced in PostgreSQL RPCs (`cast_session_vote`).
   - Full **Session History** and **Audit Logs** (`audit_logs`).

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router (`HashRouter`)
- **Typography**: Space Grotesk & Archivo
- **Backend**: Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS), PostgreSQL RPC functions
- **Hosting**: GitHub Pages via GitHub Actions

---

## 🚀 Supabase Setup

### 1. Create a Supabase Project
1. Create a project at [Supabase](https://supabase.com/).
2. In **Project Settings ➔ API Keys**, copy your:
   - **Project URL**
   - **Publishable key** (`pk_...`) — or legacy `anon` public key.

### 2. Run Database Migrations
In **Supabase Dashboard ➔ SQL Editor**, run these migration files **in order**:
1. [`supabase/migrations/20261130000000_init_schema.sql`](supabase/migrations/20261130000000_init_schema.sql)
2. [`supabase/migrations/20261201000000_grant_permissions.sql`](supabase/migrations/20261201000000_grant_permissions.sql)
3. [`supabase/migrations/20261201010000_app_wide_players.sql`](supabase/migrations/20261201010000_app_wide_players.sql)
4. [`supabase/migrations/20261201020000_drop_groups_use_games.sql`](supabase/migrations/20261201020000_drop_groups_use_games.sql)

### 3. Configure Email Auth & Create Super Admin
Follow [`supabase/setup_super_admin.sql`](supabase/setup_super_admin.sql):
1. **Create Super Admin user**:
   - Go to **Authentication ➔ Users ➔ Add user ➔ Create new user**.
   - **Email**: `<your-username>@unoleague.local` (e.g., `faisal@unoleague.local`).
   - **Password**: choose your password.
   - Check **Auto Confirm User** ➔ **Create user**.
2. **Disable Email Confirmation** (so invited friends can set their password and join immediately):
   - Go to **Authentication ➔ Providers ➔ Email**.
   - Toggle **OFF** **"Confirm email"** ➔ **Save**.
3. *(Optional)* Run [`supabase/setup_super_admin.sql`](supabase/setup_super_admin.sql) in the SQL Editor to set your Display Name and seed `UNO`, `DART`, and `29` in `public.games`.

---

## 💻 Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure `.env`**:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   *(If `.env` is left empty, the app runs in local mock mode using `localStorage` with instant role-switching for testing.)*

3. **Start dev server**:
   ```bash
   npm run dev
   ```

4. **Production build**:
   ```bash
   npm run build
   ```

---

## 🌐 GitHub Pages Deployment

The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) deploys automatically on push to `main`:
1. In GitHub repo **Settings ➔ Pages ➔ Source**, select **GitHub Actions**.
2. In **Settings ➔ Secrets and variables ➔ Actions**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY` if you update the workflow env)
3. Push to `main` to deploy.

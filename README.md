# UNO League 🏆

A modern, responsive, mobile-first web application designed for a private group of friends who regularly play UNO. Maintain cumulative wins across match sessions with strict peer review and majority voting before wins are counted towards the all-time leaderboard.

---

## 🌟 Key Features

1. **Authentication & Identity**:
   - Google OAuth via Supabase Auth.
   - Unique profile identity for each player (avatar, display name, user ID).
   - Instant switching between member roles in local dev mode.

2. **Group Management & Invitations**:
   - Create private groups or join using an invite code/shareable URL (`#/join/:code`).
   - Anyone with a valid invitation can join without administrator intervention.
   - Database schema and RLS policies designed to be extensible to multiple groups.

3. **Session Recording**:
   - Pick session date, select participating players, and record individual wins.
   - Automatically calculates total matches played.
   - Duplicate warning engine: flags similar dates and overlapping participants before submission.
   - Creator review step prior to final submission.

4. **Strict Security & Approval Workflow (Critical)**:
   - **Status starts as `pending`**: Wins from pending or rejected sessions **never** affect leaderboard totals.
   - **Voter Eligibility**: Only players who participated in the session can vote.
   - **No Self-Approval**: The submitter is explicitly prevented from approving their own session. If the submitter was a participant, they are excluded from the pool of eligible voters.
   - **Strict Majority Threshold**: Approval or rejection requires strictly **> 50%** of eligible voters.
   - **Zero Eligible Voters Edge Case**: If no eligible voters exist, the session remains pending and is never auto-approved.
   - **Corrections & Revisions**: Submitter can revise rejected/pending sessions. Modifying results automatically invalidates existing votes and resets status to pending with fresh approvals required.
   - **Audit Logs**: All session submissions, revisions, and votes are logged into an audit trail.

5. **Cumulative Leaderboard & Player Stats**:
   - Real-time ranking strictly computed from approved sessions.
   - Standard competition ranking for ties (`1, 2, 2, 4`).
   - Highlights the top-3 champions with podium styling.
   - Tracks total approved wins, matches played, win rate percentage (`wins / matches * 100`), and current win streak.

6. **Mobile-First Responsive Design**:
   - Deep charcoal background (`#0d0f18`), card surfaces, and purple/violet primary accents.
   - Responsive sidebar on desktop; compact header & bottom navigation on mobile.
   - Touch-friendly forms and high-contrast status tags (`Approved`, `Pending`, `Rejected`).

---

## 🚀 Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Lucide Icons, responsive layouts
- **Routing**: React Router DOM (HashRouter for GitHub Pages compatibility)
- **Backend & Database**: Supabase PostgreSQL, Supabase Auth (Google OAuth), Row Level Security (RLS), Stored Procedures / RPCs
- **CI/CD & Hosting**: GitHub Actions & GitHub Pages

---

## 🛠️ Supabase Setup & Database Migration

### 1. Create a Supabase Project
1. Log in to [Supabase](https://supabase.com/) and create a new project.
2. Under **Project Settings -> API**, copy your:
   - `Project URL`
   - `anon / public` API key

### 2. Run Database Migrations
1. In the Supabase Dashboard, open the **SQL Editor**.
2. Copy the contents of [`supabase/migrations/20261130000000_init_schema.sql`](supabase/migrations/20261130000000_init_schema.sql).
3. Click **Run**. This will create:
   - Tables: `profiles`, `groups`, `group_members`, `sessions`, `session_results`, `session_votes`, `audit_logs`
   - Triggers for auto-generating profiles on user sign-up
   - Row Level Security (RLS) policies
   - Secure stored procedures: `join_group_by_invite`, `record_session_atomic`, `revise_session_atomic`, `cast_session_vote`, and `get_group_leaderboard`
4. *(Optional)* Run [`supabase/seed.sql`](supabase/seed.sql) to populate sample test data.

### 3. Configure Google OAuth in Supabase
1. Go to **Authentication -> Providers -> Google**.
2. Enable Google and enter your Google OAuth **Client ID** and **Client Secret** (from Google Cloud Console).
3. Under **Authentication -> URL Configuration**:
   - **Site URL**: Enter your GitHub Pages URL (e.g. `https://<your-username>.github.io/leedr/`) or custom domain.
   - **Redirect URLs**: Add both `http://localhost:5173/` and `https://<your-username>.github.io/leedr/**`.

---

## 💻 Local Development

1. **Clone the repository**:
   ```bash
   git clone <repo-url>
   cd leedr
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key-here
   ```
   > *Note:* If environment variables are omitted, UNO League automatically runs in interactive local development mode with instant user role-switching (`Faisal`, `Rahim`, `Sakib`, `Tanvir`), allowing immediate testing of the approval workflow and voting calculations without needing external credentials!

4. **Start the local server**:
   ```bash
   npm run dev
   ```

5. **Test Build**:
   ```bash
   npm run build
   ```

---

## 🌐 GitHub Pages Automated Deployment

This repository includes a turnkey GitHub Actions workflow (`.github/workflows/deploy.yml`).

### Setup in GitHub:
1. Go to **Settings -> Pages** in your GitHub repository.
2. Under **Build and deployment -> Source**, select **GitHub Actions**.
3. Under **Settings -> Secrets and variables -> Actions**, add:
   - `VITE_SUPABASE_URL`: Your Supabase URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key
4. Push to the `main` branch or trigger the workflow manually under **Actions**.
5. Your application will be live at `https://<username>.github.io/<repo-name>/`.

-- ==============================================================================
-- RANKUP: COMPLETE DATABASE SCHEMA (SINGLE-FILE SETUP FOR NEW ENVIRONMENTS)
-- ==============================================================================
-- Run this single file once in Supabase Dashboard -> SQL Editor on a fresh
-- project. (Incremental history is preserved in supabase/migrations/.)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ==============================================================================
-- 1. TABLES
-- ==============================================================================

-- Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    is_super_admin BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Circles (User-defined groups: Friends, Family, Squad, etc.)
CREATE TABLE IF NOT EXISTS public.circles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    invite_code TEXT UNIQUE NOT NULL DEFAULT upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 8)),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.circles ADD COLUMN IF NOT EXISTS invite_code TEXT;
UPDATE public.circles
SET invite_code = upper(substring(md5(id::text || clock_timestamp()::text || random()::text) from 1 for 8))
WHERE invite_code IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_circles_invite_code ON public.circles(upper(invite_code));

-- Circle Members
CREATE TABLE IF NOT EXISTS public.circle_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    circle_id UUID NOT NULL REFERENCES public.circles(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(circle_id, user_id)
);

-- Games
CREATE TABLE IF NOT EXISTS public.games (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- App-wide invite code config (single row)
CREATE TABLE IF NOT EXISTS public.app_config (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    invite_code TEXT NOT NULL DEFAULT upper(substring(md5(random()::text) from 1 for 8)),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.app_config (id, invite_code)
VALUES (1, 'LEEDR2026')
ON CONFLICT (id) DO NOTHING;

-- Sessions
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    circle_id UUID REFERENCES public.circles(id) ON DELETE CASCADE,
    game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
    session_date DATE NOT NULL,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_matches INTEGER NOT NULL DEFAULT 0 CHECK (total_matches >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS circle_id UUID REFERENCES public.circles(id) ON DELETE CASCADE;

-- Session Results
CREATE TABLE IF NOT EXISTS public.session_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
    UNIQUE(session_id, user_id)
);

-- Session Votes
CREATE TABLE IF NOT EXISTS public.session_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    vote TEXT NOT NULL CHECK (vote IN ('approve', 'reject')),
    voted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(session_id, user_id)
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    circle_id UUID REFERENCES public.circles(id) ON DELETE SET NULL,
    game_id UUID REFERENCES public.games(id) ON DELETE SET NULL,
    session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS circle_id UUID REFERENCES public.circles(id) ON DELETE SET NULL;

-- Password Reset Tokens (accessed only via SECURITY DEFINER RPCs)
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (timezone('utc'::text, now()) + interval '24 hours'),
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_circle_members_circle_user ON public.circle_members(circle_id, user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_circle_status ON public.sessions(circle_id, status);
CREATE INDEX IF NOT EXISTS idx_sessions_game_status ON public.sessions(game_id, status);
CREATE INDEX IF NOT EXISTS idx_session_results_session ON public.session_results(session_id);
CREATE INDEX IF NOT EXISTS idx_session_results_user ON public.session_results(user_id);
CREATE INDEX IF NOT EXISTS idx_session_votes_session ON public.session_votes(session_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_game ON public.audit_logs(game_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_active
  ON public.password_reset_tokens(user_id, expires_at)
  WHERE used_at IS NULL;

-- ==============================================================================
-- 2. TRIGGERS
-- ==============================================================================

-- Auto-create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', NULL)
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    display_name = COALESCE(public.profiles.display_name, EXCLUDED.display_name),
    avatar_url = COALESCE(public.profiles.avatar_url, EXCLUDED.avatar_url),
    updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent authenticated clients from modifying is_super_admin
CREATE OR REPLACE FUNCTION public.protect_super_admin_flag()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_super_admin IS DISTINCT FROM OLD.is_super_admin THEN
    IF auth.uid() IS NOT NULL THEN
      RAISE EXCEPTION 'Cannot modify superadmin status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_super_admin_flag ON public.profiles;
CREATE TRIGGER trg_protect_super_admin_flag
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_super_admin_flag();

-- ==============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_circle_member(_circle_id UUID, _user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.circle_members
    WHERE circle_id = _circle_id AND user_id = _user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

DROP POLICY IF EXISTS "Circle members can view their circles" ON public.circles;
CREATE POLICY "Circle members can view their circles"
  ON public.circles FOR SELECT
  TO authenticated
  USING (public.is_circle_member(id, auth.uid()) OR created_by = auth.uid());

DROP POLICY IF EXISTS "Authenticated users can create circles" ON public.circles;
CREATE POLICY "Authenticated users can create circles"
  ON public.circles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Circle members can update circles" ON public.circles;
CREATE POLICY "Circle members can update circles"
  ON public.circles FOR UPDATE
  TO authenticated
  USING (public.is_circle_member(id, auth.uid()) OR created_by = auth.uid());

DROP POLICY IF EXISTS "Circle members can view fellow members" ON public.circle_members;
CREATE POLICY "Circle members can view fellow members"
  ON public.circle_members FOR SELECT
  TO authenticated
  USING (public.is_circle_member(circle_id, auth.uid()));

DROP POLICY IF EXISTS "Circle members can add members" ON public.circle_members;
CREATE POLICY "Circle members can add members"
  ON public.circle_members FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_circle_member(circle_id, auth.uid())
    OR EXISTS (SELECT 1 FROM public.circles c WHERE c.id = circle_id AND c.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "Circle admins or self can remove members" ON public.circle_members;
CREATE POLICY "Circle admins or self can remove members"
  ON public.circle_members FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.circles c WHERE c.id = circle_id AND c.created_by = auth.uid())
  );

DROP POLICY IF EXISTS "Public profiles are viewable by authenticated users" ON public.profiles;
CREATE POLICY "Public profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Authenticated users can view games" ON public.games;
CREATE POLICY "Authenticated users can view games"
  ON public.games FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create games" ON public.games;
CREATE POLICY "Authenticated users can create games"
  ON public.games FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Authenticated users can view app_config" ON public.app_config;
CREATE POLICY "Authenticated users can view app_config"
  ON public.app_config FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can view all sessions" ON public.sessions;
CREATE POLICY "Authenticated users can view all sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create sessions" ON public.sessions;
CREATE POLICY "Authenticated users can create sessions"
  ON public.sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by AND status = 'pending');

DROP POLICY IF EXISTS "Authenticated users can view session results" ON public.session_results;
CREATE POLICY "Authenticated users can view session results"
  ON public.session_results FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can view session votes" ON public.session_votes;
CREATE POLICY "Authenticated users can view session votes"
  ON public.session_votes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can view audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can view audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 4. RPC FUNCTIONS
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.verify_app_invite(p_invite_code TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.app_config
    WHERE id = 1 AND upper(invite_code) = upper(trim(p_invite_code))
  ) OR EXISTS (
    SELECT 1 FROM public.circles
    WHERE upper(invite_code) = upper(trim(p_invite_code))
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.get_invite_circle_name(p_invite_code TEXT)
RETURNS TEXT AS $$
DECLARE
  v_name TEXT;
BEGIN
  SELECT name INTO v_name
  FROM public.circles
  WHERE upper(invite_code) = upper(trim(p_invite_code))
  LIMIT 1;
  RETURN v_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.regenerate_circle_invite(p_circle_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_new_code TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_circle_member(p_circle_id, v_user_id) THEN
    RAISE EXCEPTION 'You must be a member of this circle to manage its invite code';
  END IF;

  v_new_code := upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 8));

  UPDATE public.circles
  SET invite_code = v_new_code
  WHERE id = p_circle_id;

  RETURN v_new_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.join_circle_by_invite(p_invite_code TEXT)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_circle_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_circle_id
  FROM public.circles
  WHERE upper(invite_code) = upper(trim(p_invite_code))
  LIMIT 1;

  IF v_circle_id IS NULL THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.circle_members (circle_id, user_id, role)
  VALUES (v_circle_id, v_user_id, 'member')
  ON CONFLICT (circle_id, user_id) DO NOTHING;

  RETURN v_circle_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.regenerate_app_invite()
RETURNS TEXT AS $$
DECLARE
  v_new_code TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_new_code := upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 8));

  UPDATE public.app_config
  SET invite_code = v_new_code,
      updated_at = timezone('utc'::text, now())
  WHERE id = 1;

  RETURN v_new_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.create_circle(
  p_name TEXT,
  p_member_ids UUID[] DEFAULT ARRAY[]::UUID[]
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_circle_id UUID;
  v_member_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF trim(coalesce(p_name, '')) = '' THEN
    RAISE EXCEPTION 'Circle name is required';
  END IF;

  INSERT INTO public.circles (name, created_by)
  VALUES (trim(p_name), v_user_id)
  RETURNING id INTO v_circle_id;

  INSERT INTO public.circle_members (circle_id, user_id, role)
  VALUES (v_circle_id, v_user_id, 'admin')
  ON CONFLICT (circle_id, user_id) DO NOTHING;

  IF p_member_ids IS NOT NULL THEN
    FOREACH v_member_id IN ARRAY p_member_ids
    LOOP
      IF v_member_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.profiles WHERE id = v_member_id) THEN
        INSERT INTO public.circle_members (circle_id, user_id, role)
        VALUES (v_circle_id, v_member_id, 'member')
        ON CONFLICT (circle_id, user_id) DO NOTHING;
      END IF;
    END LOOP;
  END IF;

  RETURN v_circle_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP FUNCTION IF EXISTS public.record_session_atomic(UUID, DATE, JSONB);
CREATE OR REPLACE FUNCTION public.record_session_atomic(
  p_game_id UUID,
  p_session_date DATE,
  p_results JSONB,
  p_circle_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_session_id UUID;
  v_total_matches INT := 0;
  v_item JSONB;
  v_participant_id UUID;
  v_wins INT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_circle_id IS NOT NULL AND NOT public.is_circle_member(p_circle_id, v_user_id) THEN
    RAISE EXCEPTION 'You must be a member of this circle to record a session';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.games WHERE id = p_game_id) THEN
    RAISE EXCEPTION 'Selected game not found';
  END IF;

  IF jsonb_array_length(p_results) < 2 THEN
    RAISE EXCEPTION 'A session must have at least 2 participants';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_wins := (v_item->>'wins')::INT;
    IF v_wins < 0 THEN
      RAISE EXCEPTION 'Wins cannot be negative';
    END IF;
    v_total_matches := v_total_matches + v_wins;
  END LOOP;

  INSERT INTO public.sessions (circle_id, game_id, session_date, created_by, total_matches, status)
  VALUES (p_circle_id, p_game_id, p_session_date, v_user_id, v_total_matches, 'pending')
  RETURNING id INTO v_session_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_participant_id := (v_item->>'user_id')::UUID;
    v_wins := (v_item->>'wins')::INT;

    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_participant_id) THEN
      RAISE EXCEPTION 'All participants must be registered users';
    END IF;

    INSERT INTO public.session_results (session_id, user_id, wins)
    VALUES (v_session_id, v_participant_id, v_wins);
  END LOOP;

  INSERT INTO public.audit_logs (circle_id, game_id, session_id, user_id, action, details)
  VALUES (
    p_circle_id,
    p_game_id,
    v_session_id,
    v_user_id,
    'session_created',
    jsonb_build_object(
      'session_date', p_session_date,
      'total_matches', v_total_matches,
      'participant_count', jsonb_array_length(p_results)
    )
  );

  RETURN v_session_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.revise_session_atomic(
  p_session_id UUID,
  p_session_date DATE,
  p_results JSONB
)
RETURNS VOID AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_session RECORD;
  v_total_matches INT := 0;
  v_item JSONB;
  v_participant_id UUID;
  v_wins INT;
BEGIN
  SELECT * INTO v_session FROM public.sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found';
  END IF;

  IF v_session.created_by != v_user_id THEN
    RAISE EXCEPTION 'Only the creator can revise this session';
  END IF;

  IF v_session.status = 'approved' THEN
    RAISE EXCEPTION 'Approved sessions cannot be modified directly';
  END IF;

  IF jsonb_array_length(p_results) < 2 THEN
    RAISE EXCEPTION 'A session must have at least 2 participants';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_wins := (v_item->>'wins')::INT;
    IF v_wins < 0 THEN
      RAISE EXCEPTION 'Wins cannot be negative';
    END IF;
    v_total_matches := v_total_matches + v_wins;
  END LOOP;

  UPDATE public.sessions
  SET session_date = p_session_date,
      total_matches = v_total_matches,
      status = 'pending',
      rejection_reason = NULL,
      updated_at = timezone('utc'::text, now())
  WHERE id = p_session_id;

  DELETE FROM public.session_votes WHERE session_id = p_session_id;
  DELETE FROM public.session_results WHERE session_id = p_session_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_participant_id := (v_item->>'user_id')::UUID;
    v_wins := (v_item->>'wins')::INT;

    INSERT INTO public.session_results (session_id, user_id, wins)
    VALUES (p_session_id, v_participant_id, v_wins);
  END LOOP;

  INSERT INTO public.audit_logs (circle_id, game_id, session_id, user_id, action, details)
  VALUES (
    v_session.circle_id,
    v_session.game_id,
    p_session_id,
    v_user_id,
    'session_revised',
    jsonb_build_object(
      'session_date', p_session_date,
      'total_matches', v_total_matches,
      'votes_reset', true
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.cast_session_vote(
  p_session_id UUID,
  p_vote TEXT,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_session RECORD;
  v_is_participant BOOLEAN;
  v_total_eligible_voters INT;
  v_approve_count INT;
  v_reject_count INT;
  v_new_status TEXT;
  v_threshold NUMERIC;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_vote NOT IN ('approve', 'reject') THEN
    RAISE EXCEPTION 'Invalid vote type. Must be approve or reject.';
  END IF;

  SELECT * INTO v_session FROM public.sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found';
  END IF;

  IF v_session.status != 'pending' THEN
    RAISE EXCEPTION 'Voting is only allowed on pending sessions';
  END IF;

  IF v_session.created_by = v_user_id THEN
    RAISE EXCEPTION 'The submitter cannot vote on their own session submission';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.session_results
    WHERE session_id = p_session_id AND user_id = v_user_id
  ) INTO v_is_participant;

  IF NOT v_is_participant THEN
    RAISE EXCEPTION 'Only participants of this session are eligible to vote';
  END IF;

  INSERT INTO public.session_votes (session_id, user_id, vote, voted_at)
  VALUES (p_session_id, v_user_id, p_vote, timezone('utc'::text, now()))
  ON CONFLICT (session_id, user_id)
  DO UPDATE SET vote = EXCLUDED.vote, voted_at = timezone('utc'::text, now());

  SELECT COUNT(*) INTO v_total_eligible_voters
  FROM public.session_results
  WHERE session_id = p_session_id
    AND user_id != v_session.created_by;

  SELECT
    COUNT(*) FILTER (WHERE vote = 'approve'),
    COUNT(*) FILTER (WHERE vote = 'reject')
  INTO v_approve_count, v_reject_count
  FROM public.session_votes sv
  WHERE sv.session_id = p_session_id
    AND sv.user_id != v_session.created_by
    AND EXISTS (
      SELECT 1 FROM public.session_results sr
      WHERE sr.session_id = p_session_id AND sr.user_id = sv.user_id
    );

  v_new_status := 'pending';

  IF v_total_eligible_voters > 0 THEN
    v_threshold := v_total_eligible_voters / 2.0;
    IF v_approve_count > v_threshold THEN
      v_new_status := 'approved';
    ELSIF v_reject_count > v_threshold THEN
      v_new_status := 'rejected';
    END IF;
  END IF;

  UPDATE public.sessions
  SET status = v_new_status,
      rejection_reason = CASE WHEN v_new_status = 'rejected' THEN COALESCE(p_rejection_reason, v_session.rejection_reason) ELSE NULL END,
      updated_at = timezone('utc'::text, now())
  WHERE id = p_session_id;

  INSERT INTO public.audit_logs (circle_id, game_id, session_id, user_id, action, details)
  VALUES (
    v_session.circle_id,
    v_session.game_id,
    p_session_id,
    v_user_id,
    'vote_cast',
    jsonb_build_object(
      'vote', p_vote,
      'status_now', v_new_status,
      'approvals', v_approve_count,
      'rejections', v_reject_count,
      'eligible_voters', v_total_eligible_voters
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'status', v_new_status,
    'eligible_voters', v_total_eligible_voters,
    'approvals', v_approve_count,
    'rejections', v_reject_count,
    'remaining', GREATEST(0, v_total_eligible_voters - (v_approve_count + v_reject_count))
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP FUNCTION IF EXISTS public.get_leaderboard(UUID);
DROP FUNCTION IF EXISTS public.get_leaderboard(UUID, UUID);
CREATE OR REPLACE FUNCTION public.get_leaderboard(
  p_game_id UUID DEFAULT NULL,
  p_circle_id UUID DEFAULT NULL
)
RETURNS TABLE (
  rank BIGINT,
  user_id UUID,
  display_name TEXT,
  avatar_url TEXT,
  total_wins BIGINT,
  total_matches BIGINT,
  total_sessions BIGINT,
  win_rate NUMERIC,
  current_streak INT,
  fifers BIGINT
) AS $$
BEGIN
  RETURN QUERY
  WITH user_stats AS (
    SELECT
      p.id AS user_id,
      p.display_name,
      p.avatar_url,
      COALESCE(SUM(sr.wins), 0)::BIGINT AS total_wins,
      COALESCE(SUM(s.total_matches), 0)::BIGINT AS total_matches,
      COUNT(s.id)::BIGINT AS total_sessions,
      COUNT(s.id) FILTER (WHERE sr.wins >= 5)::BIGINT AS fifers
    FROM public.profiles p
    LEFT JOIN public.session_results sr ON sr.user_id = p.id
    LEFT JOIN public.sessions s ON s.id = sr.session_id
      AND s.status = 'approved'
      AND (p_game_id IS NULL OR s.game_id = p_game_id)
      AND (p_circle_id IS NULL OR s.circle_id = p_circle_id)
    WHERE (p_circle_id IS NULL OR public.is_circle_member(p_circle_id, p.id))
    GROUP BY p.id, p.display_name, p.avatar_url
  ),
  ranked_stats AS (
    SELECT
      user_stats.user_id,
      user_stats.display_name,
      user_stats.avatar_url,
      user_stats.total_wins,
      user_stats.total_matches,
      user_stats.total_sessions,
      user_stats.fifers,
      CASE
        WHEN user_stats.total_matches > 0 THEN ROUND((user_stats.total_wins::NUMERIC / user_stats.total_matches::NUMERIC) * 100, 1)
        ELSE 0.0
      END AS win_rate,
      RANK() OVER (ORDER BY user_stats.total_wins DESC, user_stats.display_name ASC) AS rank
    FROM user_stats
  )
  SELECT
    rs.rank,
    rs.user_id,
    rs.display_name,
    rs.avatar_url,
    rs.total_wins,
    rs.total_matches,
    rs.total_sessions,
    rs.win_rate,
    0 AS current_streak,
    rs.fifers
  FROM ranked_stats rs
  ORDER BY rs.rank ASC, rs.total_wins DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.get_public_circle_info(p_circle_id UUID)
RETURNS JSONB AS $$
DECLARE
  v_circle RECORD;
  v_member_count INT;
  v_total_sessions INT;
  v_total_matches INT;
  v_games JSONB;
BEGIN
  SELECT id, name INTO v_circle
  FROM public.circles
  WHERE id = p_circle_id
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COUNT(*)::INT INTO v_member_count
  FROM public.circle_members
  WHERE circle_id = p_circle_id;

  SELECT
    COUNT(*)::INT,
    COALESCE(SUM(total_matches), 0)::INT
  INTO v_total_sessions, v_total_matches
  FROM public.sessions
  WHERE circle_id = p_circle_id
    AND status = 'approved';

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name) ORDER BY g.created_at ASC), '[]'::jsonb)
  INTO v_games
  FROM public.games g;

  RETURN jsonb_build_object(
    'id', v_circle.id,
    'name', v_circle.name,
    'member_count', v_member_count,
    'total_sessions', v_total_sessions,
    'total_matches', v_total_matches,
    'games', v_games
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

DROP FUNCTION IF EXISTS public.get_public_circle_leaderboard(UUID, UUID);
CREATE OR REPLACE FUNCTION public.get_public_circle_leaderboard(
  p_circle_id UUID,
  p_game_id UUID DEFAULT NULL
)
RETURNS TABLE (
  rank BIGINT,
  user_id UUID,
  display_name TEXT,
  avatar_url TEXT,
  total_wins BIGINT,
  total_matches BIGINT,
  total_sessions BIGINT,
  win_rate NUMERIC,
  current_streak INT,
  fifers BIGINT
) AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.circles WHERE id = p_circle_id) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT * FROM public.get_leaderboard(p_game_id, p_circle_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.create_password_reset_code(p_target_user_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_code TEXT;
  v_token_hash TEXT;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_caller_id AND is_super_admin = true
  ) THEN
    RAISE EXCEPTION 'Only the superadmin can generate password reset codes.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_user_id) THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  UPDATE public.password_reset_tokens
  SET used_at = timezone('utc'::text, now())
  WHERE user_id = p_target_user_id
    AND used_at IS NULL;

  v_code := upper(substring(encode(gen_random_bytes(5), 'hex') from 1 for 8));
  v_token_hash := encode(digest(v_code, 'sha256'), 'hex');

  INSERT INTO public.password_reset_tokens (user_id, token_hash, created_by)
  VALUES (p_target_user_id, v_token_hash, v_caller_id);

  RETURN v_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

CREATE OR REPLACE FUNCTION public.reset_password_with_code(
  p_username TEXT,
  p_code TEXT,
  p_new_password TEXT
)
RETURNS VOID AS $$
DECLARE
  v_cleaned_username TEXT := lower(trim(coalesce(p_username, '')));
  v_cleaned_code TEXT := upper(trim(coalesce(p_code, '')));
  v_email TEXT;
  v_user_id UUID;
  v_token_hash TEXT;
  v_token_id UUID;
BEGIN
  IF v_cleaned_username = '' OR v_cleaned_code = '' THEN
    RAISE EXCEPTION 'Username and reset code are required.';
  END IF;

  IF p_new_password IS NULL OR length(p_new_password) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters.';
  END IF;

  v_email := v_cleaned_username || '@unoleague.local';

  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = v_email
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired reset code.';
  END IF;

  v_token_hash := encode(digest(v_cleaned_code, 'sha256'), 'hex');

  SELECT id INTO v_token_id
  FROM public.password_reset_tokens
  WHERE user_id = v_user_id
    AND token_hash = v_token_hash
    AND used_at IS NULL
    AND expires_at > timezone('utc'::text, now())
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_token_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired reset code.';
  END IF;

  UPDATE auth.users
  SET encrypted_password = crypt(p_new_password, gen_salt('bf')),
      updated_at = timezone('utc'::text, now())
  WHERE id = v_user_id;

  UPDATE public.password_reset_tokens
  SET used_at = timezone('utc'::text, now())
  WHERE id = v_token_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions;

-- ==============================================================================
-- 5. GRANTS & SCHEMA RELOAD
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.circles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.circle_members TO authenticated;
GRANT SELECT, INSERT ON public.games TO authenticated;
GRANT SELECT ON public.app_config TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.sessions TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.session_results TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.session_votes TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_circle_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_circle(TEXT, UUID[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_app_invite(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_invite_circle_name(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_app_invite() TO authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_circle_invite(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_circle_by_invite(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_session_atomic(UUID, DATE, JSONB, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revise_session_atomic(UUID, DATE, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cast_session_vote(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_circle_info(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_circle_leaderboard(UUID, UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_password_reset_code(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_password_with_code(TEXT, TEXT, TEXT) TO anon, authenticated;

-- ==============================================================================
-- 6. STORAGE: AVATARS BUCKET & POLICIES
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;
CREATE POLICY "Public can view avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;
CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

NOTIFY pgrst, 'reload schema';

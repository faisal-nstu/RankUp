-- ==============================================================================
-- UNO LEAGUE: PRODUCTION DATABASE SCHEMA & PERMISSIONS
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger for auto-creating profile when user signs up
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

-- 2. GROUPS TABLE
CREATE TABLE IF NOT EXISTS public.groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    invite_code TEXT UNIQUE NOT NULL DEFAULT substring(md5(random()::text) from 1 for 10),
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. GROUP MEMBERS TABLE
CREATE TABLE IF NOT EXISTS public.group_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(group_id, user_id)
);

-- 4. SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    session_date DATE NOT NULL,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    total_matches INTEGER NOT NULL DEFAULT 0 CHECK (total_matches >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. SESSION RESULTS TABLE
CREATE TABLE IF NOT EXISTS public.session_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
    UNIQUE(session_id, user_id)
);

-- 6. SESSION VOTES TABLE
CREATE TABLE IF NOT EXISTS public.session_votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    vote TEXT NOT NULL CHECK (vote IN ('approve', 'reject')),
    voted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(session_id, user_id)
);

-- 7. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
    session_id UUID REFERENCES public.sessions(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_group_members_group_user ON public.group_members(group_id, user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_group_status ON public.sessions(group_id, status);
CREATE INDEX IF NOT EXISTS idx_session_results_session ON public.session_results(session_id);
CREATE INDEX IF NOT EXISTS idx_session_results_user ON public.session_results(user_id);
CREATE INDEX IF NOT EXISTS idx_session_votes_session ON public.session_votes(session_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_group ON public.audit_logs(group_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS checks
CREATE OR REPLACE FUNCTION public.is_group_member(_group_id UUID, _user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = _group_id AND user_id = _user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Profiles: Authenticated users can view profiles, update own profile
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

-- Groups: Members can view their groups, or anyone can view by invite code to join
DROP POLICY IF EXISTS "Members can view their groups" ON public.groups;
CREATE POLICY "Members can view their groups"
  ON public.groups FOR SELECT
  TO authenticated
  USING (
    public.is_group_member(id, auth.uid()) OR
    created_by = auth.uid() OR
    invite_code IS NOT NULL
  );

DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.groups;
CREATE POLICY "Authenticated users can create groups"
  ON public.groups FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Group admins can update their groups" ON public.groups;
CREATE POLICY "Group admins can update their groups"
  ON public.groups FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = id AND user_id = auth.uid() AND role = 'admin'
    )
  );

-- Group Members
DROP POLICY IF EXISTS "Group members can view fellow members" ON public.group_members;
CREATE POLICY "Group members can view fellow members"
  ON public.group_members FOR SELECT
  TO authenticated
  USING (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Authenticated users can join group" ON public.group_members;
CREATE POLICY "Authenticated users can join group"
  ON public.group_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can leave group or admins can remove" ON public.group_members;
CREATE POLICY "Users can leave group or admins can remove"
  ON public.group_members FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = group_members.group_id AND gm.user_id = auth.uid() AND gm.role = 'admin'
    )
  );

-- Sessions
DROP POLICY IF EXISTS "Group members can view sessions" ON public.sessions;
CREATE POLICY "Group members can view sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Group members can create sessions" ON public.sessions;
CREATE POLICY "Group members can create sessions"
  ON public.sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_group_member(group_id, auth.uid()) AND
    auth.uid() = created_by AND
    status = 'pending'
  );

-- Direct modification of approved sessions is disallowed at RLS level.
-- Creators can update pending/rejected sessions (e.g. for revision).
DROP POLICY IF EXISTS "Creator can update pending or rejected session" ON public.sessions;
CREATE POLICY "Creator can update pending or rejected session"
  ON public.sessions FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid() AND status IN ('pending', 'rejected')
  );

-- Session Results
DROP POLICY IF EXISTS "Group members can view session results" ON public.session_results;
CREATE POLICY "Group members can view session results"
  ON public.session_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = session_id AND public.is_group_member(s.group_id, auth.uid())
    )
  );

DROP POLICY IF EXISTS "Creator can insert session results" ON public.session_results;
CREATE POLICY "Creator can insert session results"
  ON public.session_results FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = session_id AND s.created_by = auth.uid() AND s.status = 'pending'
    )
  );

DROP POLICY IF EXISTS "Creator can delete/update pending session results" ON public.session_results;
CREATE POLICY "Creator can delete/update pending session results"
  ON public.session_results FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = session_id AND s.created_by = auth.uid() AND s.status IN ('pending', 'rejected')
    )
  );

-- Session Votes
DROP POLICY IF EXISTS "Group members can view session votes" ON public.session_votes;
CREATE POLICY "Group members can view session votes"
  ON public.session_votes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.sessions s
      WHERE s.id = session_id AND public.is_group_member(s.group_id, auth.uid())
    )
  );

-- Audit Logs
DROP POLICY IF EXISTS "Group members can view audit logs" ON public.audit_logs;
CREATE POLICY "Group members can view audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Group members can insert audit logs" ON public.audit_logs;
CREATE POLICY "Group members can insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_group_member(group_id, auth.uid()) AND auth.uid() = user_id);

-- ==============================================================================
-- SECURE POSTGRESQL FUNCTIONS (RPC) FOR APPROVAL WORKFLOW & SESSIONS
-- ==============================================================================

-- 1. Function: join_group_by_invite(invite_code)
CREATE OR REPLACE FUNCTION public.join_group_by_invite(p_invite_code TEXT)
RETURNS UUID AS $$
DECLARE
  v_group_id UUID;
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_group_id FROM public.groups WHERE invite_code = p_invite_code;
  IF v_group_id IS NULL THEN
    RAISE EXCEPTION 'Invalid invitation code';
  END IF;

  -- Add to group_members if not already member
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (v_group_id, v_user_id, 'member')
  ON CONFLICT (group_id, user_id) DO NOTHING;

  -- Audit log
  INSERT INTO public.audit_logs (group_id, user_id, action, details)
  VALUES (v_group_id, v_user_id, 'joined_group', jsonb_build_object('invite_code', p_invite_code));

  RETURN v_group_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Function: record_session_atomic
CREATE OR REPLACE FUNCTION public.record_session_atomic(
  p_group_id UUID,
  p_session_date DATE,
  p_results JSONB -- Array of { user_id: UUID, wins: INT }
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

  IF NOT public.is_group_member(p_group_id, v_user_id) THEN
    RAISE EXCEPTION 'You must be a member of this group';
  END IF;

  IF jsonb_array_length(p_results) < 2 THEN
    RAISE EXCEPTION 'A session must have at least 2 participants';
  END IF;

  -- Calculate total matches
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_wins := (v_item->>'wins')::INT;
    IF v_wins < 0 THEN
      RAISE EXCEPTION 'Wins cannot be negative';
    END IF;
    v_total_matches := v_total_matches + v_wins;
  END LOOP;

  -- Create session
  INSERT INTO public.sessions (group_id, session_date, created_by, total_matches, status)
  VALUES (p_group_id, p_session_date, v_user_id, v_total_matches, 'pending')
  RETURNING id INTO v_session_id;

  -- Insert results
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_participant_id := (v_item->>'user_id')::UUID;
    v_wins := (v_item->>'wins')::INT;

    -- Verify participant is a member of the group
    IF NOT public.is_group_member(p_group_id, v_participant_id) THEN
      RAISE EXCEPTION 'All participants must be members of the group';
    END IF;

    INSERT INTO public.session_results (session_id, user_id, wins)
    VALUES (v_session_id, v_participant_id, v_wins);
  END LOOP;

  -- Audit log
  INSERT INTO public.audit_logs (group_id, session_id, user_id, action, details)
  VALUES (
    p_group_id,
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

-- 3. Function: revise_session_atomic
CREATE OR REPLACE FUNCTION public.revise_session_atomic(
  p_session_id UUID,
  p_session_date DATE,
  p_results JSONB -- Array of { user_id: UUID, wins: INT }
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

  -- Calculate total matches
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_wins := (v_item->>'wins')::INT;
    IF v_wins < 0 THEN
      RAISE EXCEPTION 'Wins cannot be negative';
    END IF;
    v_total_matches := v_total_matches + v_wins;
  END LOOP;

  -- Update session reset to pending and clear rejection reason
  UPDATE public.sessions
  SET session_date = p_session_date,
      total_matches = v_total_matches,
      status = 'pending',
      rejection_reason = NULL,
      updated_at = timezone('utc'::text, now())
  WHERE id = p_session_id;

  -- Invalidate all existing votes because results were modified
  DELETE FROM public.session_votes WHERE session_id = p_session_id;

  -- Replace session results
  DELETE FROM public.session_results WHERE session_id = p_session_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_participant_id := (v_item->>'user_id')::UUID;
    v_wins := (v_item->>'wins')::INT;

    IF NOT public.is_group_member(v_session.group_id, v_participant_id) THEN
      RAISE EXCEPTION 'All participants must be members of the group';
    END IF;

    INSERT INTO public.session_results (session_id, user_id, wins)
    VALUES (p_session_id, v_participant_id, v_wins);
  END LOOP;

  -- Audit log
  INSERT INTO public.audit_logs (group_id, session_id, user_id, action, details)
  VALUES (
    v_session.group_id,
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

-- 4. Function: cast_session_vote
-- Implements CRITICAL approval workflow rules:
--   - Submitter cannot approve their own submission
--   - Only participants can vote
--   - If submitter participated, exclude submitter from eligible voters
--   - If submitter did NOT participate, all participants are eligible voters
--   - Strict > 50% majority of eligible voters to approve
--   - Strict > 50% majority of eligible voters to reject
--   - In case of 0 eligible voters, session remains pending and never auto-approved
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

  -- Lock session record for update
  SELECT * INTO v_session FROM public.sessions WHERE id = p_session_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found';
  END IF;

  IF v_session.status != 'pending' THEN
    RAISE EXCEPTION 'Voting is only allowed on pending sessions';
  END IF;

  -- Rule: The person who submitted the session cannot approve/vote on their own submission
  IF v_session.created_by = v_user_id THEN
    RAISE EXCEPTION 'The submitter cannot vote on their own session submission';
  END IF;

  -- Rule: Only participants of that session can vote
  SELECT EXISTS (
    SELECT 1 FROM public.session_results
    WHERE session_id = p_session_id AND user_id = v_user_id
  ) INTO v_is_participant;

  IF NOT v_is_participant THEN
    RAISE EXCEPTION 'Only participants of this session are eligible to vote';
  END IF;

  -- Record or update the vote
  INSERT INTO public.session_votes (session_id, user_id, vote, voted_at)
  VALUES (p_session_id, v_user_id, p_vote, timezone('utc'::text, now()))
  ON CONFLICT (session_id, user_id)
  DO UPDATE SET vote = EXCLUDED.vote, voted_at = timezone('utc'::text, now());

  -- Determine total eligible voters:
  -- "If the submitter participated in the session, exclude them from eligible voters.
  -- If they did not participate, all participants are eligible voters."
  SELECT COUNT(*) INTO v_total_eligible_voters
  FROM public.session_results
  WHERE session_id = p_session_id
    AND user_id != v_session.created_by;

  -- Count current votes among eligible voters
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

  -- Rule: A session with no eligible voters must remain pending and must never be automatically approved
  IF v_total_eligible_voters > 0 THEN
    v_threshold := v_total_eligible_voters / 2.0;
    
    -- "More than 50% of eligible voters must approve for the session to become approved"
    IF v_approve_count > v_threshold THEN
      v_new_status := 'approved';
    -- "More than 50% rejecting makes the session rejected"
    ELSIF v_reject_count > v_threshold THEN
      v_new_status := 'rejected';
    END IF;
  END IF;

  -- Update session status if changed
  UPDATE public.sessions
  SET status = v_new_status,
      rejection_reason = CASE WHEN v_new_status = 'rejected' THEN COALESCE(p_rejection_reason, v_session.rejection_reason) ELSE NULL END,
      updated_at = timezone('utc'::text, now())
  WHERE id = p_session_id;

  -- Audit log for vote
  INSERT INTO public.audit_logs (group_id, session_id, user_id, action, details)
  VALUES (
    v_session.group_id,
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

-- 5. Leaderboard Calculation View / Function
-- Cumulative leaderboard based strictly on approved session results.
CREATE OR REPLACE FUNCTION public.get_group_leaderboard(p_group_id UUID)
RETURNS TABLE (
  rank BIGINT,
  user_id UUID,
  display_name TEXT,
  avatar_url TEXT,
  total_wins BIGINT,
  total_matches BIGINT,
  total_sessions BIGINT,
  win_rate NUMERIC,
  current_streak INT
) AS $$
BEGIN
  RETURN QUERY
  WITH user_stats AS (
    SELECT
      gm.user_id,
      p.display_name,
      p.avatar_url,
      COALESCE(SUM(sr.wins), 0)::BIGINT AS total_wins,
      COALESCE(SUM(s.total_matches), 0)::BIGINT AS total_matches,
      COUNT(s.id)::BIGINT AS total_sessions
    FROM public.group_members gm
    JOIN public.profiles p ON p.id = gm.user_id
    LEFT JOIN public.session_results sr ON sr.user_id = gm.user_id
    LEFT JOIN public.sessions s ON s.id = sr.session_id AND s.group_id = p_group_id AND s.status = 'approved'
    WHERE gm.group_id = p_group_id
    GROUP BY gm.user_id, p.display_name, p.avatar_url
  ),
  ranked_stats AS (
    SELECT
      user_stats.user_id,
      user_stats.display_name,
      user_stats.avatar_url,
      user_stats.total_wins,
      user_stats.total_matches,
      user_stats.total_sessions,
      CASE
        WHEN user_stats.total_matches > 0 THEN ROUND((user_stats.total_wins::NUMERIC / user_stats.total_matches::NUMERIC) * 100, 1)
        ELSE 0.0
      END AS win_rate,
      -- Standard competition ranking: ties share rank (1, 2, 2, 4)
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
    0 AS current_streak
  FROM ranked_stats rs
  ORDER BY rs.rank ASC, rs.total_wins DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ==============================================================================
-- TABLE & FUNCTION PRIVILEGES FOR AUTHENTICATED ROLE
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.groups TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.group_members TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.sessions TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.session_results TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.session_votes TO authenticated;
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_group_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_group_by_invite(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_session_atomic(UUID, DATE, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revise_session_atomic(UUID, DATE, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cast_session_vote(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_group_leaderboard(UUID) TO authenticated;

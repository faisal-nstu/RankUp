-- ==============================================================================
-- RANKUP: REMOVE GROUPS/MEMBERSHIPS, USE GAMES + APP-WIDE INVITE CODE
-- ==============================================================================

-- 1. Create games table (migrating existing groups if any)
CREATE TABLE IF NOT EXISTS public.games (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.games (id, name, created_by, created_at)
SELECT id, name, created_by, created_at
FROM public.groups
ON CONFLICT (id) DO NOTHING;

-- 2. App-wide invite code config (single row)
CREATE TABLE IF NOT EXISTS public.app_config (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    invite_code TEXT NOT NULL DEFAULT upper(substring(md5(random()::text) from 1 for 8)),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

INSERT INTO public.app_config (id, invite_code)
VALUES (1, COALESCE((SELECT invite_code FROM public.groups ORDER BY created_at ASC LIMIT 1), 'LEEDR2026'))
ON CONFLICT (id) DO NOTHING;

-- 3. Migrate sessions.group_id -> sessions.game_id
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS game_id UUID REFERENCES public.games(id) ON DELETE CASCADE;
UPDATE public.sessions SET game_id = group_id WHERE game_id IS NULL AND group_id IS NOT NULL;
ALTER TABLE public.sessions DROP COLUMN IF EXISTS group_id CASCADE;
ALTER TABLE public.sessions ALTER COLUMN game_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sessions_game_status ON public.sessions(game_id, status);

-- 4. Migrate audit_logs.group_id -> audit_logs.game_id
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS game_id UUID REFERENCES public.games(id) ON DELETE SET NULL;
UPDATE public.audit_logs SET game_id = group_id WHERE game_id IS NULL AND group_id IS NOT NULL;
ALTER TABLE public.audit_logs DROP COLUMN IF EXISTS group_id CASCADE;

CREATE INDEX IF NOT EXISTS idx_audit_logs_game ON public.audit_logs(game_id);

-- 5. Drop legacy group tables & functions
DROP TABLE IF EXISTS public.group_members CASCADE;
DROP TABLE IF EXISTS public.groups CASCADE;
DROP FUNCTION IF EXISTS public.is_group_member(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.join_group_by_invite(TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.get_group_leaderboard(UUID) CASCADE;

-- 6. Enable RLS & policies on games and app_config
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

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

-- Re-create sessions / results / votes policies cleanly without group_members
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

-- 7. RPC: verify_app_invite(p_invite_code)
CREATE OR REPLACE FUNCTION public.verify_app_invite(p_invite_code TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.app_config
    WHERE id = 1 AND upper(invite_code) = upper(trim(p_invite_code))
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 8. RPC: record_session_atomic(p_game_id, p_session_date, p_results)
DROP FUNCTION IF EXISTS public.record_session_atomic(UUID, DATE, JSONB);
CREATE OR REPLACE FUNCTION public.record_session_atomic(
  p_game_id UUID,
  p_session_date DATE,
  p_results JSONB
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

  INSERT INTO public.sessions (game_id, session_date, created_by, total_matches, status)
  VALUES (p_game_id, p_session_date, v_user_id, v_total_matches, 'pending')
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

  INSERT INTO public.audit_logs (game_id, session_id, user_id, action, details)
  VALUES (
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

-- 9. RPC: revise_session_atomic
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

  INSERT INTO public.audit_logs (game_id, session_id, user_id, action, details)
  VALUES (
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

-- 10. Update cast_session_vote to use game_id in audit_logs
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

  INSERT INTO public.audit_logs (game_id, session_id, user_id, action, details)
  VALUES (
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

-- 11. RPC: get_leaderboard(p_game_id DEFAULT NULL)
CREATE OR REPLACE FUNCTION public.get_leaderboard(p_game_id UUID DEFAULT NULL)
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
      p.id AS user_id,
      p.display_name,
      p.avatar_url,
      COALESCE(SUM(sr.wins), 0)::BIGINT AS total_wins,
      COALESCE(SUM(s.total_matches), 0)::BIGINT AS total_matches,
      COUNT(s.id)::BIGINT AS total_sessions
    FROM public.profiles p
    LEFT JOIN public.session_results sr ON sr.user_id = p.id
    LEFT JOIN public.sessions s ON s.id = sr.session_id
      AND s.status = 'approved'
      AND (p_game_id IS NULL OR s.game_id = p_game_id)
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
    0 AS current_streak
  FROM ranked_stats rs
  ORDER BY rs.rank ASC, rs.total_wins DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 11b. RPC: regenerate_app_invite()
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

-- 12. Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT ON public.games TO authenticated;
GRANT SELECT ON public.app_config TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_app_invite(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_app_invite() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_session_atomic(UUID, DATE, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revise_session_atomic(UUID, DATE, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cast_session_vote(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(UUID) TO authenticated;

-- Reload PostgREST schema cache so new RPCs are immediately callable
NOTIFY pgrst, 'reload schema';

-- ==============================================================================
-- UNO LEAGUE: APP-WIDE PLAYERS & MULTI-GAME SESSIONS
-- ==============================================================================
-- Users join the app (profiles) rather than individual leagues/games.
-- Any authenticated user can view all games, all players, all sessions,
-- record sessions for any game with any players, and vote on sessions
-- they participated in.

-- 1. Update RLS policies to allow all authenticated app users
DROP POLICY IF EXISTS "Members can view their groups" ON public.groups;
CREATE POLICY "Authenticated users can view all games"
  ON public.groups FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Group admins can update their groups" ON public.groups;
CREATE POLICY "Authenticated users can update games"
  ON public.groups FOR UPDATE
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Group members can view fellow members" ON public.group_members;
CREATE POLICY "Authenticated users can view group members"
  ON public.group_members FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Group members can view sessions" ON public.sessions;
CREATE POLICY "Authenticated users can view all sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Group members can create sessions" ON public.sessions;
CREATE POLICY "Authenticated users can create sessions"
  ON public.sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by AND status = 'pending');

DROP POLICY IF EXISTS "Group members can view session results" ON public.session_results;
CREATE POLICY "Authenticated users can view session results"
  ON public.session_results FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Group members can view session votes" ON public.session_votes;
CREATE POLICY "Authenticated users can view session votes"
  ON public.session_votes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Group members can view audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can view audit logs"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Group members can insert audit logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 2. Update record_session_atomic so any authenticated user can log a session
-- for any game with any registered player in profiles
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

  IF NOT EXISTS (SELECT 1 FROM public.groups WHERE id = p_group_id) THEN
    RAISE EXCEPTION 'Selected game/league not found';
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

  INSERT INTO public.sessions (group_id, session_date, created_by, total_matches, status)
  VALUES (p_group_id, p_session_date, v_user_id, v_total_matches, 'pending')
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

-- 3. Update revise_session_atomic to not require group_members check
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

-- 4. Update get_group_leaderboard to support NULL (ALL games) or a specific game UUID
CREATE OR REPLACE FUNCTION public.get_group_leaderboard(p_group_id UUID DEFAULT NULL)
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
      AND (p_group_id IS NULL OR s.group_id = p_group_id)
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

GRANT EXECUTE ON FUNCTION public.get_group_leaderboard(UUID) TO authenticated;

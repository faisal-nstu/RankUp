-- ==============================================================================
-- GRANT TABLE & FUNCTION PRIVILEGES TO AUTHENTICATED USERS
-- ==============================================================================
-- RLS policies control row-level access, while Postgres also requires
-- table-level GRANTs for the `authenticated` role.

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

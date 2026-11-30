-- ==============================================================================
-- UNO LEAGUE: SEED DATA & TEST SCENARIO
-- ==============================================================================
-- This script creates a sample group "Friday Night UNO Club" with 4 players:
-- Faisal, Rahim, Sakib, and Tanvir, plus sample approved and pending sessions.
-- Note: In production Supabase, UUIDs correspond to real auth.users records.

DO $$
DECLARE
  v_group_id UUID;
  v_u1 UUID := '11111111-1111-1111-1111-111111111111';
  v_u2 UUID := '22222222-2222-2222-2222-222222222222';
  v_u3 UUID := '33333333-3333-3333-3333-333333333333';
  v_u4 UUID := '44444444-4444-4444-4444-444444444444';
  v_session_id UUID;
BEGIN
  -- Insert mock profiles (for testing without live OAuth)
  INSERT INTO public.profiles (id, email, display_name, avatar_url)
  VALUES 
    (v_u1, 'faisal@example.com', 'Faisal', 'https://api.dicebear.com/7.x/bottts/svg?seed=Faisal'),
    (v_u2, 'rahim@example.com', 'Rahim', 'https://api.dicebear.com/7.x/bottts/svg?seed=Rahim'),
    (v_u3, 'sakib@example.com', 'Sakib', 'https://api.dicebear.com/7.x/bottts/svg?seed=Sakib'),
    (v_u4, 'tanvir@example.com', 'Tanvir', 'https://api.dicebear.com/7.x/bottts/svg?seed=Tanvir')
  ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name;

  -- Create Sample Group
  INSERT INTO public.groups (id, name, description, invite_code, created_by)
  VALUES (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'UNO Champions League',
    'Official weekly tournament and win tracker for our weekend UNO nights!',
    'UNO2026XYZ',
    v_u1
  )
  ON CONFLICT (id) DO NOTHING;

  v_group_id := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

  -- Add members
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES 
    (v_group_id, v_u1, 'admin'),
    (v_group_id, v_u2, 'member'),
    (v_group_id, v_u3, 'member'),
    (v_group_id, v_u4, 'member')
  ON CONFLICT (group_id, user_id) DO NOTHING;

  -- Sample Approved Session (e.g. Nov 24)
  INSERT INTO public.sessions (id, group_id, session_date, created_by, total_matches, status, submitted_at)
  VALUES (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    v_group_id,
    '2026-11-24',
    v_u1,
    11,
    'approved',
    now() - interval '6 days'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.session_results (session_id, user_id, wins)
  VALUES 
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', v_u1, 5),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', v_u2, 3),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', v_u3, 2),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', v_u4, 1)
  ON CONFLICT (session_id, user_id) DO NOTHING;

  -- Sample Pending Session (e.g. Nov 30)
  INSERT INTO public.sessions (id, group_id, session_date, created_by, total_matches, status, submitted_at)
  VALUES (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    v_group_id,
    '2026-11-30',
    v_u2,
    8,
    'pending',
    now() - interval '2 hours'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.session_results (session_id, user_id, wins)
  VALUES 
    ('cccccccc-cccc-cccc-cccc-cccccccccccc', v_u1, 3),
    ('cccccccc-cccc-cccc-cccc-cccccccccccc', v_u2, 4),
    ('cccccccc-cccc-cccc-cccc-cccccccccccc', v_u3, 1)
  ON CONFLICT (session_id, user_id) DO NOTHING;

  -- Cast 1 vote from Sakib (approving)
  INSERT INTO public.session_votes (session_id, user_id, vote, voted_at)
  VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc', v_u3, 'approve', now() - interval '1 hour')
  ON CONFLICT (session_id, user_id) DO NOTHING;

END $$;

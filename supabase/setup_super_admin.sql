-- ==============================================================================
-- RANKUP: SUPER ADMIN SETUP
-- ==============================================================================
-- Because public sign-up is disabled, create your Super Admin user once in
-- Supabase Dashboard:
--
-- STEP 1: Create the Super Admin in Supabase Auth UI
--   1. Open Supabase Dashboard -> Authentication -> Users -> "Add user" -> "Create new user"
--   2. Email: <your-username>@unoleague.local   (e.g. admin@unoleague.local)
--   3. Password: <your-password>
--   4. Check "Auto Confirm User" -> Click "Create user"
--
-- STEP 2: Turn OFF "Confirm email" for invited friends
--   1. Go to Authentication -> Providers -> Email
--   2. Toggle OFF "Confirm email" -> Save
--   (This allows friends who open your invite URL to set a password and join immediately.)
--
-- STEP 3 (Optional): Run this SQL to set your Display Name and seed initial games:

DO $$
DECLARE
  v_username TEXT := 'admin'; -- <--- CHANGE THIS TO YOUR USERNAME
  v_display_name TEXT := 'Admin'; -- <--- CHANGE THIS TO YOUR DISPLAY NAME
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = lower(v_username) || '@unoleague.local'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User %@unoleague.local not found in auth.users. Complete Step 1 first.', v_username;
  END IF;

  INSERT INTO public.profiles (id, email, display_name, is_super_admin)
  VALUES (v_user_id, lower(v_username) || '@unoleague.local', v_display_name, true)
  ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    is_super_admin = true,
    updated_at = timezone('utc'::text, now());

  IF NOT EXISTS (SELECT 1 FROM public.games) THEN
    INSERT INTO public.games (name, created_by)
    VALUES
      ('UNO', v_user_id),
      ('DART', v_user_id),
      ('29', v_user_id);
  END IF;
END $$;

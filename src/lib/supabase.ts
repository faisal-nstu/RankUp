import { createClient } from '@supabase/supabase-js';

// Environment variables fallback gracefully for development or live production.
// Supports both:
// 1. New Supabase Publishable Key: VITE_SUPABASE_PUBLISHABLE_KEY (starts with 'pk_...')
// 2. Legacy Anon Key: VITE_SUPABASE_ANON_KEY (JWT starting with 'eyJ...')
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabasePublicKey = 
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 
  import.meta.env.VITE_SUPABASE_ANON_KEY || 
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabasePublicKey && 
  supabaseUrl !== 'https://your-project.supabase.co' &&
  !supabasePublicKey.includes('your-')
);

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabasePublicKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { MockStorageEngine } from '../lib/mockStorage';
import { Profile } from '../types/database';

interface AuthContextType {
  user: Profile | null;
  loading: boolean;
  isMockAuth: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (name: string, avatarUrl?: string) => Promise<void>;
  switchMockUser: (userId: string) => void;
  allMockUsers: Profile[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_MOCK_USER_KEY = 'uno_league_current_mock_user';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMockAuth, setIsMockAuth] = useState(!isSupabaseConfigured);
  const [mockUserId, setMockUserId] = useState<string>(() => {
    return localStorage.getItem(CURRENT_MOCK_USER_KEY) || 'u-faisal';
  });

  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Use Mock Auth with quick switching between the 4 friends
      setIsMockAuth(true);
      const profiles = MockStorageEngine.getProfiles();
      const current = profiles.find(p => p.id === mockUserId) || profiles[0];
      setUser(current);
      setLoading(false);
      return;
    }

    // Live Supabase Auth
    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await fetchSupabaseProfile(session.user.id, session.user.email);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await fetchSupabaseProfile(session.user.id, session.user.email);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [mockUserId]);

  const fetchSupabaseProfile = async (userId: string, email?: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      // Insert profile if trigger didn't run
      const newProfile: Profile = {
        id: userId,
        email: email || null,
        display_name: email ? email.split('@')[0] : 'Player',
        avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${userId}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      await supabase.from('profiles').insert(newProfile);
      setUser(newProfile);
    } else {
      setUser(data);
    }
  };

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured) {
      alert('Supabase is not configured yet. You are currently in local development mode with instant user switching.');
      return;
    }

    // Supports GitHub Pages subpaths and standard base paths
    const redirectUrl = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    if (error) {
      console.error('Error signing in with Google:', error.message);
      throw error;
    }
  };

  const signOut = async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
  };

  const updateProfile = async (displayName: string, avatarUrl?: string) => {
    if (!user) return;

    if (!isSupabaseConfigured) {
      const updated = MockStorageEngine.updateProfile(user.id, {
        display_name: displayName,
        avatar_url: avatarUrl || user.avatar_url,
      });
      setUser(updated);
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: displayName,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (error) throw error;
    setUser(prev => prev ? { ...prev, display_name: displayName, avatar_url: avatarUrl || prev.avatar_url } : null);
  };

  const switchMockUser = (userId: string) => {
    localStorage.setItem(CURRENT_MOCK_USER_KEY, userId);
    setMockUserId(userId);
    const p = MockStorageEngine.getProfile(userId);
    if (p) setUser(p);
  };

  const allMockUsers = isMockAuth ? MockStorageEngine.getProfiles() : [];

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isMockAuth,
        signInWithGoogle,
        signOut,
        updateProfile,
        switchMockUser,
        allMockUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

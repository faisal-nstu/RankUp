import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { MockStorageEngine } from '../lib/mockStorage';
import { usernameToAuthEmail, validateUsername } from '../lib/utils';
import { Profile } from '../types/database';

interface AuthContextType {
  user: Profile | null;
  loading: boolean;
  isMockAuth: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithUsername: (username: string, password: string) => Promise<void>;
  signUpWithUsername: (username: string, password: string, displayName: string) => Promise<void>;
  createPasswordResetCode: (targetUserId: string) => Promise<string>;
  resetPasswordWithCode: (username: string, code: string, newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (name: string, avatarUrl?: string) => Promise<void>;
  uploadAvatar: (file: File) => Promise<string>;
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
    return localStorage.getItem(CURRENT_MOCK_USER_KEY) || 'u-alex';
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

  const signInWithUsername = async (username: string, password: string) => {
    const validationErr = validateUsername(username);
    if (validationErr) throw new Error(validationErr);

    if (!isSupabaseConfigured) {
      const found = MockStorageEngine.findProfileByUsername(username);
      if (!found) {
        throw new Error('No user found with that username');
      }
      localStorage.setItem(CURRENT_MOCK_USER_KEY, found.id);
      setMockUserId(found.id);
      setUser(found);
      return;
    }

    const authEmail = usernameToAuthEmail(username);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password,
    });

    if (error) throw error;
    if (data.user) {
      await fetchSupabaseProfile(data.user.id, data.user.email);
    }
  };

  const signUpWithUsername = async (
    username: string,
    password: string,
    displayName: string
  ): Promise<void> => {
    const validationErr = validateUsername(username);
    if (validationErr) throw new Error(validationErr);
    if (!displayName.trim()) throw new Error('Name is required.');

    if (!isSupabaseConfigured) {
      const created = MockStorageEngine.createProfile(username, displayName);
      localStorage.setItem(CURRENT_MOCK_USER_KEY, created.id);
      setMockUserId(created.id);
      setUser(created);
      return;
    }

    const authEmail = usernameToAuthEmail(username);
    const { data, error } = await supabase.auth.signUp({
      email: authEmail,
      password,
      options: {
        data: {
          full_name: displayName.trim(),
          username: username.trim().toLowerCase(),
        },
      },
    });

    if (error) throw error;

    if (data.session && data.user) {
      await fetchSupabaseProfile(data.user.id, data.user.email);
      return;
    }

    // If Supabase "Confirm email" is still enabled on the project, explain clearly
    throw new Error(
      'Account created, but Supabase "Confirm email" is enabled. Please disable "Confirm email" in Supabase Dashboard -> Authentication -> Providers -> Email.'
    );
  };

  const createPasswordResetCode = async (targetUserId: string): Promise<string> => {
    if (!user?.is_super_admin) {
      throw new Error('Only the superadmin can generate password reset codes.');
    }

    if (!isSupabaseConfigured) {
      return MockStorageEngine.createPasswordResetCode(targetUserId, user.id);
    }

    const { data, error } = await supabase.rpc('create_password_reset_code', {
      p_target_user_id: targetUserId,
    });
    if (error) throw error;
    return data as string;
  };

  const resetPasswordWithCode = async (
    username: string,
    code: string,
    newPassword: string
  ): Promise<void> => {
    const validationErr = validateUsername(username);
    if (validationErr) throw new Error(validationErr);
    if (!code.trim()) throw new Error('Reset code is required.');
    if (newPassword.length < 6) throw new Error('Password must be at least 6 characters.');

    if (!isSupabaseConfigured) {
      MockStorageEngine.resetPasswordWithCode(username, code, newPassword);
      return;
    }

    const { error } = await supabase.rpc('reset_password_with_code', {
      p_username: username.trim().toLowerCase(),
      p_code: code.trim().toUpperCase(),
      p_new_password: newPassword,
    });
    if (error) throw error;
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

  const uploadAvatar = async (file: File): Promise<string> => {
    if (!user) throw new Error('Must be signed in to upload an avatar.');
    if (!file.type.startsWith('image/')) {
      throw new Error('Please select an image file.');
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Image must be 2 MB or smaller.');
    }

    if (!isSupabaseConfigured) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      await updateProfile(user.display_name, dataUrl);
      return dataUrl;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const filePath = `${user.id}/avatar.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true, contentType: file.type });

    if (uploadErr) throw uploadErr;

    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
    const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;
    await updateProfile(user.display_name, publicUrl);
    return publicUrl;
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
        isSuperAdmin: Boolean(user?.is_super_admin),
        signInWithGoogle,
        signInWithUsername,
        signUpWithUsername,
        createPasswordResetCode,
        resetPasswordWithCode,
        signOut,
        updateProfile,
        uploadAvatar,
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

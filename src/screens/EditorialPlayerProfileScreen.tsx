import React, { useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Calendar, ArrowRight, Edit2, Check, Palette, Flame, Camera } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { useTheme, THEME_OPTIONS, ThemeId } from '../context/ThemeContext';
import { formatDate } from '../lib/utils';
import { StatCard } from '../components/ui/StatCard';
import { PlayerAvatar } from '../components/ui/PlayerAvatar';

export const EditorialPlayerProfileScreen: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user, updateProfile, uploadAvatar } = useAuth();
  const { getPlayerStats, sessions, refreshGroupData } = useGroup();
  const { theme, setTheme } = useTheme();

  const targetId = userId || user?.id || '';
  const stats = getPlayerStats(targetId);
  const isOwnProfile = user?.id === targetId;

  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState(stats.display_name);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const participatedApprovedSessions = sessions.filter(s =>
    s.status === 'approved' && (s.results || []).some(r => r.user_id === targetId)
  );

  const handleSaveProfile = async () => {
    if (!displayName.trim()) return;
    await updateProfile(displayName.trim());
    setIsEditing(false);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError(null);
    setUploadingAvatar(true);
    try {
      await uploadAvatar(file);
      await refreshGroupData();
    } catch (err: any) {
      setAvatarError(err.message || 'Failed to upload avatar.');
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      {/* Editorial Profile Card */}
      <div className="border-4 border-deep-black bg-deep-black text-white p-6 sm:p-8 shadow-brutal-lg flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="relative shrink-0">
          <PlayerAvatar
            displayName={stats.display_name}
            avatarUrl={stats.avatar_url}
            size="xl"
            className="border-primary"
          />
          {isOwnProfile && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                title="Upload new avatar (max 2 MB)"
                className="absolute -bottom-2 -right-2 p-2 bg-primary text-deep-black border-2 border-deep-black shadow-brutal-sm hover:bg-white transition cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        <div className="flex-1 text-center sm:text-left">
          <p className="font-mono text-xs uppercase tracking-widest text-primary font-bold">
            LEAGUE COMPETITOR DOSSIER
          </p>

          {isEditing ? (
            <div className="flex items-center gap-2 mt-1 justify-center sm:justify-start">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="bg-white text-deep-black font-display font-black text-xl uppercase px-3 py-1 border-2 border-primary focus:outline-none"
              />
              <button
                onClick={handleSaveProfile}
                className="p-2 bg-primary text-deep-black font-bold border border-primary hover:bg-muted-gold cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 justify-center sm:justify-start mt-0.5">
              <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight text-white">
                {stats.display_name}
              </h1>
              {isOwnProfile && (
                <button
                  onClick={() => {
                    setDisplayName(stats.display_name);
                    setIsEditing(true);
                  }}
                  className="p-1.5 text-primary hover:text-white transition cursor-pointer"
                  title="Edit Name"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {avatarError && (
            <p className="mt-2 font-mono text-xs text-primary uppercase font-bold">
              ! {avatarError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2 font-mono text-xs">
            {(stats.fifers || 0) > 0 && (
              <span
                title="5+ wins in a single session"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary text-deep-black border-2 border-primary font-black uppercase"
              >
                <Flame className="w-3.5 h-3.5 fill-deep-black" />
                <span>{stats.fifers} {stats.fifers === 1 ? 'FIFER' : 'FIFERS'}</span>
              </span>
            )}
            <span className="bg-primary text-deep-black font-black px-2.5 py-1 tracking-wider uppercase">
              RANK #{stats.total_wins > 0 ? 'ACTIVE' : 'UNRANKED'}
            </span>
            <span className="border border-white/30 text-white/80 px-2.5 py-1 uppercase tracking-wider">
              {stats.total_sessions} SESSIONS PARTICIPATED
            </span>
            <span className="border border-white/30 text-white/80 px-2.5 py-1 uppercase tracking-wider">
              {stats.total_matches} MATCHES
            </span>
          </div>
        </div>

        {/* Oversized Win Count on profile */}
        <div className="text-center sm:text-right border-t sm:border-t-0 border-white/20 pt-3 sm:pt-0 w-full sm:w-auto">
          <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">
            TOTAL APPROVED WINS
          </p>
          <div className="font-display font-black text-6xl text-primary tracking-tighter leading-none mt-1">
            {stats.total_wins}
            <span className="font-mono text-xl text-white ml-1">W</span>
          </div>
        </div>
      </div>

      {/* Theme Picker (only visible on current user's own profile) */}
      {isOwnProfile && (
        <div className="border-4 border-deep-black bg-warm-cream shadow-brutal p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between border-b-2 border-deep-black pb-2">
            <h2 className="font-display font-black text-lg uppercase tracking-tight flex items-center gap-2 text-deep-black">
              <Palette className="w-5 h-5" /> APP THEME
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-widest text-deep-black/70">
              {THEME_OPTIONS[theme].name}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {(Object.keys(THEME_OPTIONS) as ThemeId[]).map((id) => {
              const opt = THEME_OPTIONS[id];
              const isSelected = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTheme(id)}
                  className={`p-3 border-2 border-deep-black transition-all flex items-center gap-2.5 cursor-pointer text-left ${
                    isSelected
                      ? 'bg-deep-black text-white shadow-brutal-sm'
                      : 'bg-white text-deep-black hover:bg-primary/20'
                  }`}
                >
                  <span
                    className="w-6 h-6 shrink-0 border-2"
                    style={{
                      backgroundColor: opt.swatch,
                      borderColor: opt.swatchBorder,
                    }}
                  />
                  <span className="font-display font-black text-xs uppercase tracking-wider leading-tight">
                    {opt.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="WIN RATE"
          value={`${stats.win_rate.toFixed(1)}%`}
          subtext="WINS / MATCHES"
          highlight
        />
        <StatCard
          label="CURRENT STREAK"
          value={stats.current_streak}
          subtext="CONSECUTIVE WINS"
        />
        <StatCard
          label="SESSIONS PLAYED"
          value={stats.total_sessions}
          subtext="APPROVED MATCHES"
        />
        <StatCard
          label="BEST SESSION"
          value={`${stats.best_session_wins}W`}
          subtext="RECORD IN SINGLE SESS"
        />
      </div>

      {/* Recent Performance Log */}
      <div className="border-4 border-deep-black bg-warm-cream shadow-brutal-lg p-6 space-y-4">
        <h2 className="font-display font-black text-xl uppercase tracking-tight flex items-center gap-2">
          <Calendar className="w-5 h-5 text-deep-black" /> RECENT APPROVED PERFORMANCE
        </h2>

        <div className="divide-y-2 divide-deep-black border-2 border-deep-black bg-white">
          {participatedApprovedSessions.length === 0 ? (
            <p className="p-6 text-center font-mono text-xs uppercase text-deep-black/60">
              No approved session history recorded for this player.
            </p>
          ) : (
            participatedApprovedSessions.map(session => {
              const myResult = (session.results || []).find(r => r.user_id === targetId);
              return (
                <Link
                  key={session.id}
                  to={`/session/${session.id}`}
                  className="p-4 flex items-center justify-between hover:bg-neutral-100 transition group"
                >
                  <div>
                    <span className="font-display font-black text-base uppercase text-deep-black group-hover:underline">
                      {formatDate(session.session_date)}
                    </span>
                    <p className="font-mono text-[11px] uppercase text-deep-black/60">
                      SESSION TOTAL: {session.total_matches} MATCHES
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="font-display font-black text-2xl text-deep-black">
                      {myResult?.wins || 0}
                      <span className="font-mono text-xs opacity-60 ml-0.5">W</span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-deep-black/60 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

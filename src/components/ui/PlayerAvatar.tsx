import React from 'react';
import { cn } from '../../lib/utils';

export interface PlayerAvatarProps {
  displayName: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  isChampion?: boolean;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  displayName,
  avatarUrl,
  size = 'md',
  className,
  isChampion = false,
}) => {
  const initials = displayName
    .split(' ')
    .map(p => p[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const sizeClasses = {
    sm: 'w-7 h-7 text-[11px] border',
    md: 'w-10 h-10 text-xs border-2',
    lg: 'w-14 h-14 text-base border-2',
    xl: 'w-20 h-20 text-xl border-[3px]',
  }[size];

  return (
    <div
      className={cn(
        'relative shrink-0 flex items-center justify-center font-black tracking-wider uppercase font-display border-deep-black bg-warm-cream text-deep-black shadow-brutal-sm select-none',
        sizeClasses,
        isChampion && 'ring-2 ring-primary ring-offset-2 ring-offset-deep-black',
        className
      )}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={displayName}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
      ) : (
        <span>{initials || 'UN'}</span>
      )}
    </div>
  );
};

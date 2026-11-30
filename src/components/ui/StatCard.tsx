import React from 'react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  highlight?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, subtext, highlight }) => {
  return (
    <div
      className={cn(
        'p-4 border-2 border-deep-black shadow-brutal transition-all',
        highlight ? 'bg-deep-black text-white' : 'bg-warm-cream text-deep-black'
      )}
    >
      <p className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-widest opacity-70 mb-1">
        {label}
      </p>
      <p className={cn('font-display font-black text-3xl sm:text-4xl tracking-tighter leading-none', highlight ? 'text-primary' : 'text-deep-black')}>
        {value}
      </p>
      {subtext && (
        <p className="font-mono text-[10px] uppercase tracking-wider opacity-60 mt-1">
          {subtext}
        </p>
      )}
    </div>
  );
};

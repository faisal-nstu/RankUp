import React from 'react';
import { cn } from '../../lib/utils';

interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'black' | 'yellow' | 'cream';
  className?: string;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  children,
  variant = 'black',
  className,
  ...props
}) => {
  const variantStyles = {
    black: 'bg-deep-black text-white hover:bg-neutral-900 border-2 border-deep-black shadow-brutal active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
    yellow: 'bg-primary text-deep-black hover:bg-muted-gold border-2 border-deep-black shadow-brutal active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
    cream: 'bg-warm-cream text-deep-black hover:bg-[#eae0c2] border-2 border-deep-black shadow-brutal active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
  }[variant];

  return (
    <button
      className={cn(
        'w-full py-4 px-6 font-display font-black text-sm tracking-wider uppercase transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 disabled:pointer-events-none',
        variantStyles,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

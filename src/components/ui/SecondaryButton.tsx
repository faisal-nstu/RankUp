import React from 'react';
import { cn } from '../../lib/utils';

interface SecondaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

export const SecondaryButton: React.FC<SecondaryButtonProps> = ({
  children,
  className,
  ...props
}) => {
  return (
    <button
      className={cn(
        'py-2.5 px-4 font-mono font-bold text-xs uppercase tracking-wider border-2 border-deep-black bg-transparent text-deep-black hover:bg-deep-black hover:text-white transition-all active:translate-x-0.5 active:translate-y-0.5 shadow-brutal-sm cursor-pointer disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

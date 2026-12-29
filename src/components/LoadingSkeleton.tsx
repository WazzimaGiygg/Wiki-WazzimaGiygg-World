import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingSkeletonProps {
  label?: string;
  compact?: boolean;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  label = 'Carregando conteúdo...',
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={compact ? 'py-8 space-y-3' : 'py-10 space-y-5'}
    >
      <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
        <Loader2 className="w-4 h-4 animate-spin text-[#0645ad] dark:text-[#6ba4ff] shrink-0" />
        <span>{label}</span>
      </div>

      <div aria-hidden="true" className="space-y-3">
        <div className="h-7 w-2/5 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-px w-full bg-gray-200 dark:bg-gray-800" />
        <div className="space-y-2 pt-1">
          <div className="h-3.5 w-full rounded bg-gray-200/80 dark:bg-gray-800/80" />
          <div className="h-3.5 w-11/12 rounded bg-gray-200/80 dark:bg-gray-800/80" />
          <div className="h-3.5 w-4/5 rounded bg-gray-200/80 dark:bg-gray-800/80" />
        </div>
        {!compact && (
          <div className="space-y-2 pt-3">
            <div className="h-5 w-1/3 rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-3.5 w-full rounded bg-gray-200/80 dark:bg-gray-800/80" />
            <div className="h-3.5 w-10/12 rounded bg-gray-200/80 dark:bg-gray-800/80" />
          </div>
        )}
      </div>
    </div>
  );
};

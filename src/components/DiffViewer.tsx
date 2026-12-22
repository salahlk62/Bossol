import React, { useState } from 'react';
import { computeWordDiff } from '../utils/diff';
import { Columns, Eye } from 'lucide-react';

interface DiffViewerProps {
  original: string;
  revised: string;
  rationale?: string;
  keyShift?: string;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({
  original,
  revised,
  rationale,
  keyShift,
}) => {
  const [viewMode, setViewMode] = useState<'inline' | 'split'>('inline');
  const diffParts = computeWordDiff(original, revised);

  return (
    <div className="flex flex-col gap-3 text-sm">
      {/* Header with Shift Badge & Toggle */}
      <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-2">
          {keyShift && (
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
              {keyShift}
            </span>
          )}
          <span className="text-xs text-stone-500 dark:text-stone-400">
            Visual Comparison
          </span>
        </div>
        <div className="flex items-center bg-stone-100 dark:bg-stone-800/80 p-0.5 rounded-lg border border-stone-200 dark:border-stone-700/60">
          <button
            type="button"
            onClick={() => setViewMode('inline')}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-all ${
              viewMode === 'inline'
                ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-medium'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Inline Diff
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-all ${
              viewMode === 'split'
                ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-medium'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            Split
          </button>
        </div>
      </div>

      {/* Rationale Callout */}
      {rationale && (
        <div className="p-3 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40 text-stone-700 dark:text-stone-300 text-xs leading-relaxed">
          <span className="font-semibold text-amber-800 dark:text-amber-300 mr-1.5">
            Partner Rationale:
          </span>
          {rationale}
        </div>
      )}

      {/* Diff Output */}
      {viewMode === 'inline' ? (
        <div className="p-3.5 rounded-lg bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 font-editorial text-base leading-relaxed max-h-60 overflow-y-auto">
          {diffParts.map((part, index) => {
            if (part.type === 'removed') {
              return (
                <span
                  key={index}
                  className="bg-rose-500/15 text-rose-800 dark:text-rose-300 line-through decoration-rose-400/80 mx-0.5 px-0.5 rounded-xs"
                >
                  {part.value}
                </span>
              );
            }
            if (part.type === 'added') {
              return (
                <span
                  key={index}
                  className="bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-medium mx-0.5 px-0.5 rounded-xs underline decoration-emerald-500/40 underline-offset-2"
                >
                  {part.value}
                </span>
              );
            }
            return <span key={index}>{part.value}</span>;
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto">
          <div className="p-3 rounded-lg bg-rose-50/40 dark:bg-rose-950/15 border border-rose-200/60 dark:border-rose-900/30">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider mb-1.5">
              Original
            </div>
            <div className="font-editorial text-sm leading-relaxed text-stone-700 dark:text-stone-300 whitespace-pre-wrap">
              {original}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50/40 dark:bg-emerald-950/15 border border-emerald-200/60 dark:border-emerald-900/30">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1.5">
              Revised
            </div>
            <div className="font-editorial text-sm leading-relaxed text-stone-800 dark:text-stone-200 whitespace-pre-wrap">
              {revised}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

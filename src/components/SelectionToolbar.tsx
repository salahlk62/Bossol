import React from 'react';
import { Sparkles, Zap, Scissors, Lightbulb, Scale, Coffee } from 'lucide-react';
import { AppLanguage } from '../types';
import { getT } from '../utils/i18n';

interface SelectionToolbarProps {
  position: { top: number; left: number } | null;
  selectedText: string;
  onOpenFeedbackModal: () => void;
  onQuickTransform: (action: string) => void;
  isTransforming: boolean;
  language: AppLanguage;
}

export const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
  position,
  selectedText,
  onOpenFeedbackModal,
  onQuickTransform,
  isTransforming,
  language,
}) => {
  if (!position || !selectedText.trim()) return null;
  const t = getT(language);

  return (
    <div
      style={{
        top: `${Math.max(12, position.top - 50)}px`,
        left: `${Math.max(16, position.left)}px`,
      }}
      className="fixed z-40 -translate-x-1/2 flex items-center gap-1 p-1 bg-stone-900/95 dark:bg-stone-800/95 backdrop-blur-md text-white rounded-xl shadow-xl border border-stone-700/80 animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Primary Action: Direct Feedback Prompt */}
      <button
        type="button"
        onClick={onOpenFeedbackModal}
        disabled={isTransforming}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-500 hover:bg-amber-400 text-stone-950 transition-colors shadow-xs"
        title={t.inlineThoughtPartner}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>{t.inlineThoughtPartner}</span>
      </button>

      <div className="w-px h-4 bg-stone-700 mx-0.5" />

      {/* Fast transform buttons */}
      <button
        type="button"
        onClick={() => onQuickTransform('punchier')}
        disabled={isTransforming}
        className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-stone-300 hover:text-white hover:bg-stone-800 dark:hover:bg-stone-700 transition-colors"
        title={t.punchier}
      >
        <Zap className="w-3 h-3 text-amber-400" />
        <span className="hidden sm:inline">{t.punchier}</span>
      </button>

      <button
        type="button"
        onClick={() => onQuickTransform('shorten')}
        disabled={isTransforming}
        className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-stone-300 hover:text-white hover:bg-stone-800 dark:hover:bg-stone-700 transition-colors"
        title={t.trim}
      >
        <Scissors className="w-3 h-3 text-sky-400" />
        <span className="hidden sm:inline">{t.trim}</span>
      </button>

      <button
        type="button"
        onClick={() => onQuickTransform('expand')}
        disabled={isTransforming}
        className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-stone-300 hover:text-white hover:bg-stone-800 dark:hover:bg-stone-700 transition-colors"
        title={t.metaphor}
      >
        <Lightbulb className="w-3 h-3 text-yellow-400" />
        <span className="hidden sm:inline">{t.metaphor}</span>
      </button>

      <button
        type="button"
        onClick={() => onQuickTransform('devils_advocate')}
        disabled={isTransforming}
        className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-stone-300 hover:text-white hover:bg-stone-800 dark:hover:bg-stone-700 transition-colors"
        title={t.counter}
      >
        <Scale className="w-3 h-3 text-violet-400" />
        <span className="hidden md:inline">{t.counter}</span>
      </button>

      <button
        type="button"
        onClick={() => onQuickTransform('conversational')}
        disabled={isTransforming}
        className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-stone-300 hover:text-white hover:bg-stone-800 dark:hover:bg-stone-700 transition-colors"
        title={t.casual}
      >
        <Coffee className="w-3 h-3 text-orange-400" />
        <span className="hidden md:inline">{t.casual}</span>
      </button>
    </div>
  );
};

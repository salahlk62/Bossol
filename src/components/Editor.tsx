import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import { ProactiveCritique, AppLanguage } from '../types';
import { getT } from '../utils/i18n';

interface EditorProps {
  content: string;
  onChangeContent: (val: string) => void;
  fontMode: 'serif' | 'sans';
  zenMode: boolean;
  language: AppLanguage;
  spokenSentence?: string;
  onSelectionChange: (
    selectedText: string,
    enclosingParagraph: string,
    contextBefore: string,
    contextAfter: string,
    coords: { top: number; left: number } | null
  ) => void;
  onTriggerInlineForParagraph: (paragraphText: string) => void;
  proactiveCritiques: ProactiveCritique[];
  onOpenCritiqueQuote: (quote: string) => void;
}

export const Editor: React.FC<EditorProps> = ({
  content,
  onChangeContent,
  fontMode,
  zenMode,
  language,
  spokenSentence,
  onSelectionChange,
  onTriggerInlineForParagraph,
  proactiveCritiques,
  onOpenCritiqueQuote,
}) => {
  const t = getT(language);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(content);

  // Handle selection detection in textarea
  const handleSelect = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if (start === end || end - start < 2) {
      onSelectionChange('', '', '', '', null);
      return;
    }

    const selectedText = content.substring(start, end).trim();
    if (!selectedText) {
      onSelectionChange('', '', '', '', null);
      return;
    }

    // Determine enclosing paragraph
    const beforeCursor = content.substring(0, start);
    const afterCursor = content.substring(end);

    const paraStart = beforeCursor.lastIndexOf('\n\n');
    const paraEnd = afterCursor.indexOf('\n\n');

    const enclosingParagraph = content.substring(
      paraStart === -1 ? 0 : paraStart + 2,
      paraEnd === -1 ? content.length : end + paraEnd
    ).trim();

    // Context windows
    const contextBefore = content.substring(Math.max(0, start - 400), start);
    const contextAfter = content.substring(end, Math.min(content.length, end + 400));

    // Approximate selection coordinates using bounding rect
    const rect = textarea.getBoundingClientRect();
    const textLength = content.length || 1;
    const lineRatio = start / textLength;
    const approxY = rect.top + lineRatio * (textarea.scrollHeight - 100);

    onSelectionChange(selectedText, enclosingParagraph, contextBefore, contextAfter, {
      top: Math.min(rect.bottom - 40, Math.max(rect.top + 60, approxY)),
      left: rect.left + rect.width / 2,
    });
  }, [content, onSelectionChange]);

  // Adjust textarea height automatically to prevent nested scrollbars
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.max(600, textarea.scrollHeight + 120)}px`;
    }
  }, [content]);

  // Keyboard shortcut listener for Cmd+K (Inline AI feedback)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        const textarea = textareaRef.current;
        if (textarea && textarea.selectionStart !== textarea.selectionEnd) {
          e.preventDefault();
          handleSelect();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSelect]);

  const fontClass = isArabic
    ? fontMode === 'serif'
      ? 'font-editorial-ar text-[1.32rem] sm:text-[1.42rem]'
      : 'font-sans-ar text-[1.12rem] sm:text-[1.2rem]'
    : fontMode === 'serif'
    ? 'font-editorial text-[1.18rem] sm:text-[1.28rem]'
    : 'font-sans-ui text-[1.05rem] sm:text-[1.12rem]';

  return (
    <div
      ref={containerRef}
      dir={isArabic ? 'rtl' : 'ltr'}
      className={`min-h-screen w-full transition-all duration-300 ${
        zenMode ? 'py-16 px-4 max-w-3xl mx-auto' : 'py-10 px-4 sm:px-8 max-w-4xl mx-auto'
      }`}
    >
      {/* Active Proactive Critiques Bar (Subtle In-Context Nudges) */}
      {proactiveCritiques.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2 animate-in fade-in duration-300">
          {proactiveCritiques.slice(0, 3).map((critique) => (
            <button
              key={critique.id}
              type="button"
              onClick={() => onOpenCritiqueQuote(critique.targetQuote)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 transition-all hover:scale-102"
              title={t.inspect}
            >
              <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
              <span className="truncate max-w-xs">{critique.headline}</span>
              <span className="text-[10px] opacity-75">↳ {t.inspect}</span>
            </button>
          ))}
        </div>
      )}

      {/* Spoken sentence listening banner if active */}
      {spokenSentence && (
        <div className="mb-4 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2 animate-in fade-in">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
          <span className="font-semibold">{t.listeningFlow}:</span>
          <span className="italic truncate">"{spokenSentence}"</span>
        </div>
      )}

      {/* Editor Canvas */}
      <div className="relative group">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChangeContent(e.target.value)}
          onSelect={handleSelect}
          onMouseUp={handleSelect}
          onKeyUp={handleSelect}
          placeholder={t.writeFreely}
          className={`w-full bg-transparent resize-none border-none outline-hidden text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-600 transition-colors leading-[1.85] tracking-normal selection:bg-amber-200/80 dark:selection:bg-amber-900/60 ${fontClass}`}
          spellCheck="false"
        />

        {/* Quick inline helper hint at bottom */}
        <div className="pt-8 pb-16 text-center text-xs text-stone-400 dark:text-stone-600 select-none font-sans">
          <span>{t.selectionHelper} </span>
          <kbd className="px-1.5 py-0.5 rounded-sm bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-mono text-[10px]">
            {t.inlineThoughtPartner} (⌘K)
          </kbd>
        </div>
      </div>
    </div>
  );
};

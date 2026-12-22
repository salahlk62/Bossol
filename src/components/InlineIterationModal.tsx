import React, { useState } from 'react';
import { RewriteScope, InlineIterationResult, AppLanguage } from '../types';
import { DiffViewer } from './DiffViewer';
import { getT } from '../utils/i18n';
import {
  Sparkles,
  Check,
  X,
  RotateCcw,
  Layers,
  MessageSquare,
  FileText,
  AlignLeft,
  Loader2,
} from 'lucide-react';

interface InlineIterationModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedText: string;
  enclosingParagraph: string;
  fullDocumentText: string;
  contextBefore: string;
  contextAfter: string;
  language: AppLanguage;
  onApplyChanges: (newFullDoc: string, summary: string) => void;
}

export const InlineIterationModal: React.FC<InlineIterationModalProps> = ({
  isOpen,
  onClose,
  selectedText,
  enclosingParagraph,
  fullDocumentText,
  contextBefore,
  contextAfter,
  language,
  onApplyChanges,
}) => {
  const t = getT(language);
  const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(fullDocumentText);

  const [scope, setScope] = useState<RewriteScope>(
    selectedText && selectedText.length < 150 ? 'line' : 'paragraph'
  );
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InlineIterationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const quickPromptIdeas = isArabic
    ? [
        'اجعل العبارة أكثر بلاغة وتكثيفاً',
        'أضف استعارة بيانية عميقة',
        'اربط الخاتمة بفكرة البداية',
        'خفف النبرة واجعلها أكثر تساؤلاً وحوارية',
        'احذف الحشو واختصر بنسبة 40%',
      ]
    : [
        'Make this punchier & cut filler',
        'Add a vivid real-world metaphor',
        'Weave in a counter-perspective',
        'Make the tone less defensive, more curious',
        'Shorten by 40% while preserving punch',
      ];

  const targetSnippet =
    scope === 'line'
      ? selectedText || enclosingParagraph
      : scope === 'paragraph'
      ? enclosingParagraph || selectedText
      : fullDocumentText.slice(0, 300) + '...';

  const handleIterate = async (customScope?: RewriteScope) => {
    const activeScope = customScope || scope;
    if (!feedback.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/inline-iterate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentText: fullDocumentText,
          selectedText: activeScope === 'line' ? selectedText : enclosingParagraph,
          scope: activeScope,
          feedback: feedback.trim(),
          contextBefore,
          contextAfter,
          language,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to iterate on text.');
      }

      const data: InlineIterationResult = await response.json();
      setResult(data);
    } catch (err: any) {
      console.error('Iteration error:', err);
      setError(err.message || 'Something went wrong during iteration.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!result) return;
    onApplyChanges(
      result.fullRewrittenDocument,
      `${t.iterateScope} (${scope}): ${result.keyShift || feedback.slice(0, 40)}`
    );
    onClose();
  };

  const handleElevateToDocument = async () => {
    setScope('document');
    await handleIterate('document');
  };

  return (
    <div
      dir={isArabic ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#181816] rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50/70 dark:bg-stone-900/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                {t.inlineThoughtPartner}
                <span className="text-[11px] font-normal text-stone-500 dark:text-stone-400">
                  ({t.noCopyPaste})
                </span>
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {t.directInContext}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Target Quote Preview */}
          <div className="rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800/80 p-3.5">
            <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 mb-1.5">
              <span className="font-medium uppercase tracking-wider text-[10px]">
                {t.targetContext} ({scope})
              </span>
              <span className="italic truncate max-w-xs">
                {scope === 'line'
                  ? t.selectedSentence
                  : scope === 'paragraph'
                  ? t.enclosingParagraph
                  : t.wholeDocument}
              </span>
            </div>
            <p className={`text-sm text-stone-700 dark:text-stone-300 leading-relaxed italic border-l-2 rtl:border-l-0 rtl:border-r-2 border-amber-500/60 pl-3 rtl:pl-0 rtl:pr-3 line-clamp-3 ${isArabic ? 'font-editorial-ar' : 'font-editorial'}`}>
              "{targetSnippet}"
            </p>
          </div>

          {/* Scope Selector */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-2">
              {t.whereWeave}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setScope('line')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                  scope === 'line'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 shadow-xs'
                    : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-300'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" />
                {t.justLine}
              </button>
              <button
                type="button"
                onClick={() => setScope('paragraph')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                  scope === 'paragraph'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 shadow-xs'
                    : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-300'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {t.thisParagraph}
              </button>
              <button
                type="button"
                onClick={() => setScope('document')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                  scope === 'document'
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 shadow-xs'
                    : 'bg-stone-50 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-300'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                {t.wholeArticle}
              </button>
            </div>
          </div>

          {/* Feedback Input */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              {t.yourFeedback}
            </label>
            <div className="relative">
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleIterate();
                  }
                }}
                rows={3}
                placeholder={t.feedbackPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 text-sm focus:outline-hidden focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all resize-none"
              />
              <div className="absolute right-2.5 rtl:right-auto rtl:left-2.5 bottom-2.5 text-[10px] text-stone-400">
                {t.pressCmdEnter}
              </div>
            </div>

            {/* Quick Inspiration Pills */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickPromptIdeas.map((idea, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFeedback(idea)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-stone-100 dark:bg-stone-800/80 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 hover:text-stone-900 dark:hover:text-white transition-colors"
                >
                  + {idea}
                </button>
              ))}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Diff Result Preview */}
          {result && (
            <div className="space-y-3 pt-2">
              <DiffViewer
                original={
                  scope === 'line'
                    ? selectedText || enclosingParagraph
                    : scope === 'paragraph'
                    ? enclosingParagraph
                    : fullDocumentText.slice(0, 400) + '...'
                }
                revised={
                  scope === 'document'
                    ? result.fullRewrittenDocument.slice(0, 400) + '...'
                    : result.rewrittenSnippet
                }
                rationale={result.rationale}
                keyShift={result.keyShift}
              />
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {result && scope !== 'document' && (
              <button
                type="button"
                onClick={handleElevateToDocument}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-amber-500" />
                {t.weaveIntoArticle}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              {t.cancel}
            </button>

            {!result ? (
              <button
                type="button"
                onClick={() => handleIterate()}
                disabled={loading || !feedback.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90 active:scale-98 transition-all disabled:opacity-50 disabled:pointer-events-none shadow-xs"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {t.weavingRevision}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                    {t.iterateScope} {scope === 'line' ? t.justLine : scope === 'paragraph' ? t.thisParagraph : t.wholeArticle}
                  </>
                )}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleIterate()}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-stone-700 dark:text-stone-300 bg-stone-200/80 dark:bg-stone-800 hover:bg-stone-300/80 dark:hover:bg-stone-700 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.tryAnother}
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs active:scale-98 transition-all"
                >
                  <Check className="w-3.5 h-3.5" />
                  {t.applyAndWeave}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

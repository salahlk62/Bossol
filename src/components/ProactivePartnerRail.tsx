import React, { useState } from 'react';
import { ProactiveCritique, AppLanguage } from '../types';
import { DiffViewer } from './DiffViewer';
import { getT } from '../utils/i18n';
import {
  Sparkles,
  Zap,
  Check,
  X,
  Compass,
  ChevronRight,
  ChevronDown,
  RotateCw,
  TrendingUp,
  Sliders,
  MessageSquare,
  ShieldAlert,
  Flame,
} from 'lucide-react';

interface ProactivePartnerRailProps {
  isOpen: boolean;
  onToggle: () => void;
  critiques: ProactiveCritique[];
  overallImpression: string;
  isScanning: boolean;
  language: AppLanguage;
  onScanNow: () => void;
  onApplyCritique: (critique: ProactiveCritique) => void;
  onDismissCritique: (id: string) => void;
  onOpenFeedbackOnQuote: (targetQuote: string) => void;
  sensitivity: 'subtle' | 'active' | 'ondemand';
  onSetSensitivity: (sens: 'subtle' | 'active' | 'ondemand') => void;
}

export const ProactivePartnerRail: React.FC<ProactivePartnerRailProps> = ({
  isOpen,
  onToggle,
  critiques,
  overallImpression,
  isScanning,
  language,
  onScanNow,
  onApplyCritique,
  onDismissCritique,
  onOpenFeedbackOnQuote,
  sensitivity,
  onSetSensitivity,
}) => {
  const t = getT(language);
  const isArabic = language === 'ar';
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const getCategoryMeta = (cat: string) => {
    switch (cat) {
      case 'pacing':
        return {
          label: t.pacingCategory,
          icon: Zap,
          color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20',
        };
      case 'weak_argument':
        return {
          label: t.thesisCategory,
          icon: ShieldAlert,
          color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20',
        };
      case 'tone_drift':
        return {
          label: t.toneCategory,
          icon: Compass,
          color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20',
        };
      case 'punchline':
        return {
          label: t.punchlineCategory,
          icon: Flame,
          color: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20',
        };
      default:
        return {
          label: t.refinementCategory,
          icon: Sparkles,
          color: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20',
        };
    }
  };

  const activeCritiques = critiques.filter((c) => !c.dismissed);

  return (
    <>
      {/* Floating Toggle Pill when closed */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggle}
          className="fixed right-4 rtl:right-auto rtl:left-4 bottom-5 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full bg-stone-900/90 dark:bg-stone-800/95 text-stone-100 hover:text-white shadow-lg border border-stone-700/80 backdrop-blur-md transition-all hover:scale-102 active:scale-98"
        >
          <div className="relative">
            <Sparkles className="w-4 h-4 text-amber-400" />
            {activeCritiques.length > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            )}
          </div>
          <span className="text-xs font-medium">{t.thoughtPartner}</span>
          {activeCritiques.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300">
              {activeCritiques.length}
            </span>
          )}
        </button>
      )}

      {/* Rail Container */}
      <div
        dir={isArabic ? 'rtl' : 'ltr'}
        className={`fixed top-14 bottom-0 right-0 rtl:right-auto rtl:left-0 z-30 w-84 sm:w-96 bg-white/95 dark:bg-[#161614]/95 backdrop-blur-md border-l rtl:border-l-0 rtl:border-r border-stone-200 dark:border-stone-800 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : isArabic ? '-translate-x-full' : 'translate-x-full'
        }`}
      >
        {/* Rail Header */}
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50/60 dark:bg-stone-900/40">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                {t.thoughtPartner}
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {t.autonomousCritique}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onScanNow}
              disabled={isScanning}
              title={t.scanNow}
              className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-amber-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              title={t.proactiveFreq}
              className={`p-1.5 rounded-lg transition-colors ${
                showSettings
                  ? 'bg-stone-200 dark:bg-stone-800 text-stone-900 dark:text-stone-100'
                  : 'text-stone-500 dark:text-stone-400 hover:bg-stone-200/50 dark:hover:bg-stone-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggle}
              title="Close"
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Settings Sub-bar */}
        {showSettings && (
          <div className="p-3 bg-stone-100/80 dark:bg-stone-900/80 border-b border-stone-200 dark:border-stone-800 text-xs space-y-2 animate-in fade-in duration-150">
            <span className="font-semibold text-stone-700 dark:text-stone-300 block text-[11px]">
              {t.proactiveFreq}
            </span>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              {(['subtle', 'active', 'ondemand'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onSetSensitivity(mode)}
                  className={`py-1 px-2 rounded-md text-[11px] font-medium capitalize border transition-all ${
                    sensitivity === mode
                      ? 'bg-white dark:bg-stone-800 border-amber-500 text-amber-600 dark:text-amber-400 shadow-xs'
                      : 'border-stone-200 dark:border-stone-700 text-stone-500 hover:text-stone-800'
                  }`}
                >
                  {mode === 'subtle' ? t.subtle : mode === 'active' ? t.active : t.onDemand}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Overall Impression summary */}
        {overallImpression && (
          <div className="px-4 py-3 bg-amber-50/40 dark:bg-amber-950/15 border-b border-amber-100/80 dark:border-amber-900/30 flex items-start gap-2.5">
            <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed italic">
              "{overallImpression}"
            </p>
          </div>
        )}

        {/* Critiques List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {isScanning && activeCritiques.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <RotateCw className="w-6 h-6 animate-spin text-amber-500" />
              <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">
                {t.autonomousCritique}...
              </p>
            </div>
          ) : activeCritiques.length === 0 ? (
            <div className="py-12 px-4 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Check className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                {t.goodHarmony}
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400 max-w-xs">
                {t.harmonyDesc}
              </p>
              <button
                type="button"
                onClick={onScanNow}
                className="mt-2 text-xs px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-medium transition-colors"
              >
                {t.scanNow}
              </button>
            </div>
          ) : (
            activeCritiques.map((critique) => {
              const meta = getCategoryMeta(critique.category);
              const Icon = meta.icon;
              const isExpanded = expandedId === critique.id;

              return (
                <div
                  key={critique.id}
                  className="rounded-xl border border-stone-200/90 dark:border-stone-800 bg-stone-50/60 dark:bg-stone-900/40 overflow-hidden shadow-xs hover:border-stone-300 dark:hover:border-stone-700 transition-all"
                >
                  {/* Card Header */}
                  <div className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.color}`}
                      >
                        <Icon className="w-3 h-3" />
                        {meta.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDismissCritique(critique.id)}
                        className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 p-1"
                        title="Dismiss"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                      {critique.headline}
                    </h4>

                    {/* Target Quote */}
                    <div className={`p-2 rounded-lg bg-white dark:bg-stone-800/80 border border-stone-200/60 dark:border-stone-700/60 text-xs italic text-stone-600 dark:text-stone-300 line-clamp-2 ${isArabic ? 'font-editorial-ar' : 'font-editorial'}`}>
                      "{critique.targetQuote}"
                    </div>

                    {/* Editorial Thought */}
                    <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                      {critique.thought}
                    </p>

                    {/* Expand Diff Toggle */}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : critique.id)}
                      className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1 hover:underline pt-1"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" /> {t.hideRevision}
                        </>
                      ) : (
                        <>
                          <ChevronRight className="w-3.5 h-3.5" /> {t.previewRevision}
                        </>
                      )}
                    </button>
                  </div>

                  {/* Expanded Revision / Diff View */}
                  {isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-1 border-t border-stone-200/80 dark:border-stone-800/80 bg-white/60 dark:bg-stone-950/40">
                      <div className="mb-2">
                        <DiffViewer
                          original={critique.targetQuote}
                          revised={critique.suggestedReplacement}
                          keyShift={meta.label}
                        />
                      </div>
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div className="px-3.5 py-2 bg-stone-100/60 dark:bg-stone-800/40 border-t border-stone-200/70 dark:border-stone-800/70 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenFeedbackOnQuote(critique.targetQuote)}
                      className="text-[11px] font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 flex items-center gap-1"
                      title={t.weaveFeedback}
                    >
                      <MessageSquare className="w-3 h-3 text-amber-500" />
                      {t.weaveFeedback}
                    </button>

                    <button
                      type="button"
                      onClick={() => onApplyCritique(critique)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90 active:scale-98 transition-all shadow-xs"
                    >
                      <Check className="w-3 h-3 text-emerald-400 dark:text-emerald-600" />
                      {t.applyRevision}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
};

import React, { useState } from 'react';
import { DocumentSnapshot, AppLanguage } from '../types';
import { DiffViewer } from './DiffViewer';
import { getT } from '../utils/i18n';
import { History, RotateCcw, X, Clock } from 'lucide-react';

interface VersionHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  snapshots: DocumentSnapshot[];
  currentContent: string;
  language: AppLanguage;
  onRestoreSnapshot: (snapshot: DocumentSnapshot) => void;
  onDeleteSnapshot?: (id: string) => void;
}

export const VersionHistoryDrawer: React.FC<VersionHistoryDrawerProps> = ({
  isOpen,
  onClose,
  snapshots,
  currentContent,
  language,
  onRestoreSnapshot,
}) => {
  const t = getT(language);
  const isArabic = language === 'ar';

  const [selectedSnapshot, setSelectedSnapshot] = useState<DocumentSnapshot | null>(
    snapshots.length > 0 ? snapshots[0] : null
  );

  if (!isOpen) return null;

  return (
    <div
      dir={isArabic ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex justify-end rtl:justify-start bg-black/30 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#181816] h-full shadow-2xl border-l rtl:border-l-0 rtl:border-r border-stone-200 dark:border-stone-800 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50/60 dark:bg-stone-900/40">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-stone-200 dark:bg-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-300">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {t.timelineTitle}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {snapshots.length} {t.savedSnapshots}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Snapshots List */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r rtl:md:border-r-0 rtl:md:border-l border-stone-200 dark:border-stone-800 overflow-y-auto p-3 space-y-2">
            {snapshots.length === 0 ? (
              <div className="text-center py-10 px-3 text-xs text-stone-400">
                {t.noSnapshots}
              </div>
            ) : (
              snapshots.map((snap) => {
                const isSelected = selectedSnapshot?.id === snap.id;
                const dateStr = new Date(snap.timestamp).toLocaleTimeString(isArabic ? 'ar-SA' : 'en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });

                return (
                  <button
                    key={snap.id}
                    type="button"
                    onClick={() => setSelectedSnapshot(snap)}
                    className={`w-full text-left rtl:text-right p-2.5 rounded-xl text-xs transition-all border ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600 text-stone-900 dark:text-stone-100 shadow-xs'
                        : 'bg-stone-50/50 dark:bg-stone-900/30 border-stone-200/70 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500" />
                        {dateStr}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 line-clamp-2">
                      {snap.summary || 'Iteration snapshot'}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Comparison / Preview View */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-between">
            {selectedSnapshot ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200 dark:border-stone-800">
                  <div>
                    <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                      {t.comparingSnapshot}
                    </h4>
                    <span className="text-[11px] text-stone-500 dark:text-stone-400">
                      {selectedSnapshot.summary}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreSnapshot(selectedSnapshot);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 transition-colors shadow-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t.restoreVersion}
                  </button>
                </div>

                <DiffViewer
                  original={selectedSnapshot.content}
                  revised={currentContent}
                  keyShift={isArabic ? 'النسخة السابقة مقابل الحالية' : 'Historical Snapshot vs Current'}
                />
              </div>
            ) : (
              <div className="text-center py-20 text-xs text-stone-400">
                {t.comparingSnapshot}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

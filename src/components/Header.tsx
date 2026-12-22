import React, { useState } from 'react';
import { DocumentItem, AppLanguage } from '../types';
import { getT } from '../utils/i18n';
import {
  Sparkles,
  History,
  Download,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Type,
  FilePlus,
  FolderOpen,
  Sun,
  Moon,
  ChevronDown,
  Clock,
  Feather,
  Headphones,
  Languages,
} from 'lucide-react';

interface HeaderProps {
  documents: DocumentItem[];
  activeDocument: DocumentItem;
  onSelectDocument: (id: string) => void;
  onCreateNewDocument: () => void;
  onUpdateTitle: (newTitle: string) => void;
  fontMode: 'serif' | 'sans';
  onToggleFontMode: () => void;
  zenMode: boolean;
  onToggleZenMode: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  wordCount: number;
  readingTimeMinutes: number;
  onOpenMagicDraftModal: () => void;
  onOpenHistoryDrawer: () => void;
  onTogglePartnerRail: () => void;
  partnerCritiquesCount: number;
  isPartnerScanning: boolean;
  language: AppLanguage;
  onToggleLanguage: () => void;
  isReadAloudOpen: boolean;
  onToggleReadAloud: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  documents,
  activeDocument,
  onSelectDocument,
  onCreateNewDocument,
  onUpdateTitle,
  fontMode,
  onToggleFontMode,
  zenMode,
  onToggleZenMode,
  darkMode,
  onToggleDarkMode,
  wordCount,
  readingTimeMinutes,
  onOpenMagicDraftModal,
  onOpenHistoryDrawer,
  onTogglePartnerRail,
  partnerCritiquesCount,
  isPartnerScanning,
  language,
  onToggleLanguage,
  isReadAloudOpen,
  onToggleReadAloud,
}) => {
  const t = getT(language);
  const [docDropdownOpen, setDocDropdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(activeDocument.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setExportDropdownOpen(false);
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([activeDocument.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDocument.title.replace(/[^a-zA-Z0-9_\u0600-\u06FF-]/g, '_') || 'manuscript'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setExportDropdownOpen(false);
  };

  if (zenMode) {
    return (
      <div className="fixed top-3 right-4 rtl:right-auto rtl:left-4 z-40 flex items-center gap-2 opacity-35 hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={onToggleZenMode}
          className="p-2 rounded-xl bg-stone-900/80 dark:bg-stone-800/80 text-white backdrop-blur-md shadow-md hover:bg-stone-800 transition-all text-xs flex items-center gap-1.5"
          title={t.exitZen}
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.exitZen}</span>
        </button>
      </div>
    );
  }

  return (
    <header className="h-14 border-b border-stone-200/80 dark:border-stone-800/80 bg-white/80 dark:bg-[#141412]/80 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between sticky top-0 z-30 transition-colors">
      {/* Left: Brand + Document Switcher */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center font-display text-base font-bold shadow-xs">
            Æ
          </div>
          <span className="font-semibold text-sm tracking-tight hidden md:inline text-stone-900 dark:text-stone-100 font-sans-ui">
            {t.appName}
          </span>
        </div>

        <div className="h-4 w-px bg-stone-200 dark:bg-stone-800 hidden sm:block" />

        {/* Document Switcher Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setDocDropdownOpen(!docDropdownOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/80 transition-colors max-w-40 sm:max-w-64"
          >
            <FolderOpen className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            <span className="truncate">{activeDocument.title || t.untitled}</span>
            <ChevronDown className="w-3 h-3 text-stone-400 shrink-0" />
          </button>

          {docDropdownOpen && (
            <div className="absolute left-0 rtl:left-auto rtl:right-0 mt-1.5 w-68 bg-white dark:bg-stone-900 rounded-xl shadow-xl border border-stone-200 dark:border-stone-800 py-1.5 z-50 animate-in fade-in duration-100">
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                {t.manuscripts}
              </div>
              <div className="max-h-56 overflow-y-auto">
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      onSelectDocument(doc.id);
                      setDocDropdownOpen(false);
                    }}
                    className={`w-full text-left rtl:text-right px-3 py-2 text-xs flex items-center justify-between transition-colors ${
                      doc.id === activeDocument.id
                        ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 font-medium'
                        : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/60'
                    }`}
                  >
                    <span className="truncate pr-2 rtl:pr-0 rtl:pl-2">{doc.title || t.untitled}</span>
                    <span className="text-[10px] text-stone-400 shrink-0">
                      {doc.content.split(/\s+/).filter(Boolean).length} {t.words}
                    </span>
                  </button>
                ))}
              </div>
              <div className="border-t border-stone-100 dark:border-stone-800 mt-1 pt-1 px-1">
                <button
                  type="button"
                  onClick={() => {
                    onCreateNewDocument();
                    setDocDropdownOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors"
                >
                  <FilePlus className="w-3.5 h-3.5" />
                  {t.newManuscript}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: Live Stats */}
      <div className="hidden lg:flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
        <div className="flex items-center gap-1">
          <Feather className="w-3.5 h-3.5 text-stone-400" />
          <span>{wordCount.toLocaleString()} {t.words}</span>
        </div>
        <span className="text-stone-300 dark:text-stone-700">•</span>
        <div className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-stone-400" />
          <span>~{readingTimeMinutes} {t.minRead}</span>
        </div>
      </div>

      {/* Right: Actions & Tools */}
      <div className="flex items-center gap-1 sm:gap-1.5">
        {/* Language Switcher (EN / العربية) */}
        <button
          type="button"
          onClick={onToggleLanguage}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors text-stone-700 dark:text-stone-300"
          title="Switch Language / تبديل اللغة"
        >
          <Languages className="w-3.5 h-3.5 text-amber-500" />
          <span className="font-semibold">{language === 'en' ? 'العربية' : 'English'}</span>
        </button>

        {/* Read Aloud Button */}
        <button
          type="button"
          onClick={onToggleReadAloud}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
            isReadAloudOpen
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300 shadow-xs'
              : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
          title={t.readAloud}
        >
          <Headphones className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden sm:inline">{t.readAloud}</span>
        </button>

        {/* Proactive Partner Button */}
        <button
          type="button"
          onClick={onTogglePartnerRail}
          className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
            partnerCritiquesCount > 0
              ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-300 shadow-xs'
              : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
          title={t.thoughtPartner}
        >
          <Sparkles
            className={`w-3.5 h-3.5 ${
              isPartnerScanning ? 'animate-spin text-amber-500' : 'text-amber-500'
            }`}
          />
          <span className="hidden md:inline">{t.thoughtPartner}</span>
          {partnerCritiquesCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-500 text-white">
              {partnerCritiquesCount}
            </span>
          )}
        </button>

        {/* Magic Draft Synthesis */}
        <button
          type="button"
          onClick={onOpenMagicDraftModal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90 active:scale-98 transition-all shadow-xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
          <span className="hidden sm:inline">{t.magicDraft}</span>
        </button>

        {/* History Button */}
        <button
          type="button"
          onClick={onOpenHistoryDrawer}
          className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          title={t.timeline}
        >
          <History className="w-4 h-4" />
        </button>

        {/* Font Toggle */}
        <button
          type="button"
          onClick={onToggleFontMode}
          className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          title={fontMode === 'serif' ? t.fontEditorial : t.fontSans}
        >
          <Type className="w-4 h-4" />
        </button>

        {/* Dark Mode */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          title="Theme"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Zen Mode */}
        <button
          type="button"
          onClick={onToggleZenMode}
          className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          title={t.zenMode}
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {/* Export Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
            className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            title={t.export}
          >
            <Download className="w-4 h-4" />
          </button>

          {exportDropdownOpen && (
            <div className="absolute right-0 rtl:right-auto rtl:left-0 mt-1.5 w-44 bg-white dark:bg-stone-900 rounded-xl shadow-xl border border-stone-200 dark:border-stone-800 py-1.5 z-50 animate-in fade-in duration-100 text-xs">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="w-full text-left rtl:text-right px-3 py-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-between text-stone-700 dark:text-stone-300"
              >
                <span>{copied ? t.copied : t.copyMarkdown}</span>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-stone-400" />
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="w-full text-left rtl:text-right px-3 py-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-between text-stone-700 dark:text-stone-300"
              >
                <span>{t.downloadMd}</span>
                <Download className="w-3.5 h-3.5 text-stone-400" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

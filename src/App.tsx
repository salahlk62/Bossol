import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  DocumentItem,
  DocumentSnapshot,
  ProactiveCritique,
  AppLanguage,
} from './types';
import {
  getStoredDocuments,
  saveDocuments,
  getActiveDocId,
  setActiveDocId,
  getStoredLanguage,
  saveStoredLanguage,
  SAMPLE_DOCUMENTS,
} from './utils/storage';
import { getT } from './utils/i18n';
import { Header } from './components/Header';
import { Editor } from './components/Editor';
import { SelectionToolbar } from './components/SelectionToolbar';
import { InlineIterationModal } from './components/InlineIterationModal';
import { ProactivePartnerRail } from './components/ProactivePartnerRail';
import { MagicDraftModal } from './components/MagicDraftModal';
import { VersionHistoryDrawer } from './components/VersionHistoryDrawer';
import { ReadAloudBar } from './components/ReadAloudBar';

export default function App() {
  // Language & i18n
  const [language, setLanguage] = useState<AppLanguage>(getStoredLanguage);
  const t = getT(language);

  // Document State
  const [documents, setDocuments] = useState<DocumentItem[]>(getStoredDocuments);
  const [activeDocId, setActiveDocIdState] = useState<string>(getActiveDocId);

  // Active Document resolution
  const activeDocument =
    documents.find((d) => d.id === activeDocId) || documents[0] || SAMPLE_DOCUMENTS[0];

  // Editor Preferences
  const [fontMode, setFontMode] = useState<'serif' | 'sans'>('serif');
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Selection & Inline Iteration State
  const [selectedText, setSelectedText] = useState('');
  const [enclosingParagraph, setEnclosingParagraph] = useState('');
  const [contextBefore, setContextBefore] = useState('');
  const [contextAfter, setContextAfter] = useState('');
  const [toolbarCoords, setToolbarCoords] = useState<{ top: number; left: number } | null>(null);
  const [isInlineModalOpen, setIsInlineModalOpen] = useState(false);
  const [isTransforming, setIsTransforming] = useState(false);

  // Proactive Partner State (default to ondemand to protect free tier quota)
  const [proactiveCritiques, setProactiveCritiques] = useState<ProactiveCritique[]>([]);
  const [overallImpression, setOverallImpression] = useState('');
  const [isPartnerScanning, setIsPartnerScanning] = useState(false);
  const [partnerRailOpen, setPartnerRailOpen] = useState(false);
  const [partnerSensitivity, setPartnerSensitivity] = useState<'subtle' | 'active' | 'ondemand'>('ondemand');
  const lastScannedContentRef = useRef<string>('');

  // Modals & Read Aloud
  const [isMagicDraftOpen, setIsMagicDraftOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isReadAloudOpen, setIsReadAloudOpen] = useState(false);
  const [spokenSentence, setSpokenSentence] = useState('');

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), 3500);
  };

  // Sync Language and Direction on <html>
  useEffect(() => {
    saveStoredLanguage(language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  const handleToggleLanguage = () => {
    const nextLang: AppLanguage = language === 'en' ? 'ar' : 'en';
    setLanguage(nextLang);
    // Find sample doc in target language if current doc doesn't match
    const matchingDoc = documents.find((d) =>
      nextLang === 'ar' ? /[\u0600-\u06FF]/.test(d.content) : !/[\u0600-\u06FF]/.test(d.content)
    );
    if (matchingDoc) {
      handleSelectDocument(matchingDoc.id);
    }
    showToast(nextLang === 'ar' ? 'تم تفعيل اللغة العربية' : 'Switched to English');
  };

  // Sync dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Sync documents to localStorage
  useEffect(() => {
    saveDocuments(documents);
  }, [documents]);

  // Document management helpers
  const handleSelectDocument = (id: string) => {
    setActiveDocIdState(id);
    setActiveDocId(id);
    setSelectedText('');
    setToolbarCoords(null);
    setSpokenSentence('');
  };

  const handleCreateNewDocument = () => {
    const isAr = language === 'ar';
    const newDoc: DocumentItem = {
      id: `doc-${Date.now()}`,
      title: isAr ? 'مخطوطة جديدة' : 'Untitled Manuscript',
      content: isAr ? '# مخطوطة جديدة\n\nابدأ فكرتك هنا...' : '# Untitled Manuscript\n\nBegin your thinking here...',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      genre: 'essay',
      tone: 'thoughtful',
      snapshots: [],
    };
    const updated = [newDoc, ...documents];
    setDocuments(updated);
    setActiveDocIdState(newDoc.id);
    setActiveDocId(newDoc.id);
    showToast(isAr ? 'تم إنشاء مخطوطة جديدة' : 'Created new manuscript.');
  };

  const handleUpdateContent = (newContent: string) => {
    let newTitle = activeDocument.title;
    const lines = newContent.trim().split('\n');
    if (lines[0]?.startsWith('# ')) {
      newTitle = lines[0].replace(/^#\s+/, '').trim();
    }

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === activeDocument.id
          ? { ...d, content: newContent, title: newTitle, updatedAt: Date.now() }
          : d
      )
    );
  };

  const handleApplyChanges = (newFullDoc: string, summary: string) => {
    const newSnapshot: DocumentSnapshot = {
      id: `snap-${Date.now()}`,
      timestamp: Date.now(),
      content: activeDocument.content,
      title: activeDocument.title,
      summary,
    };

    let newTitle = activeDocument.title;
    const lines = newFullDoc.trim().split('\n');
    if (lines[0]?.startsWith('# ')) {
      newTitle = lines[0].replace(/^#\s+/, '').trim();
    }

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === activeDocument.id
          ? {
              ...d,
              content: newFullDoc,
              title: newTitle,
              updatedAt: Date.now(),
              snapshots: [newSnapshot, ...(d.snapshots || [])],
            }
          : d
      )
    );

    showToast(`${language === 'ar' ? 'تم التطبيق' : 'Applied'}: ${summary}`);
    setSelectedText('');
    setToolbarCoords(null);
  };

  const handleRestoreSnapshot = (snapshot: DocumentSnapshot) => {
    handleApplyChanges(
      snapshot.content,
      language === 'ar'
        ? `استعادة النسخة السابقة من ${new Date(snapshot.timestamp).toLocaleTimeString('ar-SA')}`
        : `Restored version from ${new Date(snapshot.timestamp).toLocaleTimeString()}`
    );
  };

  // Quick Action execution from selection toolbar
  const handleQuickTransform = async (action: string) => {
    if (!selectedText.trim()) return;

    setIsTransforming(true);
    try {
      const response = await fetch('/api/quick-transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selection: selectedText,
          action,
          fullText: activeDocument.content,
        }),
      });

      if (!response.ok) {
        throw new Error('Quick transform failed.');
      }

      const data = await response.json();
      if (data.revised && data.revised !== selectedText) {
        const updatedDoc = activeDocument.content.replace(selectedText, data.revised);
        handleApplyChanges(updatedDoc, `${action}: "${data.explanation}"`);
      }
    } catch (err: any) {
      console.error(err);
      showToast(language === 'ar' ? 'تعذر التحويل اللغوي مؤقتاً.' : 'Transformation failed. Please try again.');
    } finally {
      setIsTransforming(false);
    }
  };

  // Trigger Proactive Critique Scan (Safeguarded against repeated / rapid calls)
  const triggerProactiveScan = useCallback(async () => {
    const text = activeDocument.content;
    if (!text || text.trim().length < 60) return;

    // Skip if unchanged
    if (lastScannedContentRef.current === text) {
      setPartnerRailOpen(true);
      return;
    }

    setIsPartnerScanning(true);
    try {
      const response = await fetch('/api/proactive-critique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentText: text,
          title: activeDocument.title,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        lastScannedContentRef.current = text;
        setProactiveCritiques(data.critiques || []);
        if (data.overallImpression) {
          setOverallImpression(data.overallImpression);
        }
      }
    } catch (e) {
      console.error('Proactive scan error:', e);
    } finally {
      setIsPartnerScanning(false);
    }
  }, [activeDocument.content, activeDocument.title]);

  // Conservative background proactive scan: only runs if user explicitly opted into 'active' sensitivity
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (partnerSensitivity === 'ondemand') return;

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      triggerProactiveScan();
    }, 15000); // 15s gentle debounce to conserve quota

    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, [activeDocument.content, triggerProactiveScan, partnerSensitivity]);

  const handleApplyCritique = (critique: ProactiveCritique) => {
    if (!critique.targetQuote || !critique.suggestedReplacement) return;
    if (activeDocument.content.includes(critique.targetQuote)) {
      const updated = activeDocument.content.replace(
        critique.targetQuote,
        critique.suggestedReplacement
      );
      handleApplyChanges(updated, `${t.thoughtPartner}: ${critique.headline}`);
      setProactiveCritiques((prev) => prev.filter((c) => c.id !== critique.id));
    }
  };

  const handleDismissCritique = (id: string) => {
    setProactiveCritiques((prev) => prev.filter((c) => c.id !== id));
  };

  const handleOpenFeedbackOnQuote = (quote: string) => {
    setSelectedText(quote);
    setEnclosingParagraph(quote);
    setIsInlineModalOpen(true);
  };

  const handleTriggerInlineForParagraph = (paragraphText: string) => {
    setSelectedText(paragraphText);
    setEnclosingParagraph(paragraphText);
    setIsInlineModalOpen(true);
  };

  // Word count & reading time
  const words = activeDocument.content.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 220));

  return (
    <div className="min-h-screen bg-[#FBFBFA] dark:bg-[#111110] text-[#1E1E1E] dark:text-[#E8E8E6] transition-colors flex flex-col font-sans-ui">
      {/* Top Application Header */}
      <Header
        documents={documents}
        activeDocument={activeDocument}
        onSelectDocument={handleSelectDocument}
        onCreateNewDocument={handleCreateNewDocument}
        onUpdateTitle={(title) => {
          setDocuments((prev) =>
            prev.map((d) => (d.id === activeDocument.id ? { ...d, title } : d))
          );
        }}
        fontMode={fontMode}
        onToggleFontMode={() => setFontMode((f) => (f === 'serif' ? 'sans' : 'serif'))}
        zenMode={zenMode}
        onToggleZenMode={() => setZenMode((z) => !z)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        wordCount={wordCount}
        readingTimeMinutes={readingTimeMinutes}
        onOpenMagicDraftModal={() => setIsMagicDraftOpen(true)}
        onOpenHistoryDrawer={() => setIsHistoryOpen(true)}
        onTogglePartnerRail={() => setPartnerRailOpen((r) => !r)}
        partnerCritiquesCount={proactiveCritiques.length}
        isPartnerScanning={isPartnerScanning}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        isReadAloudOpen={isReadAloudOpen}
        onToggleReadAloud={() => setIsReadAloudOpen((prev) => !prev)}
      />

      {/* Main Distraction-Free Manuscript Canvas */}
      <main className="flex-1 flex justify-center relative">
        <Editor
          content={activeDocument.content}
          onChangeContent={handleUpdateContent}
          fontMode={fontMode}
          zenMode={zenMode}
          language={language}
          spokenSentence={spokenSentence}
          onSelectionChange={(sel, para, before, after, coords) => {
            setSelectedText(sel);
            setEnclosingParagraph(para);
            setContextBefore(before);
            setContextAfter(after);
            setToolbarCoords(coords);
          }}
          onTriggerInlineForParagraph={handleTriggerInlineForParagraph}
          proactiveCritiques={proactiveCritiques}
          onOpenCritiqueQuote={handleOpenFeedbackOnQuote}
        />
      </main>

      {/* Floating Selection Toolbar on Highlight */}
      <SelectionToolbar
        position={toolbarCoords}
        selectedText={selectedText}
        onOpenFeedbackModal={() => setIsInlineModalOpen(true)}
        onQuickTransform={handleQuickTransform}
        isTransforming={isTransforming}
        language={language}
      />

      {/* Inline Iteration Modal: The Core Chat-Eliminating Workflow */}
      <InlineIterationModal
        isOpen={isInlineModalOpen}
        onClose={() => setIsInlineModalOpen(false)}
        selectedText={selectedText}
        enclosingParagraph={enclosingParagraph}
        fullDocumentText={activeDocument.content}
        contextBefore={contextBefore}
        contextAfter={contextAfter}
        language={language}
        onApplyChanges={handleApplyChanges}
      />

      {/* Proactive Thought Partner Rail */}
      <ProactivePartnerRail
        isOpen={partnerRailOpen}
        onToggle={() => setPartnerRailOpen((r) => !r)}
        critiques={proactiveCritiques}
        overallImpression={overallImpression}
        isScanning={isPartnerScanning}
        language={language}
        onScanNow={triggerProactiveScan}
        onApplyCritique={handleApplyCritique}
        onDismissCritique={handleDismissCritique}
        onOpenFeedbackOnQuote={handleOpenFeedbackOnQuote}
        sensitivity={partnerSensitivity}
        onSetSensitivity={setPartnerSensitivity}
      />

      {/* Magic Draft Synthesis Modal (Prompt + Attachments) */}
      <MagicDraftModal
        isOpen={isMagicDraftOpen}
        onClose={() => setIsMagicDraftOpen(false)}
        language={language}
        onDraftGenerated={(title, content, notes) => {
          const newDoc: DocumentItem = {
            id: `doc-${Date.now()}`,
            title: title || (language === 'ar' ? 'مسودة منسوجة' : 'Synthesized Manuscript'),
            content,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            genre: 'essay',
            tone: 'thoughtful',
            snapshots: [
              {
                id: `snap-${Date.now()}`,
                timestamp: Date.now(),
                content,
                title: title || (language === 'ar' ? 'مسودة منسوجة' : 'Synthesized Manuscript'),
                summary: language === 'ar' ? 'صياغة المسودة السحرية الأولى' : 'Initial Magic Draft synthesis',
              },
            ],
          };
          setDocuments((prev) => [newDoc, ...prev]);
          setActiveDocIdState(newDoc.id);
          setActiveDocId(newDoc.id);
          showToast(language === 'ar' ? 'تمت صياغة المسودة بنجاح' : 'Draft synthesized. Thought partner ready.');
          if (notes) {
            setOverallImpression(notes);
            setPartnerRailOpen(true);
          }
        }}
      />

      {/* Timeline & Version History Drawer */}
      <VersionHistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        snapshots={activeDocument.snapshots || []}
        currentContent={activeDocument.content}
        language={language}
        onRestoreSnapshot={handleRestoreSnapshot}
      />

      {/* Read Aloud Floating Audio Dock */}
      <ReadAloudBar
        isOpen={isReadAloudOpen}
        onClose={() => {
          setIsReadAloudOpen(false);
          setSpokenSentence('');
        }}
        content={activeDocument.content}
        selectedText={selectedText}
        language={language}
        onActiveSentenceChange={(sentence) => setSpokenSentence(sentence)}
      />

      {/* Subtle Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-stone-900/90 dark:bg-stone-800/95 text-white text-xs font-medium shadow-xl border border-stone-700/60 backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-150">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

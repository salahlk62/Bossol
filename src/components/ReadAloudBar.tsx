import React, { useState, useEffect, useRef } from 'react';
import { AppLanguage } from '../types';
import { getT } from '../utils/i18n';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  Square,
  FastForward,
  X,
  Sparkles,
  Headphones,
  Check,
  ChevronDown,
} from 'lucide-react';

interface ReadAloudBarProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  selectedText?: string;
  language: AppLanguage;
  onActiveSentenceChange?: (sentence: string, index: number) => void;
}

export const ReadAloudBar: React.FC<ReadAloudBarProps> = ({
  isOpen,
  onClose,
  content,
  selectedText,
  language,
  onActiveSentenceChange,
}) => {
  const t = getT(language);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [targetScope, setTargetScope] = useState<'selection' | 'full'>(
    selectedText && selectedText.length > 10 ? 'selection' : 'full'
  );
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(0);
  const [sentences, setSentences] = useState<string[]>([]);
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Split text into meaningful sentences
  const prepareSentences = (text: string) => {
    const raw = text.replace(/^#+\s+/gm, '').trim();
    // Split on period, exclamation, question mark, or arabic question mark/full stop
    const parts = raw
      .split(/(?<=[.!?؟\n])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    return parts.length > 0 ? parts : [raw];
  };

  // Load system voices
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      const allVoices = window.speechSynthesis.getVoices();
      setAvailableVoices(allVoices);

      // Default voice matching language
      const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(content);
      const langPrefix = isArabic ? 'ar' : 'en';

      const match =
        allVoices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
        allVoices.find((v) => v.default) ||
        allVoices[0] ||
        null;
      setSelectedVoice(match);
    };

    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [language, content]);

  // Update target scope when selection changes
  useEffect(() => {
    if (selectedText && selectedText.length > 10) {
      setTargetScope('selection');
    }
  }, [selectedText]);

  // Handle Play
  const handlePlay = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }

    // Stop any existing utterance
    window.speechSynthesis.cancel();

    const targetText =
      targetScope === 'selection' && selectedText && selectedText.length > 5
        ? selectedText
        : content;

    const parsedSentences = prepareSentences(targetText);
    setSentences(parsedSentences);
    setCurrentSentenceIndex(0);

    const utterance = new SpeechSynthesisUtterance(targetText);
    utterance.rate = speed;
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    // Attempt to set matching language if not explicitly voice-selected
    const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(targetText);
    utterance.lang = isArabic ? 'ar-SA' : 'en-US';

    utterance.onstart = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentSentenceIndex(0);
      if (onActiveSentenceChange) onActiveSentenceChange('', -1);
    };

    utterance.onerror = (e) => {
      console.warn('Speech synthesis error:', e);
      setIsPlaying(false);
      setIsPaused(false);
    };

    utterance.onboundary = (e) => {
      // Estimate current sentence based on char index
      if (e.name === 'sentence' || e.name === 'word') {
        const charIdx = e.charIndex;
        let cumulative = 0;
        for (let i = 0; i < parsedSentences.length; i++) {
          cumulative += parsedSentences[i].length + 1;
          if (charIdx <= cumulative) {
            setCurrentSentenceIndex(i);
            if (onActiveSentenceChange) {
              onActiveSentenceChange(parsedSentences[i], i);
            }
            break;
          }
        }
      }
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  };

  // Handle Pause
  const handlePause = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      setIsPlaying(false);
    }
  };

  // Handle Stop
  const handleStop = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentSentenceIndex(0);
      if (onActiveSentenceChange) onActiveSentenceChange('', -1);
    }
  };

  // Change Speed
  const handleSpeedChange = (newSpeed: number) => {
    setSpeed(newSpeed);
    if (isPlaying) {
      handleStop();
      setTimeout(handlePlay, 100);
    }
  };

  // Cleanup on unmount or close
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!isOpen) return null;

  const relevantVoices = availableVoices.filter((v) => {
    const isArabic = language === 'ar' || /[\u0600-\u06FF]/.test(content);
    return isArabic
      ? v.lang.toLowerCase().startsWith('ar')
      : v.lang.toLowerCase().startsWith('en');
  });

  const displayVoices = relevantVoices.length > 0 ? relevantVoices : availableVoices.slice(0, 10);

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl bg-white/95 dark:bg-[#181816]/95 backdrop-blur-xl border border-stone-200 dark:border-stone-800 rounded-2xl shadow-2xl p-3 sm:p-4 text-stone-900 dark:text-stone-100 transition-all animate-in slide-in-from-bottom-3 duration-200">
      {/* Top Banner / Editorial Coaching Note */}
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-stone-200/70 dark:border-stone-800/70 text-xs">
        <div className="flex items-center gap-2 text-stone-600 dark:text-stone-400">
          <Headphones className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="font-semibold text-stone-800 dark:text-stone-200">
            {t.readAloud}
          </span>
          <span className="text-[11px] text-stone-400 hidden sm:inline">
            — {t.speechCatchIssues}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            handleStop();
            onClose();
          }}
          className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
          title="Close read aloud"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Player Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Play/Pause/Stop & Animated Wave */}
        <div className="flex items-center gap-2">
          {!isPlaying ? (
            <button
              type="button"
              onClick={handlePlay}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 shadow-md hover:scale-105 active:scale-95 transition-all"
              title="Play"
            >
              <Play className="w-4 h-4 fill-current ml-0.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePause}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-amber-500 text-stone-950 shadow-md hover:scale-105 active:scale-95 transition-all"
              title="Pause"
            >
              <Pause className="w-4 h-4 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={handleStop}
            disabled={!isPlaying && !isPaused}
            className="flex items-center justify-center w-8 h-8 rounded-full bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-40 transition-colors"
            title="Stop"
          >
            <Square className="w-3.5 h-3.5" />
          </button>

          {/* Equalizer Waveform indicator */}
          <div className="flex items-center gap-1 h-5 px-2">
            {[12, 18, 14, 22, 10].map((h, i) => (
              <span
                key={i}
                className={`w-1 rounded-full bg-amber-500 transition-all duration-200 ${
                  isPlaying ? 'animate-pulse' : 'opacity-30'
                }`}
                style={{
                  height: isPlaying ? `${h}px` : '4px',
                  animationDelay: `${i * 120}ms`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Scope Selector: Selection vs Full Draft */}
        <div className="flex items-center bg-stone-100 dark:bg-stone-800/80 p-0.5 rounded-lg border border-stone-200/60 dark:border-stone-700/60 text-xs">
          {selectedText && selectedText.length > 5 && (
            <button
              type="button"
              onClick={() => {
                setTargetScope('selection');
                if (isPlaying) {
                  handleStop();
                }
              }}
              className={`px-2.5 py-1 rounded-md transition-all ${
                targetScope === 'selection'
                  ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-semibold'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
              }`}
            >
              {t.readSelection}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setTargetScope('full');
              if (isPlaying) {
                handleStop();
              }
            }}
            className={`px-2.5 py-1 rounded-md transition-all ${
              targetScope === 'full'
                ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs font-semibold'
                : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            {t.readFull}
          </button>
        </div>

        {/* Speed Controls */}
        <div className="flex items-center gap-1 text-xs">
          <span className="text-stone-400 text-[11px] font-medium mr-1">{t.speed}:</span>
          {[0.85, 1, 1.25, 1.5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSpeedChange(s)}
              className={`px-2 py-0.5 rounded-md font-mono text-[11px] transition-colors ${
                speed === s
                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/30'
                  : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Voice Selector Dropdown */}
        {displayVoices.length > 1 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowVoiceMenu(!showVoiceMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs border border-stone-200 dark:border-stone-700 hover:bg-stone-200 dark:hover:bg-stone-700/80 transition-colors max-w-36"
            >
              <Volume2 className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span className="truncate">{selectedVoice?.name || t.voice}</span>
              <ChevronDown className="w-3 h-3 text-stone-400 shrink-0" />
            </button>

            {showVoiceMenu && (
              <div className="absolute right-0 bottom-full mb-2 w-56 max-h-52 overflow-y-auto bg-white dark:bg-stone-900 rounded-xl shadow-xl border border-stone-200 dark:border-stone-800 py-1 z-50 text-xs">
                {displayVoices.map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => {
                      setSelectedVoice(v);
                      setShowVoiceMenu(false);
                      if (isPlaying) {
                        handleStop();
                      }
                    }}
                    className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors ${
                      selectedVoice?.name === v.name
                        ? 'text-amber-600 dark:text-amber-400 font-semibold'
                        : 'text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <span className="truncate pr-2">{v.name}</span>
                    <span className="text-[10px] text-stone-400 shrink-0 uppercase">{v.lang.slice(0, 5)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Currently spoken sentence highlight preview */}
      {isPlaying && sentences.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-stone-200/60 dark:border-stone-800/60 text-xs text-stone-600 dark:text-stone-300 font-editorial italic truncate">
          <span className="text-amber-500 font-bold mr-1">“</span>
          {sentences[currentSentenceIndex] || '...'}
          <span className="text-amber-500 font-bold ml-1">”</span>
        </div>
      )}
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { AttachmentFile, AppLanguage } from '../types';
import { getT } from '../utils/i18n';
import {
  Sparkles,
  Upload,
  FileText,
  Image as ImageIcon,
  X,
  Loader2,
  BookOpen,
  Feather,
  Zap,
  Flame,
} from 'lucide-react';

interface MagicDraftModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: AppLanguage;
  onDraftGenerated: (title: string, content: string, notes: string) => void;
}

export const MagicDraftModal: React.FC<MagicDraftModalProps> = ({
  isOpen,
  onClose,
  language,
  onDraftGenerated,
}) => {
  const t = getT(language);
  const isArabic = language === 'ar';

  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [genre, setGenre] = useState('essay');
  const [tone, setTone] = useState('thoughtful');
  const [targetLength, setTargetLength] = useState('standard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const genres = isArabic
    ? [
        { id: 'essay', label: 'مقال فكري تحليلي', icon: BookOpen },
        { id: 'article', label: 'استكشاف استقصائي عميق', icon: Feather },
        { id: 'thought_leadership', label: 'رأي قيادي ونقدي', icon: Zap },
        { id: 'manifesto', label: 'مانيفستو ورؤية جريئة', icon: Flame },
      ]
    : [
        { id: 'essay', label: 'Philosophical Essay', icon: BookOpen },
        { id: 'article', label: 'Deep Dive Article', icon: Feather },
        { id: 'thought_leadership', label: 'Thought Leadership', icon: Zap },
        { id: 'manifesto', label: 'Bold Manifesto', icon: Flame },
      ];

  const tones = isArabic
    ? [
        { id: 'thoughtful', label: 'أدبي وتأملي رصين' },
        { id: 'sharp', label: 'حاسم ومركّز' },
        { id: 'provocative', label: 'جريء ومحفّز للجدل' },
        { id: 'conversational', label: 'حواري دافئ' },
      ]
    : [
        { id: 'thoughtful', label: 'Thoughtful & Literary' },
        { id: 'sharp', label: 'Razor Sharp & Concise' },
        { id: 'provocative', label: 'Provocative & Bold' },
        { id: 'conversational', label: 'Conversational' },
      ];

  const sampleStarters = isArabic
    ? [
        'لماذا أصبحت مهارة التمييز والنقد أهم من مهارة التوليد السريع في عصر الذكاء الاصطناعي؟',
        'العمارة الهادئة للعمل العميق: كيف سرقت أدوات الإنتاجية لحظات الصمت الإبداعي؟',
        'نهاية عصر الشات الرتيب: لماذا يجب أن تتحول واجهات البرمجيات إلى شركاء فكر مدمجين؟',
      ]
    : [
        'Why the most important human skill in the age of intelligence is discernment, not generation',
        'How modern productivity tools inverted our relationship with deep silence and creative incubation',
        'A sharp breakdown on why software interfaces must evolve from chat prompts to ambient thought collaborators',
      ];

  const handleFileUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const isImg = file.type.startsWith('image/');
      const reader = new FileReader();

      if (isImg) {
        reader.onload = (e) => {
          setAttachments((prev) => [
            ...prev,
            {
              id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              type: 'image',
              mimeType: file.type,
              size: file.size,
              data: e.target?.result as string,
            },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        reader.onload = (e) => {
          setAttachments((prev) => [
            ...prev,
            {
              id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              type: 'text',
              mimeType: file.type || 'text/plain',
              size: file.size,
              text: e.target?.result as string,
            },
          ]);
        };
        reader.readAsText(file);
      }
    });
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && attachments.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/generate-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          attachments,
          genre,
          tone,
          targetLength,
          language,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to synthesize draft.');
      }

      const data = await response.json();
      onDraftGenerated(data.title, data.content, data.thoughtPartnerNotes);
      onClose();
    } catch (err: any) {
      console.error('Draft error:', err);
      setError(err.message || 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir={isArabic ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-[#181816] rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50/70 dark:bg-stone-900/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {t.synthesizeTitle}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {t.synthesizeDesc}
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
          {/* Prompt Textarea */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              {t.explorePrompt}
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              placeholder={t.promptPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 placeholder-stone-400 dark:placeholder-stone-500 text-sm focus:outline-hidden focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all resize-none"
            />

            {/* Quick Starters */}
            <div className="mt-2 space-y-1">
              <span className="text-[11px] text-stone-400 font-medium">{t.inspirationPrompts}</span>
              <div className="flex flex-col gap-1">
                {sampleStarters.map((starter, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPrompt(starter)}
                    className="text-left rtl:text-right text-xs text-stone-600 dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 hover:underline truncate"
                  >
                    ↳ {starter}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Attachments Section */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              {t.attachmentsLabel}
            </label>

            {/* Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileUpload(e.dataTransfer.files);
              }}
              className="border-2 border-dashed border-stone-300 dark:border-stone-700 hover:border-amber-500 dark:hover:border-amber-500/80 rounded-xl p-4 text-center cursor-pointer transition-colors bg-stone-50/50 dark:bg-stone-900/30"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.md,.json,.csv,.pdf,image/*"
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
              />
              <Upload className="w-5 h-5 mx-auto text-stone-400 mb-1" />
              <p className="text-xs font-medium text-stone-700 dark:text-stone-300">
                {t.dropzoneText}
              </p>
              <p className="text-[11px] text-stone-400">
                {t.dropzoneSub}
              </p>
            </div>

            {/* Attachment Chips */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-200"
                  >
                    {att.type === 'image' ? (
                      <ImageIcon className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-sky-500" />
                    )}
                    <span className="font-medium truncate max-w-40">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttachment(att.id)}
                      className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 ml-1 rtl:ml-0 rtl:mr-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Formats & Tones */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                {t.format}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {genres.map((g) => {
                  const Icon = g.icon;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGenre(g.id)}
                      className={`flex items-center gap-1.5 p-2 rounded-lg text-xs font-medium border text-left rtl:text-right transition-all ${
                        genre === g.id
                          ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-900 dark:text-amber-200'
                          : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                      <span className="truncate">{g.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                {t.tone}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {tones.map((tItem) => (
                  <button
                    key={tItem.id}
                    type="button"
                    onClick={() => setTone(tItem.id)}
                    className={`p-2 rounded-lg text-xs font-medium border text-left rtl:text-right truncate transition-all ${
                      tone === tItem.id
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-900 dark:text-amber-200'
                        : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {tItem.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Length */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              {t.draftDepth}
            </label>
            <div className="flex gap-2">
              {[
                { id: 'short', label: t.briefLength },
                { id: 'standard', label: t.standardLength },
                { id: 'deep', label: t.deepLength },
              ].map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setTargetLength(l.id)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium border transition-all text-center ${
                    targetLength === l.id
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500 text-amber-900 dark:text-amber-200'
                      : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {l.label}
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
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-900/40 flex items-center justify-between">
          <div className="text-xs text-stone-500 dark:text-stone-400">
            {t.thoughtPartner}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading || (!prompt.trim() && attachments.length === 0)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90 active:scale-98 transition-all disabled:opacity-50 disabled:pointer-events-none shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {t.generatingDraft}
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                  {t.synthesizeButton}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

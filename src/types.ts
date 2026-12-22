export interface DocumentSnapshot {
  id: string;
  timestamp: number;
  content: string;
  title: string;
  summary: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  genre: 'essay' | 'article' | 'manifesto' | 'critique' | 'story' | 'note';
  tone: string;
  snapshots: DocumentSnapshot[];
}

export type RewriteScope = 'line' | 'paragraph' | 'document';

export interface ProactiveCritique {
  id: string;
  category: 'pacing' | 'weak_argument' | 'tone_drift' | 'repetition' | 'punchline' | 'flow';
  targetQuote: string;
  headline: string;
  thought: string;
  suggestedReplacement: string;
  scope: 'sentence' | 'paragraph';
  dismissed?: boolean;
}

export interface AttachmentFile {
  id: string;
  name: string;
  type: string;
  mimeType: string;
  size: number;
  data?: string; // base64
  text?: string; // text content
}

export interface InlineIterationResult {
  rewrittenSnippet: string;
  fullRewrittenDocument: string;
  rationale: string;
  keyShift: string;
  diffInfo: {
    originalWordsCount: number;
    updatedWordsCount: number;
    original: string;
    updated: string;
  };
}

export interface DiffPart {
  type: 'added' | 'removed' | 'unchanged';
  value: string;
}

export type AppLanguage = 'en' | 'ar';

export interface SpeechPlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  rate: number;
  activeSentenceIndex: number;
  totalSentences: number;
  activeText: string;
}


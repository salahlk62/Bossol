import { DocumentItem, AppLanguage } from '../types';

const STORAGE_KEY = 'aetheria_manuscripts_v2';
const ACTIVE_DOC_ID_KEY = 'aetheria_active_id_v2';
const LANGUAGE_KEY = 'aetheria_lang_v1';

export const SAMPLE_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc-arabic-thought',
    title: 'العمارة الهادئة للفكر المكتوب',
    createdAt: Date.now() - 3600000 * 20,
    updatedAt: Date.now() - 3600000 * 1,
    genre: 'essay',
    tone: 'philosophical',
    content: `# العمارة الهادئة للفكر المكتوب

ليست الكتابة مجرد تدوين لأفكار تشكلت سلفاً في الذهن؛ بل هي الوسيط المادي الذي يحدث من خلاله التفكير ذاته. حين نقف أمام صفحة بيضاء، لا نقوم بمجرد نسخ محاضرة تجري في رؤوسنا، بل نتلمس طريقنا في عتمة حدسنا الخاص، نختبر الكلمات كأحجار عبور فوق نهر غير مألوف.

تتعامل معظم أدوات الذكاء الاصطناعي المعاصرة مع النثر كشحنة بضائع: تضغط على زر، وتحدد خمس نقاط، فتستلم حاوية من الجمل الرمادية الباهتة. ويتحول الكاتب إلى مجرد مراقب في رصيف تفريغ، يتأمل فقرات نمطية ويتساءل لماذا لا ينبض أي منها بالحياة.

لبناء تجربة فكرية أصيلة، يجب أن تنقلب العلاقة رأساً على عقب. لا ينبغي للآلة أن تلغي عناء العقل الإنساني في عزلته الخصبة؛ بل يجب أن تعمل كلوح صدى يدفع الفكرة إلى مداها الأقصى. عندما تتردد الحجة، ينبغي لها أن تهمس في الهامش باقتراح دقيق. وحين تبدو البداية مترددة، تدفع الكاتب ليبلغ الصميم دون دوران.

إن مستقبل الكتابة لا يكمن في توليد النصوص آلياً، بل في تضخيم الوضوح الإنساني وصقل البصيرة.`,
    snapshots: [
      {
        id: 'snap-ar-1',
        timestamp: Date.now() - 3600000 * 1,
        title: 'العمارة الهادئة للفكر المكتوب',
        summary: 'المسودة الأولى حول الشراكة الفكرية والكتابة باللغة العربية',
        content: `# العمارة الهادئة للفكر المكتوب\n\nليست الكتابة مجرد تدوين لأفكار تشكلت سلفاً...`,
      },
    ],
  },
  {
    id: 'doc-magic-thinking',
    title: 'The Second Age of Written Thought',
    createdAt: Date.now() - 3600000 * 24,
    updatedAt: Date.now() - 3600000 * 2,
    genre: 'essay',
    tone: 'philosophical',
    content: `# The Second Age of Written Thought

Writing is not the recording of already-formed thoughts; it is the physical medium through which thinking occurs. When we sit before an empty canvas, we do not simply transcribe a lecture occurring in our heads. Rather, we grope through the dark of our own intuitions, testing words like stepping stones across an unfamiliar river.

Most contemporary AI writing tools treat prose like a cargo shipment: you press a button, specify five bullet points, and receive a container of beige sentences. The writer is relegated to an inspector at a loading dock, peering at generic paragraphs and wondering why none of it feels alive.

To build something genuine, the relationship must invert. The AI should not replace the solitary friction of the mind; it must act as a sounding board that pushes back. When an argument falters, it should murmur in the margin. When an opening hook feels timid, it should challenge the writer to reach for the jugular.

Consider how the philosopher Walter Benjamin described translation—not as a mechanical reproduction of meaning, but as the resonance between two distinct vessels. Writing with an intelligent partner should feel identical. You write a provocative hypothesis, and the machine suggests where the hypothesis collapses under its own weight. You revise the line, and the whole architecture of the piece breathes again.

The future of writing is not automated text generation. It is amplified human clarity.`,
    snapshots: [
      {
        id: 'snap-1',
        timestamp: Date.now() - 3600000 * 2,
        title: 'The Second Age of Written Thought',
        summary: 'Initial draft exploring why chat copy-pasting kills voice',
        content: `# The Second Age of Written Thought\n\nWriting is not the recording of already-formed thoughts...`,
      },
    ],
  },
  {
    id: 'doc-product-craft',
    title: 'Why Great Software Feels Like Magic',
    createdAt: Date.now() - 3600000 * 48,
    updatedAt: Date.now() - 3600000 * 12,
    genre: 'article',
    tone: 'sharp',
    content: `# Why Great Software Feels Like Magic

Every technology begins as a machine and strives to become invisible.

When you flip a light switch, you do not contemplate alternating current, copper wiring, or the turbines spinning hundreds of miles away in a hydroelectric dam. You simply expect illumination. The engineering is breathtaking, but the human experience is pure enchantment.

Software development has spent the last decade trapped in the clumsy phase of the light switch. We force users to navigate endless menus, confirm redundant dialogs, and copy-paste text between disconnected browser tabs. We have mistaken complexity for power.

True leverage occurs when the interface dissolves into your intention. If you are writing an essay, you should never have to tab over to an external chat window, paste your third paragraph, explain the context, and pray for a sensible revision. The machine should inhabit the margins of your paper, understanding the rhythmic arc of your thought before you have even typed the final punctuation mark.

When tool and mind synchronize, the friction of creation disappears. What remains is only the work.`,
    snapshots: [],
  },
];

export function getStoredDocuments(): DocumentItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveDocuments(SAMPLE_DOCUMENTS);
      return SAMPLE_DOCUMENTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SAMPLE_DOCUMENTS;
  } catch (e) {
    console.error('Failed to load documents from storage:', e);
    return SAMPLE_DOCUMENTS;
  }
}

export function saveDocuments(docs: DocumentItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
  } catch (e) {
    console.error('Failed to save documents:', e);
  }
}

export function getActiveDocId(): string {
  try {
    return localStorage.getItem(ACTIVE_DOC_ID_KEY) || SAMPLE_DOCUMENTS[0].id;
  } catch {
    return SAMPLE_DOCUMENTS[0].id;
  }
}

export function setActiveDocId(id: string) {
  try {
    localStorage.setItem(ACTIVE_DOC_ID_KEY, id);
  } catch (e) {
    console.error('Failed to set active doc id:', e);
  }
}

export function getStoredLanguage(): AppLanguage {
  try {
    const lang = localStorage.getItem(LANGUAGE_KEY);
    if (lang === 'ar' || lang === 'en') return lang;
    return 'en';
  } catch {
    return 'en';
  }
}

export function saveStoredLanguage(lang: AppLanguage) {
  try {
    localStorage.setItem(LANGUAGE_KEY, lang);
  } catch (e) {
    console.error('Failed to save language preference:', e);
  }
}

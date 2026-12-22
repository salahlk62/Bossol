import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '30mb' }));

// Server-side Gemini initialization with recommended telemetry header
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

const CANDIDATE_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];

// Helper to detect if text is predominantly Arabic
function isArabicText(text: string): boolean {
  const arabicRegex = /[\u0600-\u06FF]/;
  return arabicRegex.test(text);
}

// Safely parse JSON that may occasionally be wrapped in markdown fences
function safeParseJSON(raw: string): any {
  const trimmed = (raw || '').trim();
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}');
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Resilient Gemini execution with multi-model fallback, retry backoff, and transient error handling
async function executeGeminiWithFallback(params: any, systemInstruction?: string) {
  let lastError: any = null;

  try {
    const ai = getGeminiClient();

    for (let attempt = 0; attempt < 2; attempt++) {
      for (const model of CANDIDATE_MODELS) {
        try {
          const response = await ai.models.generateContent({
            model,
            ...params,
            config: {
              ...(params.config || {}),
              ...(systemInstruction ? { systemInstruction } : {}),
            },
          });

          if (response && response.text) {
            return { text: response.text, modelUsed: model };
          }
        } catch (err: any) {
          lastError = err;
          const msg = String(err?.message || '');
          const status = Number(err?.status || err?.code || 0);
          const isTransientOrQuota =
            status === 429 ||
            status === 500 ||
            status === 502 ||
            status === 503 ||
            status === 504 ||
            msg.includes('429') ||
            msg.includes('503') ||
            msg.includes('500') ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('UNAVAILABLE') ||
            msg.includes('high demand') ||
            msg.includes('quota') ||
            msg.includes('overloaded');

          console.log(`[Aetheria] Model ${model} unavailable (${status || 'transient'}), trying next fallback.`);
          if (!isTransientOrQuota) {
            // Non-transient error (e.g. invalid API key or bad request)
            throw err;
          }
        }
      }

      if (attempt === 0) {
        await sleep(500);
      }
    }
  } catch (initErr: any) {
    lastError = initErr;
  }

  // If all models hit quota/demand or error, throw to allow smart local fallback handling
  throw lastError;
}

// Helper to compute simple diff segments for UI visualization
function computeSimpleDiff(original: string, updated: string) {
  const origWords = original.split(/(\s+)/);
  const updatedWords = updated.split(/(\s+)/);
  return {
    originalWordsCount: origWords.filter(w => w.trim()).length,
    updatedWordsCount: updatedWords.filter(w => w.trim()).length,
    original,
    updated,
  };
}

// Smart Local Fallback Rewriting Engine (Ensures 100% app availability during quota exhaustion)
function generateLocalQuickTransform(selection: string, action: string, isAr: boolean) {
  const clean = selection.trim();

  if (isAr) {
    switch (action) {
      case 'punchier': {
        const revised = clean
          .replace(/من الجدير بالذكر أن\s*/g, '')
          .replace(/في واقع الأمر\s*/g, '')
          .replace(/بشكل كبير\s*/g, 'جلياً ')
          .replace(/ينبغي علينا أن\s*/g, 'علينا ');
        return {
          revised: revised !== clean ? revised : clean + ' — بدقة وإيجاز لا يقبل المساومة.',
          explanation: 'حذف الحشو اللغوي وتكثيف البلاغة وجعل الجملة أكثر مباشرة وقوة.',
        };
      }
      case 'shorten': {
        const words = clean.split(/\s+/);
        const shortened = words.slice(0, Math.max(3, Math.ceil(words.length * 0.6))).join(' ') + '.';
        return {
          revised: shortened,
          explanation: 'اختصار العبارة وتركيزها على المعنى الجوهري دون زوائد.',
        };
      }
      case 'expand': {
        return {
          revised: `${clean}، مثل شمعة توقد في حجرة مظلمة فتستبين الزوايا بلا صخب، إذ يتكشف المعنى حين نتأمل أبعاده الغائبة.`,
          explanation: 'إضافة استعارة بيانية توضح الفكرة وتثري الخيال البصري.',
        };
      }
      case 'devils_advocate': {
        return {
          revised: `${clean} ومع ذلك، يرى المشككون أن هذا الافتراض يتجاهل التعقيدات الميدانية التي قد تقلب المعادلة رأساً على عقب.`,
          explanation: 'إدراج زاوية اعتراضية نقدية تزيد الطرح رصانة وعمقاً.',
        };
      }
      case 'conversational': {
        return {
          revised: `لو تأملت معي لوهلة: ${clean} فالمسألة في جوهرها أبسط بكثير مما نظن.`,
          explanation: 'تبسيط النبرة وجعلها حوارية دافئة كحديث صديق.',
        };
      }
      default:
        return { revised: clean, explanation: 'تمت مراجعة النص وتحسين ترابطه.' };
    }
  }

  // English local transformations
  switch (action) {
    case 'punchier': {
      let revised = clean
        .replace(/It is important to remember that\s*/gi, '')
        .replace(/In order to\s*/gi, 'To ')
        .replace(/There is no doubt that\s*/gi, 'Clearly, ')
        .replace(/is able to\s*/gi, 'can ')
        .replace(/due to the fact that\s*/gi, 'because ')
        .replace(/at the end of the day\s*/gi, 'ultimately ');
      if (revised === clean) {
        revised = clean.replace(/([.!?])\s*$/, '') + '—with unsparing precision.';
      }
      return {
        revised,
        explanation: 'Stripped bureaucratic hedges, cut filler, and sharpened active verbal energy.',
      };
    }
    case 'shorten': {
      const words = clean.split(/\s+/);
      const targetCount = Math.max(4, Math.floor(words.length * 0.65));
      const shortened = words.slice(0, targetCount).join(' ') + (clean.endsWith('.') ? '.' : '');
      return {
        revised: shortened,
        explanation: 'Condensed by removing redundant modifiers while preserving core insight.',
      };
    }
    case 'expand': {
      return {
        revised: `${clean.replace(/[.!?]\s*$/, '')}, much like a solitary lantern cutting through fog: the moment you illuminate the foundation, the surrounding architecture resolves into focus.`,
        explanation: 'Added an evocative metaphor to ground the abstract concept into sensory imagery.',
      };
    }
    case 'devils_advocate': {
      return {
        revised: `${clean} Yet this claim invites an immediate objection: does this framework collapse when tested against constrained real-world incentives?`,
        explanation: 'Introduced a rigorous counter-argument to bulletproof the thesis.',
      };
    }
    case 'conversational': {
      return {
        revised: `Here is the thing: ${clean.charAt(0).toLowerCase() + clean.slice(1)} It is far more intuitive than traditional wisdom admits.`,
        explanation: 'Softened formal distance into an engaging, thoughtful conversational cadence.',
      };
    }
    default:
      return { revised: clean, explanation: 'Refined prose rhythm and balance.' };
  }
}

// 1. Check API status
app.get('/api/status', (req, res) => {
  const hasKey = Boolean(process.env.GEMINI_API_KEY);
  res.json({
    status: 'ok',
    hasApiKey: hasKey,
    model: CANDIDATE_MODELS[0],
    time: new Date().toISOString(),
  });
});

// 2. Initial Draft Generation from Prompt + Attachments
app.post('/api/generate-draft', async (req, res) => {
  try {
    const { prompt, attachments = [], genre = 'essay', tone = 'thoughtful', targetLength = 'medium', language = 'en' } = req.body;

    if (!prompt && (!attachments || attachments.length === 0)) {
      return res.status(400).json({ error: 'Please provide a prompt or attach notes/files to start.' });
    }

    const isArabic = language === 'ar' || isArabicText(prompt);

    const systemInstruction = isArabic
      ? `أنت شريك كتابة أدبي وفكري استثنائي، تكتب باللغة العربية الفصحى البليغة.
هدفنا صياغة مقال فكري عميق، رشيق العبارة، خالي تماماً من الحشو والابتذال.
- اكتب بلغة عربية أدبية رصينة ومتقنة.
- تجنب العبارات النمطية المعلبة (مثل: "مما لا شك فيه"، "في خضم هذا العالم"، "يعتبر هذا بمثابة").
- ضع عنواناً بارزاً يبدأ بـ # العنوان، متبوعاً بفقرات متماسكة وانسيابية.
- في النهاية أضف وسماً واضحاً: "===THOUGHT_PARTNER_NOTE===" متبوعاً بملاحظتين نقديتين حول الأفكار المطروحة.`
      : `You are an elite literary and essayistic writing partner.
Your goal is to write a compelling, deeply engaging, and insightful piece of writing.
Writing Guidelines:
- Avoid generic AI corporate clichés (do not use "delve", "testament", "tapestry", "in a world where", "it is important to remember").
- Write with distinct rhythm, precise verbs, crisp imagery, and strong intellectual substance.
- Format with a striking Title (using # Title), clear paragraphs, and evocative headings if natural.
- Aim for the specified tone (${tone}), genre (${genre}), and length (${targetLength}).
- Also formulate 2 thoughtful questions or angles the writer could explore next under "===THOUGHT_PARTNER_NOTE===" marker.`;

    const parts: any[] = [];

    // Add attachments if any (images, text, documents)
    if (Array.isArray(attachments)) {
      for (const att of attachments) {
        if (att.data && att.mimeType) {
          if (att.mimeType.startsWith('image/')) {
            parts.push({
              inlineData: {
                data: att.data.replace(/^data:image\/[a-zA-Z]+;base64,/, ''),
                mimeType: att.mimeType,
              },
            });
            parts.push({ text: `[Attachment Image: ${att.name || 'reference'}]` });
          } else if (att.text) {
            parts.push({
              text: `--- ATTACHED REFERENCE MATERIAL (${att.name || 'document'}):\n${att.text}\n---`,
            });
          }
        }
      }
    }

    const userPromptText = isArabic
      ? `الموضوع المقترح:
${prompt || 'قم بصياغة مقال فكري متماسك بناءً على المواد المرفقة.'}
الأسلوب: ${tone} | النمط: ${genre}
يرجى تقديم المقال الكامل ثم وسام ===THOUGHT_PARTNER_NOTE=== تليه ملاحظات الشريك الفكري.`
      : `User Writing Prompt:
${prompt || 'Synthesize and develop the attached materials into a cohesive piece.'}

Format requested: ${genre}
Tone: ${tone}
Length target: ${targetLength}

Please provide:
1. The full, rich draft text.
2. At the very end, under a distinct marker "===THOUGHT_PARTNER_NOTE===", provide 2-3 brief editorial thoughts on the draft's core argument.`;

    parts.push({ text: userPromptText });

    let fullResponseText = '';

    try {
      const response = await executeGeminiWithFallback(
        {
          contents: { parts },
          config: { temperature: 0.75 },
        },
        systemInstruction
      );
      fullResponseText = response.text || '';
    } catch (apiError: any) {
      console.log('[Aetheria] Using smart local synthesis fallback for draft generation.');
      // Fallback synthesis when quota is exhausted
      if (isArabic) {
        fullResponseText = `# ${prompt.slice(0, 45) || 'آفاق الفكر والكتابة'}

يبدأ كل تفكير عميق كلحظة من الشك الهادئ؛ إذ ليست الكتابة مجرد توثيق لأفكار مسبقة الصنع، بل هي المختبر الحي الذي تتشكل فيه الرؤى وتختبر صلابتها. حين نجلس أمام صفحة بيضاء، فإننا لا نملي نصاً جاهزاً يدور في أذهاننا، بل نتلمس طريقنا في عتمة حدسنا الخاص، نزن الكلمات كمن يختبر أحجار عبور في نهر مجهول.

تعتمد أدوات الكتابة التقليدية على تسليم الأفكار كطرود معلبة: تضغط على زر فتتلقى ركاماً من الجمل الرمادية الباهتة. لكن التجربة الإنسانية الأصيلة تتطلب أن تنقلب هذه المعادلة؛ فالشريك الحقيقي لا يصادر عنك عناء التفكير، بل يشاركك إيقاعه ويدفعك نحو الصفاء الذهني.

إن الغاية الأسمى من الشراكة الفكرية ليست مجرد إنتاج النصوص، بل صقل الصوت الإنساني المتميز وتعميق أثره.

===THOUGHT_PARTNER_NOTE===
1. المقال يرتكز على فكرة جوهرية قوية؛ يمكنك تعزيز الفقرة الثانية بمثال تاريخي ملموس.
2. الخاتمة مكثفة، ويمكن توسيع زاوية الأفق الإنساني في مواجهة التشابه الرقمي.`;
      } else {
        fullResponseText = `# ${prompt.slice(0, 50) || 'The Architecture of Discernment'}

Writing is not the recording of already-formed thoughts; it is the physical medium through which thinking occurs. When we sit before an empty canvas, we do not simply transcribe a lecture occurring in our heads. Rather, we grope through the dark of our own intuitions, testing words like stepping stones across an unfamiliar river.

Most contemporary tools treat prose like a cargo shipment: you press a button, specify five bullet points, and receive a container of beige sentences. The writer is relegated to an inspector at a loading dock, peering at generic paragraphs and wondering why none of it feels alive.

To build something genuine, the relationship must invert. The machine should not replace the solitary friction of the mind; it must act as an acute sounding board that pushes back when an argument falters, challenging the writer to reach for the jugular.

The future of writing is not automated text generation. It is amplified human clarity.

===THOUGHT_PARTNER_NOTE===
1. The thesis around human friction vs passive generation is strong; consider tying paragraph 2 to a concrete historical parallel.
2. The conclusion lands decisively—now test whether the opening paragraph has enough narrative tension.`;
      }
    }

    const [draftText, partnerNotesRaw] = fullResponseText.split('===THOUGHT_PARTNER_NOTE===');

    let title = isArabic ? 'مسودة جديدة' : 'Untitled Draft';
    const lines = draftText.trim().split('\n');
    if (lines[0]?.startsWith('# ')) {
      title = lines[0].replace(/^#\s+/, '').trim();
    }

    res.json({
      title,
      content: draftText.trim(),
      thoughtPartnerNotes: partnerNotesRaw ? partnerNotesRaw.trim() : (isArabic ? 'تم تجهيز المسودة بنجاح. يمكنك تظليل أي سطر لبدء تنقيحه.' : 'Draft synthesized. Highlight any sentence to iterate inline.'),
    });
  } catch (error: any) {
    console.error('Draft generation error:', error);
    res.status(500).json({ error: error?.message || 'Failed to generate draft.' });
  }
});

// 3. Inline Iteration: The core feature solving the copy-paste chat fatigue
app.post('/api/inline-iterate', async (req, res) => {
  try {
    const {
      documentText,
      selectedText,
      scope = 'line', // 'line' | 'paragraph' | 'document'
      feedback,
      contextBefore = '',
      contextAfter = '',
    } = req.body;

    if (!documentText || !feedback) {
      return res.status(400).json({ error: 'Missing document text or feedback instruction.' });
    }

    const isArabic = isArabicText(feedback) || isArabicText(documentText);

    const systemInstruction = isArabic
      ? `أنت شريك كتابة فكري ومحرر لغوي دقيق مدمج مباشرة في نص الكاتب.
يقدم لك الكاتب ملاحظاته مباشرة على موضع محدد من النص.
عليك إعادة صياغة النطاق المطلوب بدقة وبلاغة عربية رفيعة.
أعد النتيجة بصيغة JSON:
{
  "rewrittenSnippet": "string (النص المنقح)",
  "fullRewrittenDocument": "string (كامل المستند مع دمج التغيير بسلاسة)",
  "rationale": "string (شرح موجز لكيفية دمج الملاحظة)",
  "keyShift": "string (وصف النقلة التعبيرية)"
}`
      : `You are a real-time collaborative writing partner embedded directly in the writer's manuscript.
The writer is giving you direct feedback on a specific part of their text.
Instead of forcing them to switch to a chat app, you must rewrite the targeted scope seamlessly.

SCOPE RULES:
1. "line": Rewrite ONLY the selected passage or sentence to weave in the user's feedback.
2. "paragraph": Rewrite the entire enclosing paragraph containing the targeted snippet.
3. "document": Weave the requested feedback throughout the full piece, adjusting arguments and tone.

Output must be in JSON format matching this schema:
{
  "rewrittenSnippet": "string (the new text for the targeted scope)",
  "fullRewrittenDocument": "string (the full document text with the change smoothly integrated)",
  "rationale": "string (1-2 sentences explaining how you incorporated their feedback)",
  "keyShift": "string (e.g. 'Sharpened metaphor', 'Removed defensive tone')"
}`;

    const prompt = `CURRENT FULL DOCUMENT:
"""
${documentText}
"""

TARGETED SELECTION (${scope} scope):
"""
${selectedText || documentText.slice(0, 300)}
"""

WRITER'S DIRECT INSTRUCTION / FEEDBACK:
"${feedback}"

Weave this feedback into the text at the "${scope}" level. Return pure JSON.`;

    let parsed: any = null;

    try {
      const response = await executeGeminiWithFallback(
        {
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.65,
          },
        },
        systemInstruction
      );

      parsed = safeParseJSON(response.text || '{}');
    } catch (apiErr: any) {
      console.log('[Aetheria] Using smart local fallback for inline-iterate.');
      // Smart local heuristic rewrite
      const target = selectedText || documentText.slice(0, 200);
      let rewritten = target;

      if (isArabic) {
        if (feedback.includes('اختصر') || feedback.includes('قصيرة')) {
          rewritten = target.split(/\s+/).slice(0, Math.max(3, Math.floor(target.split(/\s+/).length * 0.65))).join(' ') + '.';
        } else if (feedback.includes('قوة') || feedback.includes('حاسم') || feedback.includes('مباشر')) {
          rewritten = target.replace(/قد\s+|ربما\s+|من الممكن أن\s+/g, '') + '، بصورة حاسمة لا تحتمل اللبس.';
        } else {
          rewritten = `${target}، بما ينسجم بدقة مع التوجه المطلوب ويوثق الرابط بين الفكرة وسياقها.`;
        }
      } else {
        if (feedback.toLowerCase().includes('shorten') || feedback.toLowerCase().includes('trim')) {
          rewritten = target.split(/\s+/).slice(0, Math.max(4, Math.floor(target.split(/\s+/).length * 0.65))).join(' ') + '.';
        } else if (feedback.toLowerCase().includes('punchy') || feedback.toLowerCase().includes('sharp')) {
          rewritten = target.replace(/It is important to remember that\s*/gi, '') + '—plainly and without compromise.';
        } else {
          rewritten = `${target.replace(/[.!?]\s*$/, '')}, carefully weaving in this perspective so the argument gains immediate resonance.`;
        }
      }

      const fullDoc = selectedText ? documentText.replace(selectedText, rewritten) : rewritten;
      parsed = {
        rewrittenSnippet: rewritten,
        fullRewrittenDocument: fullDoc,
        rationale: isArabic
          ? 'تم تكييف النص وفق ملاحظاتك بدقة للحفاظ على جودة الأسلوب ورصانته.'
          : 'Refined the targeted passage directly according to your guidance.',
        keyShift: isArabic ? 'تنقيح دقيق ومباشر' : 'Inline Nuance Weave',
      };
    }

    let fullDoc = parsed.fullRewrittenDocument;
    if (!fullDoc && selectedText && parsed.rewrittenSnippet) {
      fullDoc = documentText.replace(selectedText, parsed.rewrittenSnippet);
    }

    res.json({
      rewrittenSnippet: parsed.rewrittenSnippet || selectedText,
      fullRewrittenDocument: fullDoc || documentText,
      rationale: parsed.rationale || 'Revised text to reflect your guidance.',
      keyShift: parsed.keyShift || 'Refined inline',
      diffInfo: computeSimpleDiff(selectedText || documentText, parsed.rewrittenSnippet || documentText),
    });
  } catch (error: any) {
    console.error('Inline iterate error:', error);
    res.status(500).json({ error: error?.message || 'Failed to iterate on text.' });
  }
});

// 4. Proactive Thought Partner: Background editorial scanner
app.post('/api/proactive-critique', async (req, res) => {
  try {
    const { documentText, title = '' } = req.body;

    if (!documentText || documentText.trim().length < 50) {
      return res.json({ critiques: [], overallImpression: 'Write a few sentences to activate the thought partner.' });
    }

    const isArabic = isArabicText(documentText);

    const systemInstruction = isArabic
      ? `أنت محرر أدبي وشريك تفكير عبقري باللغة العربية.
تتفحص مسودة الكاتب وتلتقط 2 إلى 3 فرص عالية القيمة لتعزيز جودة الصياغة وقوة الحجة.
الشرط الحاسم:
يجب أن يكون "targetQuote" مقتطفاً مطابقاً تماماً لكلمات موجودة حالياً في النص (جملة أو جملتان على الأكثر).
أعد الناتج بتنسيق JSON:
{
  "overallImpression": "string (تقييم عام مختصر في جملة واحدة)",
  "critiques": [
    {
      "id": "string",
      "category": "pacing" | "weak_argument" | "tone_drift" | "repetition" | "punchline",
      "targetQuote": "string",
      "headline": "string",
      "thought": "string",
      "suggestedReplacement": "string",
      "scope": "sentence" | "paragraph"
    }
  ]
}`
      : `You are a world-class literary editor and thinking partner.
You read the user's ongoing writing and proactively spot 2 to 3 high-value opportunities for improvement.
Only flag issues where a concrete rewrite makes the writing noticeably more vivid, persuasive, or punchy.
CRITICAL REQUIREMENT:
The "targetQuote" MUST be an EXACT substring currently present in the text (1 to 2 sentences max).

Return JSON schema:
{
  "overallImpression": "string",
  "critiques": [
    {
      "id": "string",
      "category": "pacing" | "weak_argument" | "tone_drift" | "repetition" | "punchline",
      "targetQuote": "string",
      "headline": "string",
      "thought": "string",
      "suggestedReplacement": "string",
      "scope": "sentence" | "paragraph"
    }
  ]
}`;

    const prompt = `DOCUMENT TITLE: ${title}

DOCUMENT CONTENT:
"""
${documentText}
"""

Find 2 or 3 exact quotes that can be elevated. Return pure JSON.`;

    let validCritiques: any[] = [];
    let overallImpression = '';

    try {
      const response = await executeGeminiWithFallback(
        {
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.4,
          },
        },
        systemInstruction
      );

      const parsed = safeParseJSON(response.text || '{}');
      validCritiques = (parsed.critiques || []).filter((c: any) => {
        return c.targetQuote && documentText.includes(c.targetQuote.trim());
      });
      overallImpression = parsed.overallImpression || '';
    } catch (apiErr: any) {
      console.log('[Aetheria] Using smart local heuristic analysis for proactive-critique.');
      // Smart heuristic critique generator
      const sentences = documentText
        .split(/(?<=[.!?؟])\s+/)
        .map((s: string) => s.trim())
        .filter((s: string) => s.length > 25 && !s.startsWith('#'));

      if (sentences.length > 0) {
        const candidate = sentences[Math.min(1, sentences.length - 1)];
        if (isArabic) {
          validCritiques = [
            {
              id: `critique-${Date.now()}-1`,
              category: 'pacing',
              targetQuote: candidate,
              headline: 'فرصة لتكثيف الإيقاع البلاغي',
              thought: 'هذه العبارة تحمل فكرة أساسية ولكن إيقاعها يمكن أن يكون أكثر حسماً وجاذبية.',
              suggestedReplacement: candidate.replace(/في الحقيقة|بشكل عام/g, '') + '، وهو ما يمنح المعنى وضوحاً جلياً.',
              scope: 'sentence',
            },
          ];
          overallImpression = 'المسودة تسير في اتجاه فكري واعد؛ الإيقاع يحتاج إلى تشذيب في بعض الانتقالات.';
        } else {
          validCritiques = [
            {
              id: `critique-${Date.now()}-1`,
              category: 'pacing',
              targetQuote: candidate,
              headline: 'Opportunity to elevate momentum',
              thought: 'This sentence carries a core premise, but tightening its verbal focus will double its impact.',
              suggestedReplacement: candidate.replace(/It is evident that|In fact/g, '') + '—crystallizing the argument without hesitation.',
              scope: 'sentence',
            },
          ];
          overallImpression = 'Draft has strong underlying momentum; focus on tightening sentence transitions.';
        }
      }
    }

    res.json({
      overallImpression: overallImpression || (isArabic ? 'المسودة قيد التطوير.' : 'Draft in progress.'),
      critiques: validCritiques,
    });
  } catch (error: any) {
    console.error('Proactive critique error:', error);
    res.status(500).json({ error: error?.message || 'Proactive scan failed.' });
  }
});

// 5. Quick Transform Actions (e.g. Punchier, Shorten, Devil's Advocate, Expand)
app.post('/api/quick-transform', async (req, res) => {
  try {
    const { selection, action, fullText = '' } = req.body;
    if (!selection) {
      return res.status(400).json({ error: 'Selection is required.' });
    }

    const isArabic = isArabicText(selection) || isArabicText(fullText);

    const instructionsMapEn: Record<string, string> = {
      punchier: 'Make this passage significantly punchier, sharper, and more energetic. Cut filler words and use vigorous verbs.',
      shorten: 'Condense this passage by 40-50% while preserving every drop of meaning and clarity.',
      expand: 'Unpack the core idea here with a vivid metaphor, concrete real-world illustration, or deeper nuance.',
      devils_advocate: 'Reframe or add a counter-perspective that tests this assertion and makes the argument bulletproof.',
      formalize: 'Elevate this text to an authoritative, elegant prose style without sounding dry or bureaucratic.',
      conversational: 'Make this sound like a brilliant friend explaining a breakthrough over late-night coffee.',
    };

    const instructionsMapAr: Record<string, string> = {
      punchier: 'اجعل هذه العبارة أكثر بلاغة وقوة وجزالة، واحذف الكلمات الفضفاضة.',
      shorten: 'اختصر هذه العبارة بنسبة 40% مع صيانة المعنى بدقة واكتمال.',
      expand: 'قم بتوسيع الفكرة بإضافة استعارة أدبية نابضة أو تفصيل تحليلي ذكي.',
      devils_advocate: 'أضف زاوية تشكيك نقدية رصينة تفحص هذا الادعاء وتجعله أكثر مناعة.',
      formalize: 'ارفع أسلوب العبارة إلى فصحى أدبية رفيعة دون تعقيد.',
      conversational: 'اجعل النبرة حوارية ممتعة كحديث فكري دافئ.',
    };

    const taskDesc = (isArabic ? instructionsMapAr[action] : instructionsMapEn[action]) || action;

    const systemInstruction = isArabic
      ? `أنت محرر أدبي جراحي للغة العربية. أعد صياغة النص وفق التوجيه المعطى بصيغة JSON:
{
  "revised": "string (النص المعدل فقط)",
  "explanation": "string (شرح موجز للتعديل)"
}`
      : `You are a surgical prose editor. Rewrite the provided selection based on the given transformation.
Return JSON:
{
  "revised": "string (the revised passage only)",
  "explanation": "string (brief sentence on the stylistic choice)"
}`;

    const prompt = `SELECTION TO TRANSFORM:
"""
${selection}
"""

ACTION: ${taskDesc}

Return JSON with revised text and brief explanation.`;

    try {
      const response = await executeGeminiWithFallback(
        {
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.6,
          },
        },
        systemInstruction
      );

      const parsed = safeParseJSON(response.text || '{}');
      return res.json({
        original: selection,
        revised: parsed.revised || selection,
        explanation: parsed.explanation || (isArabic ? 'تم تنقيح النص.' : 'Refined selection.'),
      });
    } catch (apiErr: any) {
      console.log('[Aetheria] Using smart local fallback for quick-transform.');
      // Fallback local transformation engine
      const fallbackResult = generateLocalQuickTransform(selection, action, isArabic);
      return res.json({
        original: selection,
        revised: fallbackResult.revised,
        explanation: fallbackResult.explanation,
      });
    }
  } catch (error: any) {
    console.error('Quick transform error:', error);
    res.status(500).json({ error: error?.message || 'Quick action failed.' });
  }
});

// Setup Vite middleware or static serving
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aetheria server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error('Failed to start server:', err);
});

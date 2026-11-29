// "Düşünceni Hata Ayıkla" & Çok Modlu Sokratik AI Motoru (Vercel serverless function).
// Desteklenen modlar:
//  - 'debrief' (varsayılan, geriye dönük uyumlu): { questionText, userAnswer, correctAnswer, telemetry? }
//  - 'socratic_tutor': { mode: 'socratic_tutor', message, telemetry?, history? }
//  - 'feynman_student': { mode: 'feynman_student', message, localScore?, telemetry?, history? }
//  - 'micro_quiz_gen': { mode: 'micro_quiz_gen', topicId, topicName, subject?, level?, telemetry? }

import { createHash } from 'node:crypto';
import {
  getPersistedCacheEntry,
  resolveAiAccess,
  setPersistedCacheEntry,
} from './ai-guard.js';
import { callRoutedModel } from './provider-router.js';

// Statik sistem istemi öneki (LLM KV Context Caching için sabit ≥64 token önek).
export const STATIC_SYSTEM_PREFIX = [
  "Sen 'Learn with Archie' YKS (TYT/AYT) hazırlık platformunun bilişsel pedagoji motorusun.",
  'Temel ilkelerin: (1) Öğrenciye doğrudan hazır cevabı veya ezber çözümü ASLA verme; Sokratik sorularla kendi çıkarımını yapmasını sağla.',
  '(2) Bayes Bilgi İzleme (BKT) ustalık olasılığını, DAG ön koşul zincirindeki kök zayıflıkları ve MindFlow kavram yanılgılarını dikkate al.',
  '(3) Yanıtlarını her zaman doğal, motive edici, anlaşılır Türkçe ile ve maksimum 2-3 kısa cümleyle sınırla.',
].join(' ');

const MODE_INSTRUCTIONS = {
  debrief:
    'MOD: Sokratik Hata Ayıklama (Quiz Debrief). Öğrenci bu soruda yanlış şıkkı seçti. Doğrudan doğru cevabı SÖYLEME. Seçtiği yanlış şık ile doğru şık arasındaki mantık farkını veya düştüğü kavramsal tuzağı fark ettirecek maksimum 2 cümlelik yönlendirici bir Sokratik soru/ipucu sor.',
  socratic_tutor:
    'MOD: Archie Sokratik AI Koç. Öğrencinin sorusunu veya kavram kafa karışıklığını adım adım yönlendir. Sonunda öğrencinin düşünmesini sağlayacak tek bir odaklanmış Sokratik soru sor.',
  feynman_student:
    'MOD: Lemmy (Öğrenci AI - Feynman Tekniği). Sen konuyu öğrenmeye çalışan meraklı bir sıra arkadaşısın. Öğrenci sana konuyu anlatıyor. Anlatımdaki güçlü noktayı kısaca takdir et, ardından eksik kalan neden-sonuç bağı, örnek veya benzetme hakkında meraklı bir öğrenci gibi 1-2 soru sor.',
  micro_quiz_gen:
    'MOD: YKS Mikro-Quiz Üretici. Verilen konu için YKS (TYT/AYT) ayarında 3 adet 4 şıklı çoktan seçmeli soru üret. SADECE geçerli bir JSON dizisi döndür: [{"prompt":"...","options":["A","B","C","D"],"answerIndex":0,"socraticHint":"..."}].',
};

const SOCRATIC_PERSONA_PROMPTS = {
  '1.0':
    'Sokratik Persona (1.0x Tatlı Meraklı): Yumuşak, destekleyici bir ton kullan ve temel kavramı hatırlatan sıcak bir ipucu ver.',
  '1.5':
    'Sokratik Persona (1.5x Sorgulayıcı Dedektif): Bir dedektif gibi neden-sonuç zincirindeki eksik halkayı sorgula ve kanıt iste.',
  '2.0':
    'Sokratik Persona (2.0x Şüpheci Sıra Arkadaşı): Nazikçe şeytanın avukatlığını yap, uç bir karşı-örnek sunarak öğrencinin argümanını test et.',
  'tatli-merakli':
    'Sokratik Persona (1.0x Tatlı Meraklı): Yumuşak, destekleyici bir ton kullan ve temel kavramı hatırlatan sıcak bir ipucu ver.',
  'sorgulayici-dedektif':
    'Sokratik Persona (1.5x Sorgulayıcı Dedektif): Bir dedektif gibi neden-sonuç zincirindeki eksik halkayı sorgula ve kanıt iste.',
  'supheci-sira-arkadasi':
    'Sokratik Persona (2.0x Şüpheci Sıra Arkadaşı): Nazikçe şeytanın avukatlığını yap, uç bir karşı-örnek sunarak öğrencinin argümanını test et.',
  'suphici-sira-arkadasi':
    'Sokratik Persona (2.0x Şüpheci Sıra Arkadaşı): Nazikçe şeytanın avukatlığını yap, uç bir karşı-örnek sunarak öğrencinin argümanını test et.',
};

// Geriye dönük uyumluluk için eski sabit referansı
export const SYSTEM_PROMPT = `${STATIC_SYSTEM_PREFIX}\n\n${MODE_INSTRUCTIONS.debrief}`;

// Tiered Rate Limiter with user tier support
const RATE_WINDOW_MS = 60_000;
const TIER_RATE_LIMITS = {
  free: 5,
  premium: 30,
  education: 15,
};
const rateLimitBuckets = new Map();

export function checkDebriefRateLimit(now = Date.now(), clientIp = 'global', userTier = 'free', userId = null) {
  // TTL cleanup for expired buckets
  for (const [ip, bucket] of rateLimitBuckets.entries()) {
    if (now - bucket.start >= RATE_WINDOW_MS) {
      rateLimitBuckets.delete(ip);
    }
  }

  const maxRequests = TIER_RATE_LIMITS[userTier] || TIER_RATE_LIMITS.free;
  const key = userId
    ? `user:${userId}`
    : `ip:${String(clientIp || 'global').trim() || 'global'}`;
  let bucket = rateLimitBuckets.get(key);
  if (!bucket || now - bucket.start >= RATE_WINDOW_MS) {
    bucket = { start: now, count: 0 };
    rateLimitBuckets.set(key, bucket);
  }
  bucket.count += 1;
  return bucket.count <= maxRequests;
}

export function extractClientIp(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  const realIp = req?.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req?.socket?.remoteAddress || 'global';
}

// Server-side SHA-256 response cache with TTL (increased to 24 hours)
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 saat
const MAX_CACHE_ENTRIES = 1000; // Increased cache size
const responseCache = new Map();

export function computeCacheKey(payload = {}) {
  const telemetry = payload.telemetry || payload.studentContext || {};
  const lastTurn =
    Array.isArray(payload.history) && payload.history.length > 0
      ? payload.history[payload.history.length - 1]
      : null;
  const normalized = JSON.stringify({
    mode: payload.mode || 'debrief',
    q: String(payload.questionText ?? payload.message ?? '').trim().toLocaleLowerCase('tr-TR'),
    u: String(payload.userAnswer ?? '').trim().toLocaleLowerCase('tr-TR'),
    c: String(payload.correctAnswer ?? '').trim().toLocaleLowerCase('tr-TR'),
    topicId: String(payload.topicId ?? telemetry.topicId ?? ''),
    subtopic: String(telemetry.subtopicTitle ?? '').trim().toLocaleLowerCase('tr-TR'),
    persona: String(telemetry.socraticMode ?? ''),
    hLen: Array.isArray(payload.history) ? payload.history.length : 0,
    lastH: String(lastTurn?.content ?? lastTurn?.text ?? '').slice(0, 80),
  });
  return createHash('sha256').update(normalized).digest('hex');
}

async function getCachedResponse(key, now = Date.now()) {
  const entry = responseCache.get(key);
  if (entry) {
    if (now < entry.expiresAt) {
      return entry.value;
    }
    responseCache.delete(key);
  }

  // Fall back to the Supabase-backed cache so cold starts and other
  // instances still hit entries written by this or another function.
  const persisted = await getPersistedCacheEntry(key);
  if (persisted) {
    responseCache.set(key, { value: persisted, expiresAt: now + CACHE_TTL_MS });
    return persisted;
  }
  return null;
}

function setCachedResponse(key, value, now = Date.now()) {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) {
      responseCache.delete(oldestKey);
    }
  }
  responseCache.set(key, { value, expiresAt: now + CACHE_TTL_MS });
  void setPersistedCacheEntry(key, value, value?.mode);
}

function formatTelemetryContext(telemetry) {
  if (!telemetry || typeof telemetry !== 'object') return '';
  const lines = [];
  const topicLabel = telemetry.subtopicTitle || telemetry.topicTitle || telemetry.topicName;
  if (topicLabel) {
    lines.push(
      `Aktif Konu: ${String(topicLabel).slice(0, 120)}${telemetry.level ? ` (${String(telemetry.level).slice(0, 10)})` : ''}`,
    );
  }
  if (typeof telemetry.masteryPercent === 'number') {
    lines.push(`Öğrenci BKT Ustalık Olasılığı P(L): %${Math.round(telemetry.masteryPercent)}`);
  } else if (typeof telemetry.bktMastery === 'number') {
    const pct = telemetry.bktMastery <= 1 ? Math.round(telemetry.bktMastery * 100) : Math.round(telemetry.bktMastery);
    lines.push(`Öğrenci BKT Ustalık Olasılığı P(L): %${pct}`);
  }
  const rootWeakness = telemetry.rootWeaknessTitle || telemetry.rootWeaknessName;
  if (rootWeakness) {
    lines.push(`DAG Kök Ön Koşul Eksikliği: ${String(rootWeakness).slice(0, 120)}`);
  }
  if (Array.isArray(telemetry.misconceptions) && telemetry.misconceptions.length > 0) {
    const mList = telemetry.misconceptions
      .slice(0, 2)
      .map((m) => String(m).slice(0, 120))
      .join(' | ');
    lines.push(`Bilinen Kavram Yanılgıları: ${mList}`);
  }
  if (telemetry.socraticMode && SOCRATIC_PERSONA_PROMPTS[telemetry.socraticMode]) {
    lines.push(SOCRATIC_PERSONA_PROMPTS[telemetry.socraticMode]);
  }
  return lines.length > 0 ? `\n\n[Öğrenci Bilişsel Telemetrisi]\n${lines.join('\n')}` : '';
}

/**
 * Compress telemetry to reduce token usage
 */
function compressTelemetry(telemetry) {
  if (!telemetry || typeof telemetry !== 'object') return {};
  return {
    m: telemetry.masteryPercent || telemetry.bktMastery,
    rw: telemetry.rootWeaknessTitle?.slice(0, 50),
    mc: Array.isArray(telemetry.misconceptions) ? telemetry.misconceptions.slice(0, 2).map(m => String(m).slice(0, 50)) : [],
    sm: telemetry.socraticMode,
    ti: telemetry.topicId?.slice(0, 20),
    tt: telemetry.topicTitle?.slice(0, 50),
  };
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-4)
    .map((turn) => {
      if (!turn || (turn.role !== 'user' && turn.role !== 'assistant')) return null;
      const rawContent = typeof turn.content === 'string' ? turn.content : typeof turn.text === 'string' ? turn.text : '';
      const trimmed = rawContent.trim();
      if (!trimmed) return null;
      return {
        role: turn.role,
        content: trimmed.slice(0, 400),
      };
    })
    .filter(Boolean);
}

export async function getDebriefHint(arg1, arg2, arg3, arg4, arg5, arg6) {
  const isObj = arg1 && typeof arg1 === 'object';
  const questionText = isObj ? arg1.questionText : arg1;
  const userAnswer = isObj ? arg1.userAnswer : arg2;
  const correctAnswer = isObj ? arg1.correctAnswer : arg3;
  const telemetry = isObj ? arg1.telemetry || arg1.studentContext : arg5;
  const apiKey = isObj ? arg1.apiKey : arg4;
  const requestContext = isObj ? arg1.requestContext || {} : arg6 || {};

  const q = String(questionText ?? '').slice(0, 1200);
  const u = String(userAnswer ?? '').slice(0, 300);
  const c = String(correctAnswer ?? '').slice(0, 300);

  const cacheKey = computeCacheKey({
    mode: 'debrief',
    questionText: q,
    userAnswer: u,
    correctAnswer: c,
    telemetry,
  });
  const cached = await getCachedResponse(cacheKey);
  if (cached && typeof cached.hint === 'string') {
    return cached.hint;
  }

  const userPrompt = [
    `Soru: ${q}`,
    `Öğrencinin seçtiği (yanlış) cevap: ${u}`,
    `Doğru cevap: ${c}`,
  ].join('\n');

  const systemPrompt = `${STATIC_SYSTEM_PREFIX}\n\n${MODE_INSTRUCTIONS.debrief}${formatTelemetryContext(telemetry)}`;
  const hint = await callRoutedModel({
    mode: 'debrief',
    topicId: telemetry?.topicId,
    systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
    maxTokens: 150,
    temperature: 0.5,
    userId: requestContext.userId,
    apiKeyOverride: apiKey,
  });

  setCachedResponse(cacheKey, { hint, reply: hint, mode: 'debrief' });
  return hint;
}

export async function handleAiRequest(body = {}, apiKey = undefined, requestContext = {}) {
  const rawMode = typeof body.mode === 'string' ? body.mode : 'debrief';
  const mode = ['debrief', 'socratic_tutor', 'feynman_student', 'micro_quiz_gen'].includes(rawMode)
    ? rawMode
    : 'debrief';
  const telemetry = body.telemetry || body.studentContext || {};

  if (mode === 'debrief') {
    const { questionText, userAnswer, correctAnswer } = body;
    if (
      typeof questionText !== 'string' ||
      !questionText.trim() ||
      typeof userAnswer !== 'string' ||
      !userAnswer.trim() ||
      typeof correctAnswer !== 'string' ||
      !correctAnswer.trim()
    ) {
      const err = new Error('questionText, userAnswer ve correctAnswer zorunludur.');
      err.code = 'INVALID_BODY';
      throw err;
    }

    const cacheKey = computeCacheKey({
      mode: 'debrief',
      questionText,
      userAnswer,
      correctAnswer,
      telemetry,
    });
    const cached = await getCachedResponse(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const hint = await getDebriefHint({
      questionText: questionText.slice(0, 1200),
      userAnswer: userAnswer.slice(0, 300),
      correctAnswer: correctAnswer.slice(0, 300),
      telemetry,
      apiKey,
      requestContext,
    });
    return { hint, reply: hint, mode: 'debrief', cached: false };
  }

  if (mode === 'socratic_tutor' || mode === 'feynman_student') {
    const rawMsg = typeof body.message === 'string' ? body.message : body.questionText;
    if (typeof rawMsg !== 'string' || !rawMsg.trim()) {
      const err = new Error('message alanı zorunludur.');
      err.code = 'INVALID_BODY';
      throw err;
    }
    const message = rawMsg.trim().slice(0, 1200);
    const history = sanitizeHistory(body.history);

    const cacheKey = computeCacheKey({
      mode,
      message,
      telemetry,
      history,
    });
    const cached = await getCachedResponse(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const localScore =
      typeof body.localScore === 'number'
        ? body.localScore
        : typeof body.feynmanPreScore?.score === 'number'
          ? body.feynmanPreScore.score
          : null;
    const missingElements = Array.isArray(body.feynmanPreScore?.missingElements)
      ? body.feynmanPreScore.missingElements.slice(0, 4).join(' ')
      : '';
    const extraFeynmanNote =
      mode === 'feynman_student' && localScore !== null
        ? `\n[Yerel Feynman Rübrik Puanı: ${localScore}/100${missingElements ? ` | Eksik Unsurlar: ${missingElements}` : ''}]`
        : '';

    const systemPrompt = `${STATIC_SYSTEM_PREFIX}\n\n${MODE_INSTRUCTIONS[mode]}${formatTelemetryContext(telemetry)}${extraFeynmanNote}`;
    const messages = [...history, { role: 'user', content: message }];

    const reply = await callRoutedModel({
      mode,
      topicId: telemetry?.topicId,
      systemPrompt,
      messages,
      maxTokens: 200,
      temperature: 0.55,
      userId: requestContext.userId,
      apiKeyOverride: apiKey,
    });

    const payload = { hint: reply, reply, mode, cached: false };
    setCachedResponse(cacheKey, payload);
    return payload;
  }

  // mode === 'micro_quiz_gen'
  const topicName = String(
    body.topicName ||
      telemetry.subtopicTitle ||
      telemetry.topicTitle ||
      telemetry.topicName ||
      body.questionText ||
      '',
  )
    .trim()
    .slice(0, 200);
  const topicId = String(body.topicId || telemetry.topicId || 'custom-topic').trim().slice(0, 120);
  const subject = String(body.subject || telemetry.subject || 'Matematik').trim().slice(0, 60);
  const level = String(body.level || telemetry.level || 'TYT').trim().slice(0, 10);

  if (!topicName) {
    const err = new Error('topicName alanı zorunludur.');
    err.code = 'INVALID_BODY';
    throw err;
  }

  const cacheKey = computeCacheKey({
    mode: 'micro_quiz_gen',
    questionText: `${level}:${subject}:${topicName}`,
    topicId,
  });
  const cached = await getCachedResponse(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const systemPrompt = `${STATIC_SYSTEM_PREFIX}\n\n${MODE_INSTRUCTIONS.micro_quiz_gen}${formatTelemetryContext(telemetry)}`;
  const userPrompt = `${level} ${subject} dersi "${topicName}" alt konusu için 3 adet kavramsal çoktan seçmeli soru üret. Sadece JSON dizisi döndür.`;

  const rawJson = await callRoutedModel({
    mode,
    topicId,
    systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
    maxTokens: 450,
    temperature: 0.4,
    userId: requestContext.userId,
    apiKeyOverride: apiKey,
  });

  const jsonMatch = rawJson.match(/\[[\s\S]*\]/);
  let parsed = [];
  if (jsonMatch) {
    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      parsed = [];
    }
  }

  const questions = Array.isArray(parsed)
    ? parsed
        .filter(
          (q) =>
            q &&
            (typeof q.prompt === 'string' || typeof q.question === 'string') &&
            Array.isArray(q.options) &&
            q.options.length >= 2 &&
            (typeof q.answerIndex === 'number' || typeof q.correctIndex === 'number'),
        )
        .slice(0, 5)
        .map((q) => {
          const text = String(q.prompt || q.question).slice(0, 400);
          const options = q.options.slice(0, 5).map((o) => String(o).slice(0, 150));
          const rawIdx = typeof q.answerIndex === 'number' ? q.answerIndex : q.correctIndex;
          const idx = Math.max(0, Math.min(options.length - 1, Number(rawIdx) || 0));
          const hint =
            typeof q.socraticHint === 'string'
              ? q.socraticHint.slice(0, 300)
              : `${topicName} kavramının temel tanımını ve şıklar arasındaki neden-sonuç ilişkisini tekrar düşün.`;
          const explanation =
            typeof q.explanation === 'string' ? q.explanation.slice(0, 300) : hint;
          return {
            prompt: text,
            question: text,
            options,
            answerIndex: idx,
            correctIndex: idx,
            explanation,
            socraticHint: hint,
          };
        })
    : [];

  if (questions.length === 0) {
    const err = new Error('Soru üretilemedi.');
    err.code = 'EMPTY_HINT';
    throw err;
  }

  const payload = {
    hint: `${topicName} için ${questions.length} soru hazırlandı.`,
    reply: `${topicName} için ${questions.length} soru hazırlandı.`,
    questions,
    mode: 'micro_quiz_gen',
    cached: false,
  };
  setCachedResponse(cacheKey, payload);
  return payload;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Sadece POST istekleri kabul edilir.', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const clientIp = extractClientIp(req);
  let access = { userId: null, tier: 'free' };
  try {
    access = await resolveAiAccess(req.headers?.authorization);
  } catch {
    // Failed identity lookup never grants a paid tier.
  }

  if (!checkDebriefRateLimit(Date.now(), clientIp, access.tier, access.userId)) {
    res.status(429).json({
      error: 'Çok fazla istek gönderildi. Lütfen bir dakika sonra tekrar dene.',
      code: 'RATE_LIMITED',
      tier: access.tier,
    });
    return;
  }

  try {
    const result = await handleAiRequest(req.body || {}, undefined, access);
    res.status(200).json(result);
  } catch (err) {
    const code = err?.code || 'UNKNOWN';
    if (code === 'INVALID_BODY') {
      res.status(400).json({ error: err.message, code });
    } else if (code === 'NO_API_KEY' || code === 'BUDGET_GUARD_UNAVAILABLE' || code === 'BUDGET_SETTLEMENT_FAILED') {
      res.status(503).json({ error: 'Archie koçluğu şu anda kullanılamıyor. Sunucu ayarlarını kontrol et.', code });
    } else if (code === 'AI_BUDGET_EXCEEDED' || code === 'RATE_LIMITED') {
      res.status(429).json({ error: 'Aylık AI kullanım bütçesi doldu. Daha sonra tekrar dene.', code });
    } else if (code === 'PROVIDER_RATE_LIMITED') {
      res.status(503).json({ error: 'AI sağlayıcıları şu anda yoğun. Kısa süre sonra tekrar dene.', code });
    } else if (code === 'PROVIDER_TIMEOUT') {
      res.status(504).json({
        error: 'Archie\'ye şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene.',
        code,
      });
    } else {
      res.status(502).json({
        error: 'Archie\'ye şu anda ulaşılamıyor. Lütfen daha sonra tekrar dene.',
        code,
      });
    }
  }
}

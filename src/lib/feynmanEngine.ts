/**
 * Feynman Pre-Scorer, Socratic Difficulty Modes, & Oyster Reward Engine
 * Ported from script.js (SOCRATIC_MODES, scoreFeynmanExplanation, awardFeynmanOysters)
 * Provides a $0 / 0ms local heuristic evaluator for Feynman "Teach-Back" explanations
 * and tracks Feynman & Socratic logs for Ecosystem creature metrics.
 */

export type SocraticModeKey = '1.0' | '1.5' | '2.0';

export interface SocraticModeConfig {
  key: SocraticModeKey;
  mult: number;
  label: string;
  desc: string;
  badge: string;
}

export const SOCRATIC_MODES: Record<SocraticModeKey, SocraticModeConfig> = {
  '1.0': {
    key: '1.0',
    mult: 1.0,
    label: '1.0x Tatlı Meraklı',
    desc: 'Nazik ve temel sorular sorar.',
    badge: '🌱 1.0x',
  },
  '1.5': {
    key: '1.5',
    mult: 1.5,
    label: '1.5x Sorgulayıcı Dedektif',
    desc: 'Neden-sonuç ilişkilerini ve örnekleri kurcalar.',
    badge: '🔍 1.5x',
  },
  '2.0': {
    key: '2.0',
    mult: 2.0,
    label: '2.0x Şüpheci Sıra Arkadaşı',
    desc: 'Uç durumları sorar, ezber cümleleri kabul etmez!',
    badge: '⚡ 2.0x',
  },
};

const OYSTERS_KEY = 'archie.oysters';
const SOCRATIC_MODE_KEY = 'archie.socraticMode';
const FEYNMAN_LOG_KEY = 'archie.feynmanLog';
const SOCRATIC_LOG_KEY = 'archie.socraticLog';

export interface FeynmanLogEntry {
  topicId: string;
  subtopic?: string;
  score: number;
  oysters: number;
  mode: SocraticModeKey;
  wordCount: number;
  date: string;
}

export interface SocraticLogEntry {
  topicId: string;
  mode: SocraticModeKey;
  wordCount: number;
  timestamp: string;
}

export interface FeynmanRubricBreakdown {
  score: number;
  wordCount: number;
  charLength: number;
  hasSufficientLength: boolean;
  hasDeepLength: boolean;
  hasAnalogyOrExample: boolean;
  hasCausalReasoning: boolean;
  hasSynthesisSummary: boolean;
  missingElements: string[];
  localCoachFeedback: string;
}

function safeReadStorage(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

export function getSocraticMode(): SocraticModeKey {
  const raw = safeReadStorage(SOCRATIC_MODE_KEY);
  if (raw === '1.0' || raw === '1.5' || raw === '2.0') {
    return raw;
  }
  return '1.0';
}

export function setSocraticMode(mode: SocraticModeKey): void {
  if (SOCRATIC_MODES[mode]) {
    safeWriteStorage(SOCRATIC_MODE_KEY, mode);
  }
}

export function feynmanMultiplier(mode?: SocraticModeKey): number {
  const active = mode || getSocraticMode();
  return SOCRATIC_MODES[active]?.mult ?? 1.0;
}

export function getOysters(): number {
  const raw = safeReadStorage(OYSTERS_KEY);
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

export function addOysters(amount: number): number {
  const delta = Math.max(0, Math.round(Number(amount) || 0));
  const next = getOysters() + delta;
  safeWriteStorage(OYSTERS_KEY, String(next));
  return next;
}

export function spendOysters(amount: number): boolean {
  const cost = Math.max(0, Math.round(Number(amount) || 0));
  const current = getOysters();
  if (current < cost) return false;
  safeWriteStorage(OYSTERS_KEY, String(current - cost));
  return true;
}

/**
 * Deterministic rule-based Feynman explanation scorer (0 - 100).
 * Preserves exact scoring weights from vanilla script.js while running in 0ms.
 */
export function scoreFeynmanExplanation(text: string): number {
  const clean = String(text || '').trim();
  if (!clean) return 0;

  let score = 0;
  if (clean.length >= 60) score += 15;
  if (clean.length >= 140) score += 20;
  if (clean.length >= 220) score += 15;
  if (/örnek|mesela|gibi|benzet|düşün/i.test(clean)) score += 20;
  if (/çünkü|neden|bu yüzden|sonuç olarak|dolayısıyla/i.test(clean)) score += 20;
  if (/kısaca|özetle|temelde|aslında/i.test(clean)) score += 10;

  return Math.max(0, Math.min(100, score));
}

export function analyzeFeynmanExplanation(
  text: string,
  topicTitle = 'bu konu'
): FeynmanRubricBreakdown {
  const clean = String(text || '').trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const score = scoreFeynmanExplanation(clean);

  const hasSufficientLength = clean.length >= 60;
  const hasDeepLength = clean.length >= 140;
  const hasAnalogyOrExample = /örnek|mesela|gibi|benzet|düşün/i.test(clean);
  const hasCausalReasoning = /çünkü|neden|bu yüzden|sonuç olarak|dolayısıyla/i.test(clean);
  const hasSynthesisSummary = /kısaca|özetle|temelde|aslında/i.test(clean);

  const missingElements: string[] = [];
  if (!hasSufficientLength) {
    missingElements.push('Anlatımın çok kısa; kavramı kendi cümlelerinle biraz daha açmalısın.');
  }
  if (!hasAnalogyOrExample) {
    missingElements.push('Günlük hayattan bir örnek veya benzetme ("mesela", "gibi") ekle.');
  }
  if (!hasCausalReasoning) {
    missingElements.push('Neden-sonuç bağlacı ("çünkü", "bu yüzden", "dolayısıyla") kurarak mantığını açıkla.');
  }
  if (!hasSynthesisSummary) {
    missingElements.push('Sonunda "özetle" veya "temelde" diyerek ana fikri tek cümlede toparla.');
  }

  let localCoachFeedback: string;
  if (score >= 85) {
    localCoachFeedback = `Harika bir Feynman anlatımı! ${topicTitle} konusunu hem neden-sonuç ilişkisiyle hem de somut örnekle çok berrak açıkladın. Şimdi sırada uç bir durum var: Bu kuralın çalışmadığı bir istisna düşünebilir misin?`;
  } else if (score >= 60) {
    const tip = missingElements[0] || 'Biraz daha derinleştirebilirsin.';
    localCoachFeedback = `Güzel gidiyorsun (%${score} berraklık)! Temel mantığı yakalamışsın. Anlatımını tam ustalığa taşımak için ipucu: ${tip}`;
  } else {
    const tips = missingElements.slice(0, 2).join(' Ayrıca: ');
    localCoachFeedback = `Henüz başlangıç aşamasındayız (%${score} berraklık). Lemmy'nin tam anlaması için: ${tips}`;
  }

  return {
    score,
    wordCount: words.length,
    charLength: clean.length,
    hasSufficientLength,
    hasDeepLength,
    hasAnalogyOrExample,
    hasCausalReasoning,
    hasSynthesisSummary,
    missingElements,
    localCoachFeedback,
  };
}

export function awardFeynmanOysters(
  score: number,
  topicId: string,
  subtopic?: string,
  explanationText?: string
): number {
  const mode = getSocraticMode();
  const base = score >= 85 ? 8 : score >= 65 ? 5 : score >= 45 ? 3 : 1;
  const earned = Math.max(1, Math.round(base * feynmanMultiplier(mode)));
  addOysters(earned);

  const logs = getFeynmanLogs();
  const words = explanationText
    ? explanationText.trim().split(/\s+/).filter(Boolean).length
    : Math.round(score / 2);

  logs.push({
    topicId: topicId || 'general',
    subtopic,
    score,
    oysters: earned,
    mode,
    wordCount: words,
    date: new Date().toISOString(),
  });
  safeWriteStorage(FEYNMAN_LOG_KEY, JSON.stringify(logs.slice(-100)));
  return earned;
}

export function awardWeakQuizOysters(correctCount: number, total: number): number {
  if (!total || correctCount <= 0) return 0;
  const ratio = correctCount / total;
  const base = ratio >= 0.8 ? 6 : ratio >= 0.5 ? 3 : 1;
  const earned = Math.max(1, Math.round(base * feynmanMultiplier()));
  addOysters(earned);
  return earned;
}

export function getFeynmanLogs(): FeynmanLogEntry[] {
  const raw = safeReadStorage(FEYNMAN_LOG_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getSocraticLogs(): SocraticLogEntry[] {
  const raw = safeReadStorage(SOCRATIC_LOG_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordSocraticInteraction(
  topicId: string,
  text: string,
  mode?: SocraticModeKey
): void {
  const clean = String(text || '').trim();
  if (!clean) return;
  const wordCount = clean.split(/\s+/).filter(Boolean).length;
  const logs = getSocraticLogs();
  logs.push({
    topicId: topicId || 'general',
    mode: mode || getSocraticMode(),
    wordCount,
    timestamp: new Date().toISOString(),
  });
  safeWriteStorage(SOCRATIC_LOG_KEY, JSON.stringify(logs.slice(-150)));
}

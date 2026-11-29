/**
 * Prompt Compression to Reduce Token Usage
 * Compresses telemetry and prompts to minimize API costs
 */

import type { StudentTelemetry } from './aiRouter';

/**
 * Compressed telemetry format for API calls
 */
export interface CompressedTelemetry {
  m: number; // masteryPercent
  rw?: string; // rootWeaknessTitle (truncated)
  rwm?: number; // rootWeaknessMasteryPercent
  mc: string[]; // misconceptions (max 2, truncated)
  sm: string; // socraticMode
  ti: string; // topicId (truncated)
  tt: string; // topicTitle (truncated)
  su: string; // subject (truncated)
  lv: string; // level (truncated)
  st?: string; // subtopicTitle (truncated)
}

/**
 * Compress telemetry to reduce token usage
 */
export function compressTelemetry(telemetry: StudentTelemetry): CompressedTelemetry {
  return {
    m: telemetry.masteryPercent,
    rw: telemetry.rootWeaknessTitle?.slice(0, 50),
    rwm: telemetry.rootWeaknessMasteryPercent,
    mc: telemetry.misconceptions.slice(0, 2).map((m) => m.slice(0, 50)),
    sm: telemetry.socraticMode,
    ti: telemetry.topicId.slice(0, 20),
    tt: telemetry.topicTitle.slice(0, 50),
    su: telemetry.subject.slice(0, 20),
    lv: telemetry.level,
    st: telemetry.subtopicTitle?.slice(0, 50),
  };
}

/**
 * Compress question text
 */
export function compressQuestion(text: string, maxLength: number = 300): string {
  return text.slice(0, maxLength);
}

/**
 * Compress answer text
 */
export function compressAnswer(text: string, maxLength: number = 100): string {
  return text.slice(0, maxLength);
}

/**
 * Compress history for API calls
 */
export interface CompressedHistoryItem {
  r: 'user' | 'assistant'; // role
  c: string; // content (truncated)
}

export function compressHistory(
  history: Array<{ role: string; content: string }>,
  maxItems: number = 4,
  maxLength: number = 200
): CompressedHistoryItem[] {
  return history
    .slice(-maxItems)
    .map((item) => ({
      r: item.role === 'user' ? 'user' : 'assistant',
      c: item.content.slice(0, maxLength),
    }));
}

/**
 * Compress system prompt by removing redundant parts
 */
export function compressSystemPrompt(prompt: string): string {
  // Remove excessive whitespace
  let compressed = prompt.replace(/\s+/g, ' ').trim();

  // Remove duplicate phrases
  const phrases = compressed.split('. ');
  const uniquePhrases = [...new Set(phrases)];
  compressed = uniquePhrases.join('. ');

  // Truncate if still too long
  if (compressed.length > 500) {
    compressed = compressed.slice(0, 500);
  }

  return compressed;
}

/**
 * Estimate token count (rough approximation)
 * Assumes ~4 characters per token for English, ~3 for Turkish
 */
export function estimateTokenCount(text: string, language: 'en' | 'tr' = 'tr'): number {
  const charsPerToken = language === 'tr' ? 3 : 4;
  return Math.ceil(text.length / charsPerToken);
}

/**
 * Calculate compression ratio
 */
export function calculateCompressionRatio(original: string, compressed: string): number {
  if (original.length === 0) return 0;
  return ((original.length - compressed.length) / original.length) * 100;
}

/**
 * Build compressed API payload
 */
export interface CompressedApiPayload {
  sys: string; // compressed system prompt
  m: string; // mode
  t: string; // compressed telemetry
  h?: CompressedHistoryItem[]; // compressed history
  q?: string; // compressed question
  u?: string; // compressed user answer
  c?: string; // compressed correct answer
}

export function buildCompressedPayload({
  systemPrompt,
  mode,
  telemetry,
  history,
  questionText,
  userAnswer,
  correctAnswer,
}: {
  systemPrompt: string;
  mode: string;
  telemetry?: StudentTelemetry;
  history?: Array<{ role: string; content: string }>;
  questionText?: string;
  userAnswer?: string;
  correctAnswer?: string;
}): CompressedApiPayload {
  const payload: CompressedApiPayload = {
    sys: compressSystemPrompt(systemPrompt),
    m: mode,
    t: telemetry ? JSON.stringify(compressTelemetry(telemetry)) : '{}',
  };

  if (history && history.length > 0) {
    payload.h = compressHistory(history);
  }

  if (questionText) {
    payload.q = compressQuestion(questionText);
  }

  if (userAnswer) {
    payload.u = compressAnswer(userAnswer);
  }

  if (correctAnswer) {
    payload.c = compressAnswer(correctAnswer);
  }

  return payload;
}

/**
 * Decompress payload for local use (if needed)
 */
export function decompressPayload(payload: CompressedApiPayload): {
  systemPrompt: string;
  mode: string;
  telemetry?: StudentTelemetry;
  history?: Array<{ role: string; content: string }>;
  questionText?: string;
  userAnswer?: string;
  correctAnswer?: string;
} {
  return {
    systemPrompt: payload.sys,
    mode: payload.m,
    telemetry: payload.t ? JSON.parse(payload.t) : undefined,
    history: payload.h?.map((item) => ({
      role: item.r,
      content: item.c,
    })),
    questionText: payload.q,
    userAnswer: payload.u,
    correctAnswer: payload.c,
  };
}

/**
 * Semantic Caching with Similarity Detection
 * Caches similar questions even if not exact matches
 * Uses simple text similarity metrics (can be upgraded to embeddings)
 */

import { normalizeCacheKey } from './aiRouter';

export interface SemanticCacheEntry {
  cacheKey: string;
  originalQuestion: string;
  response: string;
  timestamp: number;
  embedding?: number[]; // Placeholder for future embedding support
}

const SEMANTIC_CACHE_KEY = 'archie.semantic.cache.v1';
const SIMILARITY_THRESHOLD = 0.85; // 85% similarity threshold
const MAX_SEMANTIC_CACHE_SIZE = 200;

/**
 * Calculate Jaccard similarity between two strings
 * Based on word/token overlap
 */
export function calculateJaccardSimilarity(str1: string, str2: string): number {
  const tokenize = (s: string) => {
    const normalized = s.toLowerCase().replace(/[^\w\sğüşıöç]/g, '').split(/\s+/);
    return new Set(normalized.filter((w) => w.length > 2));
  };

  const set1 = tokenize(str1);
  const set2 = tokenize(str2);

  if (set1.size === 0 && set2.size === 0) return 1;
  if (set1.size === 0 || set2.size === 0) return 0;

  const intersection = new Set([...set1].filter((x) => set2.has(x)));
  const union = new Set([...set1, ...set2]);

  return intersection.size / union.size;
}

/**
 * Calculate Levenshtein distance (edit distance)
 */
export function calculateLevenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
}

/**
 * Calculate normalized similarity (0-1) based on Levenshtein distance
 */
export function calculateEditDistanceSimilarity(str1: string, str2: string): number {
  const maxLen = Math.max(str1.length, str2.length);
  if (maxLen === 0) return 1;
  const distance = calculateLevenshteinDistance(str1, str2);
  return 1 - distance / maxLen;
}

/**
 * Combined similarity score (average of Jaccard and edit distance)
 */
export function calculateCombinedSimilarity(str1: string, str2: string): number {
  // Cap length so the O(m*n) Levenshtein DP stays cheap on long prompts.
  const a = str1.slice(0, 300);
  const b = str2.slice(0, 300);
  const jaccard = calculateJaccardSimilarity(a, b);
  const editDist = calculateEditDistanceSimilarity(a, b);
  return (jaccard + editDist) / 2;
}

/**
 * Get semantic cache from localStorage
 */
function getSemanticCache(): Map<string, SemanticCacheEntry> {
  try {
    if (typeof localStorage === 'undefined') return new Map();
    const raw = localStorage.getItem(SEMANTIC_CACHE_KEY);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw) as Record<string, SemanticCacheEntry>;
    return new Map(Object.entries(parsed));
  } catch {
    return new Map();
  }
}

/**
 * Save semantic cache to localStorage
 */
function saveSemanticCache(cache: Map<string, SemanticCacheEntry>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const obj = Object.fromEntries(cache);
    localStorage.setItem(SEMANTIC_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Find semantically similar cached response
 */
export function findSemanticCacheHit(question: string): string | null {
  const cache = getSemanticCache();
  let bestMatch: { key: string; similarity: number } | null = null;

  for (const [key, entry] of cache.entries()) {
    const similarity = calculateCombinedSimilarity(question, entry.originalQuestion);
    if (similarity >= SIMILARITY_THRESHOLD) {
      if (!bestMatch || similarity > bestMatch.similarity) {
        bestMatch = { key, similarity };
      }
    }
  }

  if (bestMatch) {
    const entry = cache.get(bestMatch.key);
    return entry?.response || null;
  }

  return null;
}

/**
 * Add entry to semantic cache
 */
export function addToSemanticCache(question: string, response: string): void {
  const cache = getSemanticCache();
  const cacheKey = normalizeCacheKey([question, response]);

  // Evict oldest entries if cache is full
  if (cache.size >= MAX_SEMANTIC_CACHE_SIZE) {
    const entries = Array.from(cache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
    const toRemove = entries.slice(0, Math.floor(MAX_SEMANTIC_CACHE_SIZE * 0.1));
    for (const [key] of toRemove) {
      cache.delete(key);
    }
  }

  cache.set(cacheKey, {
    cacheKey,
    originalQuestion: question,
    response,
    timestamp: Date.now(),
  });

  saveSemanticCache(cache);
}

/**
 * Clear semantic cache
 */
export function clearSemanticCache(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(SEMANTIC_CACHE_KEY);
  } catch {
    // Ignore errors
  }
}

/**
 * Get semantic cache statistics
 */
export function getSemanticCacheStats(): {
  size: number;
  avgSimilarity: number;
  hitRate: number;
} {
  const cache = getSemanticCache();
  return {
    size: cache.size,
    avgSimilarity: 0, // Would need to track actual hits
    hitRate: 0, // Would need to track actual hits
  };
}

/**
 * Upgrade to embedding-based similarity (future enhancement)
 * This would use OpenAI or local embeddings for better semantic matching
 */
export interface EmbeddingModel {
  generateEmbedding(text: string): Promise<number[]>;
  calculateCosineSimilarity(embedding1: number[], embedding2: number[]): number;
}

export class SimpleEmbeddingModel implements EmbeddingModel {
  async generateEmbedding(text: string): Promise<number[]> {
    // Placeholder for future embedding implementation
    // For now, returns a simple hash-based vector
    const hash = this.simpleHash(text);
    return [hash % 1000 / 1000, (hash * 7) % 1000 / 1000];
  }

  calculateCosineSimilarity(embedding1: number[], embedding2: number[]): number {
    const dotProduct = embedding1.reduce((sum, val, i) => sum + val * embedding2[i], 0);
    const magnitude1 = Math.sqrt(embedding1.reduce((sum, val) => sum + val * val, 0));
    const magnitude2 = Math.sqrt(embedding2.reduce((sum, val) => sum + val * val, 0));
    return magnitude1 && magnitude2 ? dotProduct / (magnitude1 * magnitude2) : 0;
  }

  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
}

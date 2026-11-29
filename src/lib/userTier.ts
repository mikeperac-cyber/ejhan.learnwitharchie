/**
 * User Tier System for AI Rate Limiting
 * Implements three tiers: free, premium, education
 * Each tier has different daily AI energy limits and rate limits
 */

export type UserTier = 'free' | 'premium' | 'education';

export interface TierLimits {
  dailyAiEnergy: number;
  perMinuteRequests: number;
  maxHistoryLength: number;
  priority: number;
}

export const TIER_LIMITS: Record<UserTier, TierLimits> = {
  free: {
    dailyAiEnergy: 10,
    perMinuteRequests: 5,
    maxHistoryLength: 4,
    priority: 1,
  },
  premium: {
    dailyAiEnergy: 100,
    perMinuteRequests: 30,
    maxHistoryLength: 10,
    priority: 3,
  },
  education: {
    dailyAiEnergy: 50,
    perMinuteRequests: 15,
    maxHistoryLength: 8,
    priority: 2,
  },
};

const USER_TIER_KEY = 'archie.user.tier.v1';
const TIER_DAILY_USAGE_KEY = 'archie.tier.usage.v1';

function safeRead(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Get the current user's tier
 * Defaults to 'free' if not set
 */
export function getUserTier(): UserTier {
  const raw = safeRead(USER_TIER_KEY);
  if (raw && (raw === 'free' || raw === 'premium' || raw === 'education')) {
    return raw as UserTier;
  }
  return 'free';
}

/**
 * Set the user's tier
 * This would typically be called after authentication with Supabase
 */
export function setUserTier(tier: UserTier): void {
  safeWrite(USER_TIER_KEY, tier);
}

/**
 * Get the daily usage for the current tier
 */
function getDailyUsage(): { date: string; count: number } {
  const today = getTodayKey();
  const raw = safeRead(TIER_DAILY_USAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { date: string; count: number };
      if (parsed.date === today && typeof parsed.count === 'number') {
        return parsed;
      }
    } catch {
      // Fallback to fresh day initialization
    }
  }
  return { date: today, count: 0 };
}

/**
 * Record an AI request for the current tier
 * Returns true if within limits, false if exceeded
 */
export function recordAiRequest(): boolean {
  const tier = getUserTier();
  const limits = TIER_LIMITS[tier];
  const usage = getDailyUsage();

  if (usage.count >= limits.dailyAiEnergy) {
    return false;
  }

  const nextUsage = {
    date: usage.date,
    count: usage.count + 1,
  };
  safeWrite(TIER_DAILY_USAGE_KEY, JSON.stringify(nextUsage));
  return true;
}

/**
 * Recharge AI energy by reducing today's usage count (SM-2 reviews, Pomodoros).
 * Returns the new remaining energy. Count never drops below 0 and can never
 * exceed the tier's dailyAiEnergy cap.
 */
export function rechargeTierEnergy(amount: number): number {
  const usage = getDailyUsage();
  const next = {
    date: usage.date,
    count: Math.max(0, usage.count - Math.max(0, Math.floor(amount))),
  };
  safeWrite(TIER_DAILY_USAGE_KEY, JSON.stringify(next));
  return getRemainingAiEnergy();
}

/**
 * Get remaining AI energy for the current tier
 */
export function getRemainingAiEnergy(): number {
  const tier = getUserTier();
  const limits = TIER_LIMITS[tier];
  const usage = getDailyUsage();
  return Math.max(0, limits.dailyAiEnergy - usage.count);
}

/**
 * Get the tier limits for the current user
 */
export function getTierLimits(): TierLimits {
  const tier = getUserTier();
  return TIER_LIMITS[tier];
}

/**
 * Check if user can make a request based on per-minute rate limit
 * This is a client-side check; server-side validation is also needed
 */
export function checkRateLimit(lastRequestTime: number | null): boolean {
  const tier = getUserTier();
  const limits = TIER_LIMITS[tier];
  const now = Date.now();

  if (!lastRequestTime) return true;

  const timeSinceLastRequest = now - lastRequestTime;
  const minInterval = 60000 / limits.perMinuteRequests; // milliseconds between requests

  return timeSinceLastRequest >= minInterval;
}

/**
 * Get tier display name for UI
 */
export function getTierDisplayName(tier: UserTier): string {
  const names: Record<UserTier, string> = {
    free: 'Ücretsiz',
    premium: 'Premium',
    education: 'Eğitim',
  };
  return names[tier];
}

/**
 * Check if user can upgrade to a higher tier
 * This would integrate with Supabase authentication
 */
export function canUpgradeTier(): boolean {
  const currentTier = getUserTier();
  return currentTier !== 'premium';
}

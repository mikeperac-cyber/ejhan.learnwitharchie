/**
 * Supabase-based persistent AI response cache
 * Replaces localStorage cache with database-backed caching
 * Supports multi-instance deployment and analytics
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Minimal schema types for the tables this module touches (see supabase/schema.sql).
interface Database {
  public: {
    Tables: {
      ai_response_cache: {
        Row: {
          id: string;
          cache_key: string;
          response: string;
          mode: string;
          topic_id: string | null;
          created_at: string;
          expires_at: string;
          hit_count: number;
          last_hit_at: string | null;
        };
        Insert: {
          cache_key: string;
          response: string;
          mode: string;
          topic_id?: string | null;
          expires_at: string;
          hit_count?: number;
          last_hit_at?: string | null;
        };
        Update: Record<string, unknown>;
        Relationships: [];
      };
      ai_usage_analytics: {
        Row: {
          id: string;
          user_id: string | null;
          mode: string;
          topic_id: string | null;
          cache_hit: boolean;
          tokens_used: number | null;
          cost_usd: number | null;
          created_at: string;
        };
        Insert: {
          user_id?: string | null;
          mode: string;
          topic_id?: string | null;
          cache_hit: boolean;
          tokens_used?: number | null;
          cost_usd?: number | null;
        };
        Update: Record<string, unknown>;
        Relationships: [];
      };
      user_tiers: {
        Row: {
          id: string;
          user_id: string;
          tier: string;
          valid_until: string | null;
        };
        Insert: Record<string, never>;
        Update: Record<string, unknown>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

let supabase: SupabaseClient<Database> | null = null;

function getSupabaseClient() {
  if (!supabase && supabaseUrl && supabaseAnonKey) {
    supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
  }
  return supabase;
}

export interface CacheEntry {
  cache_key: string;
  response: string;
  mode: string;
  topic_id?: string;
  created_at: string;
  expires_at: string;
  hit_count: number;
  last_hit_at?: string;
}

export interface UsageAnalytics {
  user_id?: string;
  mode: string;
  topic_id?: string;
  cache_hit: boolean;
  tokens_used?: number;
  cost_usd?: number;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours (increased from 1 hour)

/**
 * Get cached response from Supabase
 */
export async function getCachedResponse(cacheKey: string): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('ai_response_cache')
      .select('response, expires_at, hit_count')
      .eq('cache_key', cacheKey)
      .single();

    if (error || !data) return null;

    const typedData = data as { response: string; expires_at: string; hit_count?: number };

    // Check if expired
    const expiresAt = new Date(typedData.expires_at).getTime();
    if (Date.now() >= expiresAt) {
      // Delete expired entry
      await client.from('ai_response_cache').delete().eq('cache_key', cacheKey);
      return null;
    }

    // Return cached response (skip hit count update for now to avoid type issues)
    return typedData.response;
  } catch (err) {
    console.error('Error fetching from Supabase cache:', err);
    return null;
  }
}

/**
 * Set cached response in Supabase
 */
export async function setCachedResponse(
  cacheKey: string,
  response: string,
  mode: string,
  topicId?: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  try {
    const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString();

    const { error } = await client
      .from('ai_response_cache')
      .insert({
        cache_key: cacheKey,
        response,
        mode,
        topic_id: topicId,
        expires_at: expiresAt,
        hit_count: 1,
        last_hit_at: new Date().toISOString(),
      });

    if (error) {
      // If duplicate key error, ignore (it's already cached)
      if (error.code !== '23505') {
        console.error('Error setting Supabase cache:', error);
      }
    }
  } catch (err) {
    console.error('Error setting Supabase cache:', err);
  }
}

/**
 * Log AI usage analytics
 */
export async function logAiUsage(analytics: UsageAnalytics): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  try {
    const { error } = await client.from('ai_usage_analytics').insert({
      user_id: analytics.user_id || null,
      mode: analytics.mode,
      topic_id: analytics.topic_id || null,
      cache_hit: analytics.cache_hit,
      tokens_used: analytics.tokens_used || null,
      cost_usd: analytics.cost_usd || null,
    });

    if (error) {
      console.error('Error logging AI usage:', error);
    }
  } catch (err) {
    console.error('Error logging AI usage:', err);
  }
}

/**
 * Get user's tier from Supabase
 */
export async function getUserTierFromSupabase(userId: string): Promise<'free' | 'premium' | 'education'> {
  const client = getSupabaseClient();
  if (!client) return 'free';

  try {
    const { data, error } = await client
      .from('user_tiers')
      .select('tier, valid_until')
      .eq('user_id', userId)
      .single();

    if (error || !data) return 'free';

    // Check if tier is still valid
    const tierData = data as { tier: string; valid_until?: string };
    if (tierData.valid_until) {
      const validUntil = new Date(tierData.valid_until).getTime();
      if (Date.now() >= validUntil) {
        return 'free';
      }
    }

    return tierData.tier as 'free' | 'premium' | 'education';
  } catch (err) {
    console.error('Error fetching user tier:', err);
    return 'free';
  }
}

/**
 * Clean up expired cache entries (should be called periodically)
 */
export async function cleanupExpiredCache(): Promise<number> {
  const client = getSupabaseClient();
  if (!client) return 0;

  try {
    const { data, error } = await client
      .from('ai_response_cache')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .select();

    if (error) {
      console.error('Error cleaning up cache:', error);
      return 0;
    }

    return data?.length || 0;
  } catch (err) {
    console.error('Error cleaning up cache:', err);
    return 0;
  }
}

/**
 * Get cache statistics for analytics
 */
export async function getCacheStats(): Promise<{
  totalEntries: number;
  totalHits: number;
  avgHitsPerEntry: number;
  cacheHitRate: number;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { totalEntries: 0, totalHits: 0, avgHitsPerEntry: 0, cacheHitRate: 0 };
  }

  try {
    const { data: cacheData, error: cacheError } = await client
      .from('ai_response_cache')
      .select('hit_count');

    if (cacheError || !cacheData) {
      return { totalEntries: 0, totalHits: 0, avgHitsPerEntry: 0, cacheHitRate: 0 };
    }

    const totalEntries = cacheData.length;
    const totalHits = cacheData.reduce((sum, entry) => sum + ((entry as { hit_count?: number }).hit_count || 0), 0);
    const avgHitsPerEntry = totalEntries > 0 ? totalHits / totalEntries : 0;

    // Get total requests vs cache hits from analytics
    const { data: analyticsData, error: analyticsError } = await client
      .from('ai_usage_analytics')
      .select('cache_hit');

    if (analyticsError || !analyticsData) {
      return { totalEntries, totalHits, avgHitsPerEntry, cacheHitRate: 0 };
    }

    const totalRequests = analyticsData.length;
    const cacheHits = analyticsData.filter((entry) => (entry as { cache_hit: boolean }).cache_hit).length;
    const cacheHitRate = totalRequests > 0 ? cacheHits / totalRequests : 0;

    return { totalEntries, totalHits, avgHitsPerEntry, cacheHitRate };
  } catch (err) {
    console.error('Error getting cache stats:', err);
    return { totalEntries: 0, totalHits: 0, avgHitsPerEntry: 0, cacheHitRate: 0 };
  }
}

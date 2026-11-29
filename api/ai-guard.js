function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  return url && serviceRoleKey ? { url: url.replace(/\/+$/, ''), serviceRoleKey, publicKey } : null;
}

async function supabaseRest(path, { method = 'GET', body, token } = {}) {
  const config = getSupabaseConfig();
  if (!config) throw new Error('Supabase service credentials are missing.');

  const headers = {
    apikey: token ? config.publicKey || config.serviceRoleKey : config.serviceRoleKey,
    Authorization: `Bearer ${token || config.serviceRoleKey}`,
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${config.url}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const responseText = await response.text();
  let data = null;
  try {
    data = responseText ? JSON.parse(responseText) : null;
  } catch {
    data = responseText;
  }

  if (!response.ok) {
    const error = new Error(`Supabase returned HTTP ${response.status}.`);
    error.detail = typeof data === 'string' ? data.slice(0, 300) : data?.message;
    throw error;
  }

  return data;
}

function createGuardError(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function configuredBudget() {
  const raw = Number(process.env.AI_MONTHLY_BUDGET_USD);
  if (!Number.isFinite(raw) || raw <= 0) return 50;
  return Math.min(raw, 50);
}

export async function resolveAiAccess(authorizationHeader) {
  const token = typeof authorizationHeader === 'string'
    ? authorizationHeader.match(/^Bearer\s+(.+)$/i)?.[1]
    : undefined;

  if (!token || token.length > 4096) return { userId: null, tier: 'free' };

  if (!getSupabaseConfig()) return { userId: null, tier: 'free' };

  let authData;
  try {
    authData = await supabaseRest('/auth/v1/user', { token });
  } catch {
    return { userId: null, tier: 'free' };
  }
  if (!authData?.id) return { userId: null, tier: 'free' };

  const userId = authData.id;
  const params = new URLSearchParams({
    select: 'tier,valid_until',
    user_id: `eq.${userId}`,
    limit: '1',
  });
  let tierRecords;
  try {
    tierRecords = await supabaseRest(`/rest/v1/user_tiers?${params.toString()}`);
  } catch {
    return { userId, tier: 'free' };
  }
  const tierRecord = Array.isArray(tierRecords) ? tierRecords[0] : null;
  if (!tierRecord) return { userId, tier: 'free' };

  const validUntil = tierRecord.valid_until ? Date.parse(tierRecord.valid_until) : null;
  const isActive = validUntil === null || (Number.isFinite(validUntil) && validUntil > Date.now());
  const tier = isActive && ['premium', 'education'].includes(tierRecord.tier)
    ? tierRecord.tier
    : 'free';

  return { userId, tier };
}

export async function reserveAiBudget({ reservationId, userId, reservedCostUsd }) {
  if (!getSupabaseConfig()) {
    throw createGuardError(
      'AI budget guard is unavailable. Configure Supabase service credentials before enabling provider calls.',
      'BUDGET_GUARD_UNAVAILABLE',
    );
  }

  let data;
  try {
    data = await supabaseRest('/rest/v1/rpc/reserve_ai_budget', {
      method: 'POST',
      body: {
        p_reservation_id: reservationId,
        p_user_id: userId || null,
        p_reserved_cost_usd: reservedCostUsd,
        p_monthly_budget_usd: configuredBudget(),
      },
    });
  } catch (error) {
    console.error('AI budget reservation failed:', error.message);
    throw createGuardError(
      'AI budget guard is unavailable. Apply the Supabase AI budget migration and try again.',
      'BUDGET_GUARD_UNAVAILABLE',
    );
  }

  return data === true;
}

export async function settleAiBudget({
  reservationId,
  mode,
  topicId,
  provider,
  model,
  inputTokens,
  outputTokens,
  costUsd,
}) {
  if (!getSupabaseConfig()) {
    throw createGuardError('AI budget guard is unavailable.', 'BUDGET_GUARD_UNAVAILABLE');
  }

  try {
    const data = await supabaseRest('/rest/v1/rpc/settle_ai_budget', {
      method: 'POST',
      body: {
        p_reservation_id: reservationId,
        p_mode: mode,
        p_topic_id: topicId || null,
        p_provider: provider,
        p_model: model,
        p_input_tokens: inputTokens,
        p_output_tokens: outputTokens,
        p_cost_usd: costUsd,
      },
    });
    if (data !== true) throw new Error('AI budget reservation was not settled.');
  } catch (error) {
    console.error('AI budget settlement failed:', error.message);
    throw createGuardError(
      'AI usage could not be recorded. The reserved budget remains held for safety.',
      'BUDGET_SETTLEMENT_FAILED',
    );
  }
}

const PERSISTED_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Read a persisted AI response cache entry (survives serverless cold starts
 * and is shared across instances/users). Returns the parsed JSON payload or null.
 */
export async function getPersistedCacheEntry(cacheKey) {
  if (!getSupabaseConfig() || !cacheKey) return null;

  const params = new URLSearchParams({
    select: 'response,expires_at',
    cache_key: `eq.${cacheKey}`,
    limit: '1',
  });
  let rows;
  try {
    rows = await supabaseRest(`/rest/v1/ai_response_cache?${params.toString()}`);
  } catch {
    return null;
  }
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row?.response) return null;
  if (row.expires_at && Date.parse(row.expires_at) <= Date.now()) return null;

  try {
    return JSON.parse(row.response);
  } catch {
    return null;
  }
}

/**
 * Write a response cache entry to Supabase. Fire-and-forget safe: failures are
 * swallowed so caching never breaks a request. Duplicate keys are ignored
 * (cache_key is UNIQUE; first writer wins).
 */
export async function setPersistedCacheEntry(cacheKey, payload, mode, topicId) {
  if (!getSupabaseConfig() || !cacheKey) return;

  try {
    await supabaseRest('/rest/v1/ai_response_cache', {
      method: 'POST',
      body: {
        cache_key: cacheKey,
        response: JSON.stringify(payload),
        mode: mode || 'debrief',
        topic_id: topicId || null,
        expires_at: new Date(Date.now() + PERSISTED_CACHE_TTL_MS).toISOString(),
        hit_count: 1,
        last_hit_at: new Date().toISOString(),
      },
    });
  } catch {
    // Cache write failures must never affect the request path.
  }
}

export async function releaseAiBudget(reservationId) {
  if (!getSupabaseConfig()) {
    throw createGuardError('AI budget guard is unavailable.', 'BUDGET_GUARD_UNAVAILABLE');
  }

  try {
    const data = await supabaseRest('/rest/v1/rpc/release_ai_budget', {
      method: 'POST',
      body: { p_reservation_id: reservationId },
    });
    if (data !== true) throw new Error('AI budget reservation was not released.');
  } catch (error) {
    console.error('AI budget reservation release failed:', error.message);
    throw createGuardError(
      'AI usage could not be recorded. The reserved budget remains held for safety.',
      'BUDGET_SETTLEMENT_FAILED',
    );
  }
}

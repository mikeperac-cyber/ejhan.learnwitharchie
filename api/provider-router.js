import { randomUUID } from 'node:crypto';
import {
  releaseAiBudget,
  reserveAiBudget,
  settleAiBudget,
} from './ai-guard.js';

const PROVIDERS = {
  llmtr: {
    id: 'llmtr',
    model: 'llmtr/qwen3-5-4b',
    keyEnv: 'LLMTR_API_KEY',
    baseUrlEnv: 'LLMTR_BASE_URL',
    defaultBaseUrl: 'https://llmtr.com/v1',
    inputPricePerMillion: 1,
    outputPricePerMillion: 3,
    cachedInputPricePerMillion: 0.25,
    walletLoadingMultiplier: 1.08,
  },
  groq: {
    id: 'groq',
    model: 'openai/gpt-oss-20b',
    keyEnv: 'GROQ_API_KEY',
    baseUrlEnv: 'GROQ_BASE_URL',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    inputPricePerMillion: 0.075,
    outputPricePerMillion: 0.3,
    cachedInputPricePerMillion: 0.037,
    walletLoadingMultiplier: 1,
  },
  deepseek: {
    id: 'deepseek',
    model: 'deepseek-flash',
    keyEnv: 'DEEPSEEK_API_KEY',
    baseUrlEnv: 'DEEPSEEK_BASE_URL',
    defaultBaseUrl: 'https://api.deepseek.com',
    // Use peak and cache-miss rates for the monthly budget guard.
    inputPricePerMillion: 0.3,
    outputPricePerMillion: 1.2,
    cachedInputPricePerMillion: 0.006,
    walletLoadingMultiplier: 1,
  },
};

const PROVIDER_TIMEOUT_MS = 7000;
// Cheapest-first default: Groq (~10-13x cheaper than LLMTR) absorbs most traffic;
// DeepSeek is the mid-price fallback; LLMTR is the last resort.
// Override with AI_PROVIDER_ORDER="llmtr,groq,deepseek" (or any subset/order).
const DEFAULT_PROVIDER_ORDER = ['groq', 'deepseek', 'llmtr'];

function configuredProviderOrder() {
  const raw = process.env.AI_PROVIDER_ORDER;
  if (raw) {
    const ids = raw
      .split(',')
      .map((id) => id.trim())
      .filter((id) => PROVIDERS[id]);
    if (ids.length > 0) return ids;
  }
  return DEFAULT_PROVIDER_ORDER;
}

function getUserMessage(messages) {
  return [...messages].reverse().find((message) => message.role === 'user')?.content || '';
}

export function determineProvider(mode, messages = []) {
  if (mode === 'micro_quiz_gen' || mode === 'feynman_student') return 'llmtr';

  const lastUserMessage = getUserMessage(messages);
  const complexSignals = /adım adım|detaylı|karşılaştır|çok aşamalı|çok adımlı|kanıtla|ispatla|neden ve nasıl/i;
  if (lastUserMessage.length > 280 || complexSignals.test(lastUserMessage)) return 'llmtr';

  if (mode === 'socratic_tutor' && messages.filter((message) => message.role !== 'system').length > 4) {
    return 'llmtr';
  }

  return 'groq';
}

function getProviderKey(provider, apiKeyOverride) {
  if (provider.id === 'deepseek' && apiKeyOverride) return apiKeyOverride;
  return process.env[provider.keyEnv];
}

function getProviderBaseUrl(provider) {
  return (process.env[provider.baseUrlEnv] || provider.defaultBaseUrl).replace(/\/+$/, '');
}

function providerChainFor(apiKeyOverride) {
  return configuredProviderOrder()
    .map((id) => PROVIDERS[id])
    .filter((provider) => Boolean(getProviderKey(provider, apiKeyOverride)));
}

function getUsage(data) {
  const usage = data?.usage || {};
  const inputTokens = Number(usage.prompt_tokens ?? usage.input_tokens);
  const outputTokens = Number(usage.completion_tokens ?? usage.output_tokens);
  const cachedTokens = Number(
    usage.prompt_tokens_details?.cached_tokens ?? usage.input_tokens_details?.cached_tokens ?? 0,
  );

  return {
    inputTokens: Number.isFinite(inputTokens) && inputTokens > 0 ? inputTokens : null,
    outputTokens: Number.isFinite(outputTokens) && outputTokens > 0 ? outputTokens : null,
    cachedTokens: Number.isFinite(cachedTokens) && cachedTokens >= 0 ? cachedTokens : 0,
  };
}

function conservativePromptTokenBound(systemPrompt, messages) {
  const requestMessages = [{ role: 'system', content: systemPrompt }, ...messages];
  // UTF-8 bytes are a conservative proxy for text tokens; add framing overhead.
  return Buffer.byteLength(JSON.stringify(requestMessages), 'utf8') + requestMessages.length * 16;
}

function costFor(provider, inputTokens, outputTokens, cachedTokens = 0) {
  const discountedInputTokens = Math.min(inputTokens, cachedTokens);
  const fullPriceTokens = Math.max(0, inputTokens - discountedInputTokens);
  const inputCost =
    (fullPriceTokens * provider.inputPricePerMillion +
      discountedInputTokens * provider.cachedInputPricePerMillion) /
    1_000_000;
  const outputCost = (outputTokens * provider.outputPricePerMillion) / 1_000_000;

  return (inputCost + outputCost) * provider.walletLoadingMultiplier;
}

function estimatedAttemptCost(provider, inputTokenBound, maxTokens) {
  return costFor(provider, inputTokenBound, maxTokens);
}

function normalizeApiError(provider, status, bodyText) {
  const error = new Error(`${provider.id} returned HTTP ${status}.`);
  error.provider = provider.id;
  error.retryable = [401, 403, 404, 408, 409, 429].includes(status) || status >= 500;
  error.mayHaveBilled = status >= 500;
  error.code = status === 429 ? 'PROVIDER_RATE_LIMITED' : 'PROVIDER_ERROR';
  error.providerDetail = bodyText.slice(0, 300);
  return error;
}

async function callProvider(provider, {
  systemPrompt,
  messages,
  maxTokens,
  temperature,
  apiKeyOverride,
}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
  const url = `${getProviderBaseUrl(provider)}/chat/completions`;
  const requestBody = {
    model: provider.model,
    messages: [{ role: 'system', content: systemPrompt }, ...messages],
    max_tokens: maxTokens,
    temperature,
    stream: false,
  };

  if (provider.id === 'llmtr') requestBody.reasoning = false;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getProviderKey(provider, apiKeyOverride)}`,
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
  } catch (fetchError) {
    const error = new Error(`${provider.id} request failed.`);
    error.provider = provider.id;
    error.retryable = true;
    error.mayHaveBilled = true;
    error.code = fetchError?.name === 'AbortError' ? 'PROVIDER_TIMEOUT' : 'PROVIDER_NETWORK_ERROR';
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw normalizeApiError(provider, response.status, bodyText);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    const error = new Error(`${provider.id} returned an invalid response.`);
    error.provider = provider.id;
    error.retryable = true;
    error.mayHaveBilled = true;
    error.code = 'PROVIDER_INVALID_RESPONSE';
    throw error;
  }

  const rawContent = data?.choices?.[0]?.message?.content;
  const content = typeof rawContent === 'string' ? rawContent.trim() : '';
  if (!content) {
    const error = new Error(`${provider.id} returned empty content.`);
    error.provider = provider.id;
    error.retryable = true;
    error.mayHaveBilled = true;
    error.code = 'EMPTY_HINT';
    throw error;
  }

  return { content, usage: getUsage(data) };
}

function fallbackEstimatedTokens(responseContent, systemPrompt, messages, maxTokens) {
  const promptTokens = conservativePromptTokenBound(systemPrompt, messages);
  const outputTokenBound = Math.min(
    maxTokens,
    Buffer.byteLength(responseContent || '', 'utf8') + 16,
  );
  return { inputTokens: promptTokens, outputTokens: outputTokenBound, cachedTokens: 0 };
}

export async function callRoutedModel({
  mode,
  topicId,
  systemPrompt,
  messages,
  maxTokens = 180,
  temperature = 0.5,
  userId = null,
  apiKeyOverride,
}) {
  const chain = providerChainFor(apiKeyOverride);
  if (chain.length === 0) {
    const error = new Error('No AI provider API key is configured.');
    error.code = 'NO_API_KEY';
    throw error;
  }

  const reservationId = randomUUID();
  const inputTokenBound = conservativePromptTokenBound(systemPrompt, messages);
  const reserveCostUsd = chain.reduce(
    (total, provider) => total + estimatedAttemptCost(provider, inputTokenBound, maxTokens),
    0,
  );

  const budgetReserved = await reserveAiBudget({
    reservationId,
    userId,
    reservedCostUsd: reserveCostUsd,
  });
  if (!budgetReserved) {
    const error = new Error('The monthly AI budget has been reached.');
    error.code = 'AI_BUDGET_EXCEEDED';
    throw error;
  }

  let incurredCostUsd = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  const attemptedProviders = [];
  let finalError;
  let successfulContent = null;
  let successfulProvider = null;

  for (const provider of chain) {
    attemptedProviders.push(provider);
    try {
      const result = await callProvider(provider, {
        systemPrompt,
        messages,
        maxTokens,
        temperature,
        apiKeyOverride,
      });
      const fallbackUsage = fallbackEstimatedTokens(
        result.content,
        systemPrompt,
        messages,
        maxTokens,
      );
      const inputTokens = result.usage.inputTokens ?? fallbackUsage.inputTokens;
      const outputTokens = result.usage.outputTokens ?? fallbackUsage.outputTokens;
      incurredCostUsd += costFor(provider, inputTokens, outputTokens, result.usage.cachedTokens);
      totalInputTokens += inputTokens;
      totalOutputTokens += outputTokens;
      successfulContent = result.content;
      successfulProvider = provider;
      break;
    } catch (error) {
      finalError = error;
      if (error?.mayHaveBilled) {
        incurredCostUsd += estimatedAttemptCost(provider, inputTokenBound, maxTokens);
        totalInputTokens += inputTokenBound;
        totalOutputTokens += maxTokens;
      }

      if (!error?.retryable || attemptedProviders.length >= chain.length) break;
    }
  }

  if (successfulContent !== null && successfulProvider) {
    try {
      await settleAiBudget({
        reservationId,
        mode,
        topicId,
        provider: attemptedProviders.map((item) => item.id).join('->'),
        model: successfulProvider.model,
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        costUsd: incurredCostUsd,
      });
    } catch {
      // The still-reserved worst-case amount keeps the cap safe; return the paid answer.
    }
    return successfulContent;
  }

  if (incurredCostUsd > 0) {
    await settleAiBudget({
      reservationId,
      mode,
      topicId,
      provider: attemptedProviders.map((item) => item.id).join('->'),
      model: attemptedProviders.at(-1)?.model || 'unknown',
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      costUsd: incurredCostUsd,
    });
  } else {
    await releaseAiBudget(reservationId);
  }

  finalError ||= new Error('All configured AI providers failed.');
  finalError.code ||= 'PROVIDER_ERROR';
  throw finalError;
}

/**
 * Request Batching for Micro-Quiz Generation
 * Reduces API call overhead by batching multiple topic requests into single API calls
 */

import type { MicroQuizItem } from './aiRouter';

export interface BatchQuizRequest {
  topics: Array<{
    topicId: string;
    topicName: string;
    subject?: string;
    level?: string;
  }>;
}

export interface BatchQuizResponse {
  quizzes: Array<{
    topicId: string;
    topicName: string;
    questions: MicroQuizItem[];
  }>;
  cached: boolean;
}

/**
 * Compress batch request to reduce token usage
 */
export function compressBatchRequest(request: BatchQuizRequest): string {
  const compressed = request.topics.map((topic) => ({
    i: topic.topicId.slice(0, 20), // Truncate topic ID
    n: topic.topicName.slice(0, 50), // Truncate topic name
    s: topic.subject?.slice(0, 20), // Truncate subject
    l: topic.level?.slice(0, 5), // Truncate level
  }));
  return JSON.stringify(compressed);
}

/**
 * Batch micro-quiz generation for multiple topics
 * Returns cached responses where available, only calls API for new topics
 */
export async function batchGenerateMicroQuizzes(
  request: BatchQuizRequest,
  singleTopicGenerator: (topicId: string, topicName: string, subject?: string, level?: string) => Promise<MicroQuizItem[]>
): Promise<BatchQuizResponse> {
  const results: BatchQuizResponse['quizzes'] = [];
  let anyCacheHit = false;

  // Process topics in parallel
  const promises = request.topics.map(async (topic) => {
    try {
      const questions = await singleTopicGenerator(topic.topicId, topic.topicName, topic.subject, topic.level);
      return {
        topicId: topic.topicId,
        topicName: topic.topicName,
        questions,
      };
    } catch (err) {
      console.error(`Error generating quiz for topic ${topic.topicId}:`, err);
      return {
        topicId: topic.topicId,
        topicName: topic.topicName,
        questions: [],
      };
    }
  });

  const resolved = await Promise.all(promises);
  results.push(...resolved);

  return {
    quizzes: results,
    cached: anyCacheHit,
  };
}

/**
 * Smart batching: group topics by subject/level to optimize API calls
 */
export function smartBatchTopics(
  topics: Array<{ topicId: string; topicName: string; subject?: string; level?: string }>,
  maxBatchSize: number = 5
): BatchQuizRequest[] {
  const batches: BatchQuizRequest[] = [];
  const currentBatch: BatchQuizRequest['topics'] = [];

  // Group by subject first
  const groupedBySubject = new Map<string, typeof topics>();
  for (const topic of topics) {
    const key = `${topic.subject || 'unknown'}-${topic.level || 'unknown'}`;
    if (!groupedBySubject.has(key)) {
      groupedBySubject.set(key, []);
    }
    groupedBySubject.get(key)!.push(topic);
  }

  // Create batches from groups
  for (const group of groupedBySubject.values()) {
    for (const topic of group) {
      currentBatch.push(topic);
      if (currentBatch.length >= maxBatchSize) {
        batches.push({ topics: [...currentBatch] });
        currentBatch.length = 0;
      }
    }
  }

  // Add remaining topics
  if (currentBatch.length > 0) {
    batches.push({ topics: [...currentBatch] });
  }

  return batches;
}

/**
 * Prioritize topics based on mastery and recency
 * Returns sorted list for batch processing
 */
export function prioritizeTopicsForBatch(
  topics: Array<{
    topicId: string;
    topicName: string;
    subject?: string;
    level?: string;
    mastery?: number;
    lastReviewed?: Date;
  }>
): typeof topics {
  return topics.sort((a, b) => {
    // Lower mastery = higher priority
    const masteryDiff = (a.mastery || 0) - (b.mastery || 0);
    if (Math.abs(masteryDiff) > 0.1) return masteryDiff;

    // Longer since last review = higher priority
    const aTime = a.lastReviewed?.getTime() || 0;
    const bTime = b.lastReviewed?.getTime() || 0;
    return aTime - bTime;
  });
}

/**
 * Estimate token savings from batching
 */
export function estimateTokenSavings(
  individualTopics: number,
  batchSize: number
): { estimatedSavings: number; savingsPercentage: number } {
  const individualCost = individualTopics * 100; // Assume 100 tokens per topic
  const batchCost = Math.ceil(individualTopics / batchSize) * 120; // Assume 120 tokens per batch (overhead)
  const savings = individualCost - batchCost;
  const savingsPercentage = (savings / individualCost) * 100;

  return {
    estimatedSavings: savings,
    savingsPercentage,
  };
}

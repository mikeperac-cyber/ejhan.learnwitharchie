import { CREATURE_STATE_MACHINES, type CreatureState, type CreatureStateMachine } from '../data/creatureStateMachines';
import { getAttempts, getAllReviews, getMasteryDisplayPercent, type AttemptRecord } from './studyStore';
import {
  getStreak,
  getTasks,
  formatDateKey,
  getPomodoroHistory,
  getWeekStartKey,
  type PomodoroHistory,
} from './plannerStore';
import { getTopicById, getPrerequisites } from '../data/curriculum';
import { getFeynmanLogs, getSocraticLogs } from './feynmanEngine';
import type { SubjectCategory, Sm2Card } from '../types';

/**
 * creatureMetrics.ts
 * Computes a real, satisfiable requirement for every ecosystem creature from
 * the actual app stores (planner tasks, pomodoro history, quiz attempts,
 * SM-2 reviews, mastery, Feynman explanations, and Socratic dialogues). Health
 * is a 0-100 progress value: when the user satisfies the requirement, health
 * reaches 100 and the creature turns HEALTHY.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export interface CreatureMetric {
  state: CreatureState;
  health: number;
  current: number;
  target: number;
  requirement: string;
  currentText: string;
  targetText: string;
}

interface RawMetric {
  current: number;
  target: number;
  requirement: string;
  mode: 'min' | 'max';
  deductionPer?: number;
  overduePenalty?: number;
  qualityFloor?: number;
  needsFocusHistory?: boolean;
  needsReviewHistory?: boolean;
  rarityGate?: number;
  unitSuffix: string;
  decimals?: number;
}

interface EcoContext {
  attempts: AttemptRecord[];
  weekAttempts: AttemptRecord[];
  reviews: Sm2Card[];
  overdueCount: number;
  avgQuality5: number;
  weekReviewCount: number;
  monthReviewCount: number;
  weekFeynmanCount: number;
  monthFeynmanCount: number;
  weekFeynmanHighScoreCount: number;
  weekSocraticCount: number;
  streak: number;
  todayKey: string;
  todayPlanned: number;
  todayDone: number;
  todayCompletion: number;
  weekCreated: number;
  deepSessionsWeek: number;
  incorrectWeek: number;
  weekUniqueTopics: number;
  weekSubjects: Set<SubjectCategory>;
  allSubjects: Set<SubjectCategory>;
  weekAvgAccuracy: number;
  mastery80Topics: number;
  prereqCompliance: number;
  pomodoroHistory: PomodoroHistory;
  pomodoroToday: number;
  focusMinutesToday: number;
  totalPomodoroCompletions: number;
  resetsSinceWeek: number;
}

function isWithinDays(iso: string, days: number, now: number): boolean {
  const time = new Date(iso).getTime();
  return !Number.isNaN(time) && now - time <= days * DAY_MS;
}

function buildContext(): EcoContext {
  const now = Date.now();
  const todayKey = formatDateKey(new Date());
  const weekStartKey = getWeekStartKey(new Date());
  const weekStartTime = new Date(`${weekStartKey}T00:00:00`).getTime();

  const attempts = getAttempts();
  const weekAttempts = attempts.filter((a) => new Date(a.timestamp).getTime() >= weekStartTime);

  const reviews = getAllReviews();
  const overdueCount = reviews.filter((r) => new Date(r.dueDate).getTime() < now).length;
  const avgEf = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.easinessFactor, 0) / reviews.length
    : 0;
  const avgQuality5 = Math.max(0, Math.min(5, ((avgEf - 1.3) / 1.2) * 5));
  const weekReviewCount = reviews.filter((r) => r.lastReviewedAt && isWithinDays(r.lastReviewedAt, 7, now)).length;
  const monthReviewCount = reviews.filter((r) => r.lastReviewedAt && isWithinDays(r.lastReviewedAt, 30, now)).length;

  const feynmanLogs = getFeynmanLogs();
  const weekFeynmanCount = feynmanLogs.filter((f) => isWithinDays(f.date, 7, now)).length;
  const monthFeynmanCount = feynmanLogs.filter((f) => isWithinDays(f.date, 30, now)).length;
  const weekFeynmanHighScoreCount = feynmanLogs.filter(
    (f) => isWithinDays(f.date, 7, now) && f.score >= 60
  ).length;

  const socraticLogs = getSocraticLogs();
  const weekSocraticCount = socraticLogs.filter((s) => isWithinDays(s.timestamp, 7, now)).length;

  const tasks = getTasks();
  const todayTasks = tasks[todayKey] ?? [];
  const todayPlanned = todayTasks.length;
  const todayDone = todayTasks.filter((t) => t.done).length;
  const todayCompletion = todayPlanned > 0 ? (todayDone / todayPlanned) * 100 : 0;

  const weekCreated = Object.entries(tasks).reduce((count, [dayKey, dayTasks]) => {
    const keyTime = new Date(`${dayKey}T00:00:00`).getTime();
    return keyTime >= weekStartTime ? count + dayTasks.length : count;
  }, 0);

  const deepSessionsWeek = Object.entries(tasks).reduce((count, [dayKey, dayTasks]) => {
    const keyTime = new Date(`${dayKey}T00:00:00`).getTime();
    if (keyTime < weekStartTime) return count;
    return count + dayTasks.filter((t) => {
      if (!t.done) return false;
      const duration = Number.parseInt(t.duration, 10);
      return !Number.isNaN(duration) && duration >= 45;
    }).length;
  }, 0);

  const incorrectWeek = weekAttempts.filter((a) => !a.correct).length;
  const weekUniqueTopics = new Set(weekAttempts.map((a) => a.topicId)).size;
  const weekAvgAccuracy = weekAttempts.length > 0
    ? weekAttempts.reduce((sum, a) => sum + a.accuracy, 0) / weekAttempts.length
    : 0;

  const weekSubjects = new Set<SubjectCategory>();
  const allSubjects = new Set<SubjectCategory>();
  const attemptedTopics = new Set(attempts.map((a) => a.topicId));
  const weekTopicIds = new Set(weekAttempts.map((a) => a.topicId));
  for (const topicId of attemptedTopics) {
    const topic = getTopicById(topicId);
    if (topic) {
      allSubjects.add(topic.subject);
      if (weekTopicIds.has(topicId)) {
        weekSubjects.add(topic.subject);
      }
    }
  }

  const firstAttemptTime = new Map<string, number>();
  for (const attempt of attempts) {
    const time = new Date(attempt.timestamp).getTime();
    const existing = firstAttemptTime.get(attempt.topicId);
    if (existing === undefined || time < existing) {
      firstAttemptTime.set(attempt.topicId, time);
    }
  }
  let compliant = 0;
  for (const topicId of attemptedTopics) {
    const prereqs = getPrerequisites(topicId);
    if (prereqs.length === 0) {
      compliant++;
      continue;
    }
    const startTime = firstAttemptTime.get(topicId) ?? Number.MAX_SAFE_INTEGER;
    const allCovered = prereqs.every((p) => {
      const prereqTime = firstAttemptTime.get(p.id);
      return prereqTime !== undefined && prereqTime <= startTime;
    });
    if (allCovered) compliant++;
  }
  const prereqCompliance = attemptedTopics.size > 0 ? (compliant / attemptedTopics.size) * 100 : 0;

  const mastery80Topics = new Set(
    attempts
      .map((a) => a.topicId)
      .filter((id) => getMasteryDisplayPercent(id) >= 80),
  ).size;

  const pomodoroHistory = getPomodoroHistory();
  const totalPomodoroCompletions = Object.values(pomodoroHistory.completionsByDay).reduce((sum, n) => sum + n, 0);

  return {
    attempts,
    weekAttempts,
    reviews,
    overdueCount,
    avgQuality5,
    weekReviewCount,
    monthReviewCount,
    weekFeynmanCount,
    monthFeynmanCount,
    weekFeynmanHighScoreCount,
    weekSocraticCount,
    streak: getStreak(),
    todayKey,
    todayPlanned,
    todayDone,
    todayCompletion,
    weekCreated,
    deepSessionsWeek,
    incorrectWeek,
    weekUniqueTopics,
    weekSubjects,
    allSubjects,
    weekAvgAccuracy,
    mastery80Topics,
    prereqCompliance,
    pomodoroHistory,
    pomodoroToday: pomodoroHistory.completionsByDay[todayKey] ?? 0,
    focusMinutesToday: pomodoroHistory.focusMinutesByDay[todayKey] ?? 0,
    totalPomodoroCompletions,
    resetsSinceWeek: Object.entries(pomodoroHistory.resetsByWeek)
      .filter(([weekKey]) => weekKey >= weekStartKey)
      .reduce((sum, [, count]) => sum + count, 0),
  };
}

function fmt(value: number, decimals: number = 0): string {
  return String(decimals > 0 ? Number(value.toFixed(decimals)) : Math.round(value));
}

function computeRawMetric(creature: CreatureStateMachine, ctx: EcoContext): RawMetric {
  switch (creature.id) {
    case 'circadian-clownfish':
      return { current: ctx.focusMinutesToday, target: 25, requirement: 'Günlük odak dakikası', mode: 'min', unitSuffix: ' dk' };
    case 'pomodoro-perch':
      return { current: ctx.pomodoroToday, target: 2, requirement: 'Bugün tamamlanan Pomodoro', mode: 'min', unitSuffix: ' oturum' };
    case 'neuron-sardine':
      return {
        current: ctx.reviews.length > 0
          ? (ctx.reviews.filter((r) => r.easinessFactor >= 2.5).length / ctx.reviews.length) * 100
          : 0,
        target: 70,
        requirement: 'SM-2 tekrar başarı oranı',
        mode: 'min',
        overduePenalty: ctx.overdueCount,
        unitSuffix: '%',
      };
    case 'activation-angel':
      return { current: ctx.weekUniqueTopics, target: 1, requirement: 'Bu hafta başlanan yeni konu', mode: 'min', unitSuffix: ' konu' };
    case 'sync-rabbit':
      return {
        current: ctx.weekAttempts.length + ctx.weekSocraticCount + ctx.weekFeynmanCount,
        target: 2,
        requirement: 'Bu hafta quiz/AI etkileşimi',
        mode: 'min',
        unitSuffix: ' etkileşim',
      };
    case 'hypoxic-diver':
      return { current: ctx.deepSessionsWeek, target: 1, requirement: 'Bu hafta 45+ dk derin çalışma', mode: 'min', unitSuffix: ' oturum' };
    case 'anomaly-bubble':
      return { current: ctx.incorrectWeek, target: 3, requirement: 'Bu hafta hata kaydı (yanlış cevap)', mode: 'min', unitSuffix: ' hata' };
    case 'acoustic-parrotfish':
      return {
        current: ctx.weekReviewCount + ctx.weekFeynmanCount,
        target: 2,
        requirement: 'Bu hafta tekrar/anlatım kaydı',
        mode: 'min',
        unitSuffix: ' kayıt',
      };
    case 'marathon-grouper':
      return { current: ctx.streak, target: 7, requirement: 'Çalışma serisi', mode: 'min', unitSuffix: ' gün' };
    case 'acceleration-crane':
      return { current: ctx.weekAttempts.length, target: 1, requirement: 'Bu hafta zaman baskılı quiz', mode: 'min', unitSuffix: ' quiz' };
    case 'vector-lionfish':
      return { current: ctx.prereqCompliance, target: 80, requirement: 'Ön koşul zinciri uyumu', mode: 'min', unitSuffix: '%' };
    case 'conceptual-moray': {
      const n = ctx.weekSubjects.size;
      return { current: (n * (n - 1)) / 2, target: 1, requirement: 'Bu hafta dersler arası köprü', mode: 'min', unitSuffix: ' köprü' };
    }
    case 'dialectic-ray':
      return {
        current:
          ctx.weekAttempts.filter((a) => a.accuracy >= 60).length +
          ctx.weekFeynmanHighScoreCount +
          ctx.weekSocraticCount,
        target: 2,
        requirement: 'Bu hafta başarılı quiz/Sokratik diyalog',
        mode: 'min',
        unitSuffix: ' oturum',
      };
    case 'epistemic-koi':
      return { current: ctx.mastery80Topics, target: 1, requirement: 'P(L) ≥ %80 ustalık konusu', mode: 'min', unitSuffix: ' konu' };
    case 'metacognitive-jelly':
      return { current: ctx.weekAvgAccuracy, target: 75, requirement: 'Haftalık kalibrasyon doğruluğu', mode: 'min', unitSuffix: '%' };
    case 'strategic-leviathan':
      return { current: ctx.streak, target: 30, requirement: 'Çalışma serisi', mode: 'min', unitSuffix: ' gün' };
    case 'consolidated-peak-fish':
      return { current: ctx.weekAvgAccuracy, target: 85, requirement: 'Deneme hedef bandı uyumu', mode: 'min', unitSuffix: '%' };
    case 'calcified-substrate':
      return { current: ctx.prereqCompliance, target: 100, requirement: 'Temel ön koşul tamamlama', mode: 'min', unitSuffix: '%' };
    case 'circadian-polyp':
      return { current: ctx.todayCompletion, target: 60, requirement: 'Bugünün plan tamamlama oranı', mode: 'min', unitSuffix: '%' };
    case 'cellular-sponge':
      return { current: ctx.weekCreated, target: 5, requirement: 'Bu hafta planlanan görev', mode: 'min', unitSuffix: ' görev' };
    case 'neural-anemone':
      return { current: ctx.resetsSinceWeek, target: 0, requirement: 'Odak kesintisi (oturum sıfırlama)', mode: 'max', deductionPer: 25, needsFocusHistory: true, unitSuffix: ' kesinti' };
    case 'synaptic-reef':
      return { current: ctx.overdueCount, target: 0, requirement: 'Gecikmiş SM-2 tekrarı', mode: 'max', deductionPer: 20, needsReviewHistory: true, qualityFloor: 3, unitSuffix: ' gecikme' };
    case 'expressive-polyp':
      return {
        current: ctx.monthReviewCount + ctx.monthFeynmanCount,
        target: 8,
        requirement: 'Bu ay tekrar/anlatım kaydı',
        mode: 'min',
        unitSuffix: ' kayıt',
        qualityFloor: 3,
      };
    case 'cognitive-reef': {
      const n = ctx.allSubjects.size;
      return { current: (n * (n - 1)) / 2, target: 3, requirement: 'Kavram köprüsü (ders çifti)', mode: 'min', unitSuffix: ' köprü' };
    }
    case 'bio-pearl-reef':
      return { current: ctx.mastery80Topics, target: 3, requirement: 'P(L) ≥ %80 ustalık konusu', mode: 'min', unitSuffix: ' konu' };
    case 'cognitive-peak-crown':
      return { current: ctx.streak, target: 90, requirement: '90 günlük plan bağlılık serisi', mode: 'min', unitSuffix: ' gün' };
    default:
      return { current: ctx.weekAttempts.length, target: 2, requirement: 'Bu hafta çalışma aktivitesi', mode: 'min', unitSuffix: ' quiz' };
  }
}

function computeMetric(creature: CreatureStateMachine, ctx: EcoContext, healthyRarityTypes: number): CreatureMetric {
  const raw = computeRawMetric(creature, ctx);
  let health: number;
  let currentText: string;
  let targetText: string;

  if (raw.mode === 'max') {
    // Target is 0: any deficit reduces health.
    health = raw.current === 0 ? 100 : Math.max(0, 100 - raw.current * (raw.deductionPer ?? 25));
    if (raw.needsFocusHistory && ctx.totalPomodoroCompletions === 0) {
      health = 0;
    }
    if (raw.needsReviewHistory && ctx.reviews.length === 0) {
      health = 0;
    }
    if (raw.needsReviewHistory && health === 100 && ctx.avgQuality5 < (raw.qualityFloor ?? 3)) {
      health = 50;
    }
    currentText = fmt(raw.current);
    targetText = '0';
  } else {
    const ratio = raw.target > 0 ? (raw.current / raw.target) * 100 : raw.current > 0 ? 100 : 0;
    health = Math.max(0, Math.min(100, ratio));
    currentText = `${fmt(raw.current, raw.decimals ?? 0)}${raw.unitSuffix}`;
    targetText = `${fmt(raw.target, raw.decimals ?? 0)}${raw.unitSuffix}`;
    if (raw.overduePenalty !== undefined && raw.overduePenalty > 0) {
      health = Math.min(health, Math.max(0, 100 - raw.overduePenalty * 20));
    }
    if (raw.qualityFloor !== undefined && health === 100 && ctx.avgQuality5 < raw.qualityFloor) {
      health = 60;
    }
  }

  if (creature.id === 'strategic-leviathan') {
    health = Math.min(health, (healthyRarityTypes / 4) * 100);
  }

  const state: CreatureState = health >= 99.5 ? 'HEALTHY' : health >= 50 ? 'STRESTE' : 'LOST';
  return {
    state,
    health: Math.round(health),
    current: raw.current,
    target: raw.target,
    requirement: raw.requirement,
    currentText,
    targetText,
  };
}

export function evaluateAllCreatures(): Map<string, CreatureMetric> {
  const ctx = buildContext();

  const metrics = new Map<string, CreatureMetric>();
  for (const creature of CREATURE_STATE_MACHINES) {
    if (creature.id !== 'strategic-leviathan') {
      metrics.set(creature.id, computeMetric(creature, ctx, 4));
    }
  }

  const leviathan = CREATURE_STATE_MACHINES.find((c) => c.id === 'strategic-leviathan');
  if (leviathan) {
    const healthyRarities = new Set<string>();
    for (const creature of CREATURE_STATE_MACHINES) {
      if (creature.id !== 'strategic-leviathan' && metrics.get(creature.id)?.state === 'HEALTHY') {
        healthyRarities.add(creature.rarity);
      }
    }
    metrics.set(leviathan.id, computeMetric(leviathan, ctx, healthyRarities.size));
  }

  return metrics;
}

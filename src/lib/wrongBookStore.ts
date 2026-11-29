/**
 * Wrong-Answer Notebook ("Yanlış Soru Defteri") & AI Teacher Handoff Store
 * Ported from script.js (getWrongBook, saveWrongBook, recordWrongAnswer, wrongDueLabel, fragileLabel)
 * Storage keys: 'archie.wrongbook', 'archie.wrongbook.solved', 'archie.wrongbook.pendingTeacher'
 */

const WRONGBOOK_KEY = 'archie.wrongbook';
const WRONGBOOK_SOLVED_KEY = 'archie.wrongbook.solved';
const PENDING_TEACHER_QUESTION_KEY = 'archie.wrongbook.pendingTeacher';

export const WRONG_RETRY_DAYS = [3, 7, 15] as const;

export interface WrongBookEntry {
  id: string;
  topicId: string;
  topicTitle: string;
  subject: string;
  level?: 'TYT' | 'AYT';
  subtopic?: string;
  q: string;
  options: string[];
  answer: number;
  chosenIndex?: number;
  chosenText?: string;
  correctText: string;
  explain: string;
  stage: number;
  misses: number;
  createdAt: string;
  lastWrongAt: string;
  nextDue: string;
}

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
    // Ignore quota errors
  }
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function getWrongBook(): WrongBookEntry[] {
  const raw = safeRead(WRONGBOOK_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((entry: Partial<WrongBookEntry>, idx: number) => {
      const options = Array.isArray(entry.options) ? entry.options.map(String) : [];
      const answerIdx = typeof entry.answer === 'number' ? entry.answer : 0;
      return {
        id: entry.id || `${entry.topicId || 'topic'}::${entry.q || idx}`,
        topicId: entry.topicId || 'tyt-mat-temel-kavramlar',
        topicTitle: entry.topicTitle || 'Genel Konu',
        subject: entry.subject || 'Matematik',
        level: entry.level,
        subtopic: entry.subtopic,
        q: entry.q || '',
        options,
        answer: answerIdx,
        chosenIndex: entry.chosenIndex,
        chosenText: entry.chosenText,
        correctText: entry.correctText || options[answerIdx] || '',
        explain: entry.explain || '',
        stage: typeof entry.stage === 'number' ? entry.stage : 0,
        misses: typeof entry.misses === 'number' ? entry.misses : 1,
        createdAt: entry.createdAt || new Date().toISOString(),
        lastWrongAt: entry.lastWrongAt || new Date().toISOString(),
        nextDue: entry.nextDue || new Date().toISOString(),
      };
    });
  } catch {
    return [];
  }
}

export function saveWrongBook(list: WrongBookEntry[]): void {
  safeWrite(WRONGBOOK_KEY, JSON.stringify(list.slice(0, 120)));
}

export function getSolvedWrongCount(): number {
  return Number(safeRead(WRONGBOOK_SOLVED_KEY) || '0') || 0;
}

export function incrementSolvedWrongCount(): number {
  const next = getSolvedWrongCount() + 1;
  safeWrite(WRONGBOOK_SOLVED_KEY, String(next));
  return next;
}

export interface RecordWrongInput {
  topicId: string;
  topicTitle: string;
  subject: string;
  level?: 'TYT' | 'AYT';
  subtopic?: string;
  q: string;
  options: string[];
  answer: number;
  chosenIndex?: number;
  explain?: string;
}

export function recordWrongAnswer(item: RecordWrongInput): WrongBookEntry {
  const list = getWrongBook();
  const key = `${item.topicId}::${item.q}`;
  const existing = list.find((entry) => entry.id === key);
  const now = new Date().toISOString();
  const chosenText =
    typeof item.chosenIndex === 'number' ? item.options[item.chosenIndex] : undefined;
  const correctText = item.options[item.answer] || '';

  if (existing) {
    existing.stage = 0;
    existing.misses = (existing.misses || 1) + 1;
    existing.lastWrongAt = now;
    existing.nextDue = addDaysIso(WRONG_RETRY_DAYS[0]);
    existing.explain = item.explain || existing.explain;
    existing.chosenIndex = item.chosenIndex;
    existing.chosenText = chosenText;
    existing.correctText = correctText;
    saveWrongBook(list);
    return existing;
  }

  const created: WrongBookEntry = {
    id: key,
    topicId: item.topicId,
    topicTitle: item.topicTitle,
    subject: item.subject,
    level: item.level,
    subtopic: item.subtopic,
    q: item.q,
    options: item.options.slice(),
    answer: item.answer,
    chosenIndex: item.chosenIndex,
    chosenText,
    correctText,
    explain: item.explain || '',
    stage: 0,
    misses: 1,
    createdAt: now,
    lastWrongAt: now,
    nextDue: addDaysIso(WRONG_RETRY_DAYS[0]),
  };

  list.unshift(created);
  saveWrongBook(list);
  return created;
}

export function markWrongEntryResolved(
  entryId: string,
  wasCorrect: boolean
): { graduated: boolean; nextStage: number } {
  const list = getWrongBook();
  const idx = list.findIndex((e) => e.id === entryId);
  if (idx === -1) return { graduated: false, nextStage: 0 };

  const entry = list[idx];
  if (wasCorrect) {
    const nextStage = (entry.stage || 0) + 1;
    if (nextStage >= WRONG_RETRY_DAYS.length) {
      list.splice(idx, 1);
      saveWrongBook(list);
      incrementSolvedWrongCount();
      return { graduated: true, nextStage };
    }
    entry.stage = nextStage;
    entry.nextDue = addDaysIso(WRONG_RETRY_DAYS[nextStage]);
    saveWrongBook(list);
    return { graduated: false, nextStage };
  } else {
    entry.stage = 0;
    entry.misses = (entry.misses || 1) + 1;
    entry.lastWrongAt = new Date().toISOString();
    entry.nextDue = addDaysIso(WRONG_RETRY_DAYS[0]);
    saveWrongBook(list);
    return { graduated: false, nextStage: 0 };
  }
}

export function wrongDueLabel(entry: WrongBookEntry, nowMs = Date.now()): string {
  const diffDays = Math.ceil((new Date(entry.nextDue).getTime() - nowMs) / 86400000);
  if (diffDays <= 0) return '🔥 Bugün tekrar zamanı';
  if (diffDays === 1) return '⏳ Yarın tekrar';
  return `🗓️ ${diffDays} gün sonra`;
}

export function fragileLabel(entry: WrongBookEntry): string {
  const m = entry.misses || 1;
  if (m >= 3) return '🔴 İnatçı soru';
  if (m === 2) return '🟠 Israrcı';
  return '🟡 Taze';
}

export function setPendingTeacherQuestion(entry: WrongBookEntry): void {
  safeWrite(PENDING_TEACHER_QUESTION_KEY, JSON.stringify(entry));
}

export function peekPendingTeacherQuestion(): WrongBookEntry | null {
  const raw = safeRead(PENDING_TEACHER_QUESTION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as WrongBookEntry;
  } catch {
    return null;
  }
}

export function consumePendingTeacherQuestion(): WrongBookEntry | null {
  const entry = peekPendingTeacherQuestion();
  if (!entry) return null;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(PENDING_TEACHER_QUESTION_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
  return entry;
}


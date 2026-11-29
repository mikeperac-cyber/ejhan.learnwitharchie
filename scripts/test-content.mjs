/**
 * Content bank validation suite:
 * 1. src/data/questionBank.ts — every question must have exactly 5 non-empty
 *    options, a valid correctIndex, and non-empty question/explanation/hint.
 *    getBankQuestions() must return well-formed items for every subject.
 * 2. src/data/topicContent.ts + curriculum.ts — every curriculum node must
 *    resolve to content with sections, keyPoints and commonMistakes; curated
 *    coverage count is reported (scaffold fallback has empty keywords).
 */

import assert from 'node:assert/strict';
import { createServer } from 'vite';

let viteServer;
let failures = 0;
const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push(`PASS ${name}`);
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failures++;
    results.push(`FAIL ${name}: ${err.message}`);
    console.error(`  ✗ ${name}\n    ${err.message}`);
  }
}

const SUBJECTS = [
  'Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji',
  'Edebiyat', 'Tarih', 'Coğrafya', 'Felsefe', 'Din',
];

try {
  viteServer = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  const qbMod = await viteServer.ssrLoadModule('/src/data/questionBank.ts');
  const tcMod = await viteServer.ssrLoadModule('/src/data/topicContent.ts');
  const curMod = await viteServer.ssrLoadModule('/src/data/curriculum.ts');

  const { questionBank, getBankQuestions } = qbMod;
  const { getTopicContent } = tcMod;
  const { curriculumNodes } = curMod;

  await test('questionBank is a non-empty array', async () => {
    assert.ok(Array.isArray(questionBank), 'questionBank must be an array');
    assert.ok(questionBank.length >= 400, `expected >=400 questions, got ${questionBank.length}`);
  });

  await test('every question has 5 non-empty options and valid correctIndex', async () => {
    const bad = [];
    questionBank.forEach((q, i) => {
      if (!Array.isArray(q.options) || q.options.length !== 5) bad.push(`#${i} options!=5`);
      else if (q.options.some((o) => typeof o !== 'string' || o.trim().length === 0)) bad.push(`#${i} empty option`);
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 4) bad.push(`#${i} bad correctIndex`);
      if (typeof q.question !== 'string' || q.question.trim().length < 10) bad.push(`#${i} short question`);
      if (typeof q.explanation !== 'string' || q.explanation.trim().length < 5) bad.push(`#${i} no explanation`);
      if (typeof q.socraticHint !== 'string' || q.socraticHint.trim().length < 5) bad.push(`#${i} no hint`);
      if (typeof q.subject !== 'string' || !q.subject.trim()) bad.push(`#${i} no subject`);
      if (!Array.isArray(q.keywords) || q.keywords.length === 0) bad.push(`#${i} no keywords`);
    });
    assert.equal(bad.length, 0, `invalid questions:\n${bad.slice(0, 15).join('\n')}`);
  });

  await test('no duplicate questions (same subject+question text)', async () => {
    const seen = new Map();
    const dups = [];
    questionBank.forEach((q, i) => {
      const key = `${q.subject}::${q.question.trim().toLowerCase()}`;
      if (seen.has(key)) dups.push(`#${i} dup of #${seen.get(key)}`);
      else seen.set(key, i);
    });
    assert.equal(dups.length, 0, `duplicates:\n${dups.slice(0, 10).join('\n')}`);
  });

  await test('every subject has question coverage (>=15)', async () => {
    for (const subj of SUBJECTS) {
      const n = questionBank.filter((q) => q.subject === subj).length;
      assert.ok(n >= 15, `${subj}: only ${n} questions`);
    }
  });

  await test('getBankQuestions returns valid quiz items per subject', async () => {
    for (const subj of SUBJECTS) {
      const items = getBankQuestions(subj, 'genel tekrar', 5);
      assert.ok(items.length > 0, `${subj}: no questions returned`);
      for (const it of items) {
        assert.equal(it.options.length, 5, `${subj}: item without 5 options`);
        assert.ok(it.correctIndex >= 0 && it.correctIndex < 5);
        assert.ok(it.question && it.explanation);
      }
    }
  });

  await test('every curriculum node resolves to structured content', async () => {
    // curriculumNodes holds top-level topics; subtopics nest inside them.
    const allNodes = [];
    const walk = (n) => {
      allNodes.push(n);
      (n.subtopics ?? []).forEach(walk);
    };
    curriculumNodes.forEach(walk);
    assert.ok(allNodes.length > 500, `expected >500 nodes, got ${allNodes.length}`);
    let curated = 0;
    const bad = [];
    for (const node of allNodes) {
      const content = getTopicContent(node);
      assert.ok(content, `null content for ${node.id}`);
      if (!content.title || content.title.trim().length === 0) bad.push(`${node.id}: empty title`);
      if (!Array.isArray(content.sections) || content.sections.length < 3) bad.push(`${node.id}: <3 sections`);
      else {
        for (const s of content.sections) {
          if (!s.heading || !s.body || s.body.trim().length < 40) bad.push(`${node.id}: thin section "${s.heading}"`);
        }
      }
      if (!Array.isArray(content.keyPoints) || content.keyPoints.length === 0) bad.push(`${node.id}: no keyPoints`);
      if (!Array.isArray(content.commonMistakes) || content.commonMistakes.length === 0) bad.push(`${node.id}: no commonMistakes`);
      if (content.keywords.length > 0) curated++;
    }
    assert.equal(bad.length, 0, `content issues:\n${bad.slice(0, 15).join('\n')}`);
    console.log(`    (${curated}/${allNodes.length} nodes matched to curated entries, rest scaffolded)`);
    assert.ok(curated >= 200, `expected >=200 curated entries, got ${curated}`);
  });
} finally {
  if (viteServer) await viteServer.close();
}

console.log(`\n${results.filter((r) => r.startsWith('PASS')).length}/${results.length} content tests passed`);
if (failures > 0) {
  console.error(`${failures} test(s) FAILED`);
  process.exit(1);
}

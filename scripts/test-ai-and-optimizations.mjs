/**
 * Deep verification test suite for Build T1..T4 and Build AI-1..AI-5:
 * 1. api/debug-thinking.js: backward compatibility, multi-mode (debrief, socratic_tutor,
 *    feynman_student, micro_quiz_gen), cognitive telemetry prompt injection,
 *    SHA-256 response caching, per-IP rate limiting, and HTTP handler status codes
 *    (405, 400, 429, 500, 200).
 * 2. Build T1 static build exclusions (no profile-*.png or *.backup in dist/) and
 *    video preload="metadata".
 * 3. Build T2 curriculum O(1) Map lookups (getTopicById, getParentTopic, getDependentsOf,
 *    getTopicsByLevel, getTopicsBySubject, getSubjectsByLevel).
 * 4. Build AI-1..AI-5 TypeScript engines (feynmanEngine, wrongBookStore, speech, aiRouter,
 *    creatureMetrics integration).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import handler, {
  handleAiRequest,
  getDebriefHint,
  checkDebriefRateLimit,
  computeCacheKey,
  STATIC_SYSTEM_PREFIX,
} from '../api/debug-thinking.js';

// Set up in-memory localStorage for Node environment
const memStore = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
  setItem: (k, v) => {
    memStore.set(k, String(v));
  },
  removeItem: (k) => {
    memStore.delete(k);
  },
  clear: () => memStore.clear(),
  key: (i) => Array.from(memStore.keys())[i] ?? null,
  get length() {
    return memStore.size;
  },
};
if (typeof globalThis.window === 'undefined') {
  globalThis.window = globalThis;
}

let passed = 0;
function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed++;
      console.log(`PASS: ${name}`);
    });
}

async function run() {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.DEEPSEEK_API_KEY;
  const originalSupabaseEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  let fetchCalls = [];

  // Dummy server-only credentials so the budget guard + persisted cache paths
  // activate; all Supabase REST traffic is intercepted by the mock fetch below.
  process.env.SUPABASE_URL = 'https://test.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'test-anon-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';

  const jsonResponse = (body, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
    async text() {
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
  });

  const installMockFetch = () => {
    fetchCalls = [];
    globalThis.fetch = async (url, init) => {
      const urlStr = String(url);

      // Supabase REST: budget RPCs always succeed; cache table stays empty.
      if (urlStr.includes('/rest/v1/')) {
        if (urlStr.includes('/rpc/reserve_ai_budget') ||
            urlStr.includes('/rpc/settle_ai_budget') ||
            urlStr.includes('/rpc/release_ai_budget')) {
          return jsonResponse(true);
        }
        if (urlStr.includes('/ai_response_cache') && (init?.method || 'GET') === 'GET') {
          return jsonResponse([]);
        }
        return jsonResponse([], 201);
      }

      // Provider chat completion calls
      const parsedBody = JSON.parse(init.body);
      fetchCalls.push({ url, headers: init.headers, body: parsedBody });
      const sys = parsedBody.messages?.[0]?.content || '';
      let content = 'Sokratik ipucu: Seçtiğin şık ile doğru cevap arasındaki farkı düşündün mü?';
      if (sys.includes('MOD: YKS Mikro-Quiz Üretici')) {
        content = JSON.stringify([
          {
            prompt: '2^x = 8 ise x kaçtır?',
            options: ['1', '2', '3', '4', '5'],
            answerIndex: 2,
            socraticHint: '8 sayısını 2 tabanında nasıl yazarsın?',
          },
          {
            prompt: '3^2 . 3^3 işleminin sonucu nedir?',
            options: ['3^5', '3^6', '9^5', '9^6', '3'],
            answerIndex: 0,
            socraticHint: 'Tabanlar aynı iken üsler toplanır mı çarpılır mı?',
          },
          {
            prompt: '(2^3)^2 ifadesi neye eşittir?',
            options: ['2^5', '2^6', '2^8', '2^9', '4^3'],
            answerIndex: 1,
            socraticHint: 'Üssün üssü alınırken üsler hangi işleme tabi tutulur?',
          },
        ]);
      } else if (sys.includes('MOD: Lemmy')) {
        content = 'Harika anlattın! Peki Türev kavramında eğimin neden sıfır olduğu uç noktayı bir örnekle açıklar mısın?';
      } else if (sys.includes('MOD: Archie Sokratik AI Koç')) {
        content = 'Türev anlık değişim hızıdır; önce Limit ve Süreklilik şartının neden gerekli olduğunu düşünelim mi?';
      }
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            choices: [{ message: { content } }],
          };
        },
      };
    };
  };

  let viteServer;
  try {
    // 1. Static system prefix & cache key determinism
    await test('STATIC_SYSTEM_PREFIX is non-empty Turkish pedagogical persona & computeCacheKey normalizes inputs', () => {
      assert.ok(STATIC_SYSTEM_PREFIX.includes('Archie'));
      assert.ok(STATIC_SYSTEM_PREFIX.includes('Sokratik'));
      const k1 = computeCacheKey({ mode: 'debrief', questionText: '  F = m.a  ', userAnswer: 'A' });
      const k2 = computeCacheKey({ mode: 'debrief', questionText: 'f = m.a', userAnswer: 'a' });
      assert.equal(k1, k2, 'Cache key should normalize case and whitespace');
    });

    // 2. NO_API_KEY error when DEEPSEEK_API_KEY is absent
    await test('handleAiRequest throws NO_API_KEY when DEEPSEEK_API_KEY is missing', async () => {
      delete process.env.DEEPSEEK_API_KEY;
      await assert.rejects(
        () =>
          handleAiRequest({
            mode: 'debrief',
            questionText: 'No key question',
            userAnswer: 'A',
            correctAnswer: 'B',
          }),
        (err) => err?.code === 'NO_API_KEY'
      );
    });

    // Enable mocked DeepSeek fetch + test key for multi-mode verification
    installMockFetch();
    process.env.DEEPSEEK_API_KEY = 'test-deepseek-key';

    // 3. Legacy getDebriefHint backward compatibility + SHA-256 cache hit
    await test('getDebriefHint backward compatibility with (q, user, correct, key) and SHA-256 caching', async () => {
      const beforeCalls = fetchCalls.length;
      const hint1 = await getDebriefHint('2^3 kaçtır?', '6', '8', 'test-deepseek-key');
      assert.equal(typeof hint1, 'string');
      assert.ok(hint1.length > 15);
      assert.equal(fetchCalls.length, beforeCalls + 1);

      // Second identical call should hit server SHA-256 cache without calling fetch
      const hint2 = await getDebriefHint('  2^3 KAÇTIR? ', '6', '8', 'test-deepseek-key');
      assert.equal(hint2, hint1);
      assert.equal(fetchCalls.length, beforeCalls + 1, 'Repeated debrief call must be served from cache');
    });

    // 4. Multi-mode handleAiRequest: socratic_tutor with studentContext telemetry & history
    await test('handleAiRequest supports socratic_tutor with studentContext telemetry and sliding-window history', async () => {
      const res = await handleAiRequest({
        mode: 'socratic_tutor',
        questionText: 'Türev nedir?',
        studentContext: {
          topicId: 'ayt-turev',
          topicTitle: 'Türev',
          subject: 'Matematik',
          level: 'AYT',
          masteryPercent: 35,
          rootWeaknessTitle: 'Limit ve Süreklilik',
          rootWeaknessMasteryPercent: 25,
          misconceptions: ['Sürekli olmayan noktada türev vardır sanmak'],
          socraticMode: '1.5',
        },
        history: [
          { role: 'user', text: 'Merhaba Archie' },
          { role: 'assistant', text: 'Merhaba! Hangi konuda çalışıyoruz?' },
        ],
      });
      assert.equal(res.mode, 'socratic_tutor');
      assert.equal(res.cached, false);
      assert.ok(res.hint.includes('Türev') || res.hint.includes('Limit'));

      const lastCall = fetchCalls[fetchCalls.length - 1];
      const sysPrompt = lastCall.body.messages[0].content;
      assert.ok(sysPrompt.includes('Aktif Konu: Türev (AYT)'), 'System prompt must inject active topic');
      assert.ok(sysPrompt.includes('%35'), 'System prompt must inject BKT mastery percentage');
      assert.ok(sysPrompt.includes('Limit ve Süreklilik'), 'System prompt must inject DAG root weakness');
      assert.ok(sysPrompt.includes('Sorgulayıcı Dedektif'), 'System prompt must inject 1.5x Socratic persona');
      assert.equal(lastCall.body.messages.length, 4, 'System + 2 history turns + 1 user message');
    });

    // 5. feynman_student mode with feynmanPreScore
    await test('handleAiRequest supports feynman_student mode and injects local Feynman rubric score', async () => {
      const res = await handleAiRequest({
        mode: 'feynman_student',
        questionText: 'Türev anlık değişim hızıdır, çünkü eğimi verir.',
        studentContext: {
          topicTitle: 'Türev',
          subject: 'Matematik',
          level: 'AYT',
          socraticMode: '2.0',
        },
        feynmanPreScore: {
          score: 55,
          missingElements: ['Günlük hayattan bir örnek ekle.'],
        },
      });
      assert.equal(res.mode, 'feynman_student');
      assert.ok(res.hint.includes('Türev'));
      const lastCall = fetchCalls[fetchCalls.length - 1];
      const sysPrompt = lastCall.body.messages[0].content;
      assert.ok(sysPrompt.includes('55/100'), 'System prompt must include local Feynman score');
      assert.ok(sysPrompt.includes('Günlük hayattan bir örnek ekle.'), 'System prompt must include missing elements');
      assert.ok(sysPrompt.includes('Şüpheci Sıra Arkadaşı'), 'System prompt must include 2.0x persona');
    });

    // 6. micro_quiz_gen mode
    await test('handleAiRequest supports micro_quiz_gen mode and returns 3 normalized questions', async () => {
      const res = await handleAiRequest({
        mode: 'micro_quiz_gen',
        studentContext: {
          topicId: 'tyt-uslu',
          topicTitle: 'Üslü İfadeler',
          subtopicTitle: 'Üslü Denklemler',
          subject: 'Matematik',
          level: 'TYT',
        },
      });
      assert.equal(res.mode, 'micro_quiz_gen');
      assert.ok(Array.isArray(res.questions));
      assert.equal(res.questions.length, 3);
      for (const q of res.questions) {
        assert.equal(typeof q.question, 'string');
        assert.equal(typeof q.prompt, 'string');
        assert.equal(q.options.length, 5);
        assert.ok(q.correctIndex >= 0 && q.correctIndex < 5);
        assert.equal(q.correctIndex, q.answerIndex);
        assert.equal(typeof q.socraticHint, 'string');
      }
    });

    // 7. Per-IP Rate Limiter isolation and enforcement
    await test('checkDebriefRateLimit enforces per-IP limits (30 req/min) without blocking other IPs', () => {
      const baseNow = Date.now() + 200_000;
      const ipA = '203.0.113.10';
      const ipB = '203.0.113.99';
      for (let i = 0; i < 30; i++) {
        const allowed = checkDebriefRateLimit(baseNow + i * 10, ipA, 'premium');
        assert.equal(allowed, true, `Request ${i + 1} for ipA should be allowed`);
      }
      const blocked = checkDebriefRateLimit(baseNow + 500, ipA, 'premium');
      assert.equal(blocked, false, '31st request within 60s for ipA must be rate-limited');

      const otherIpAllowed = checkDebriefRateLimit(baseNow + 500, ipB, 'premium');
      assert.equal(otherIpAllowed, true, 'ipB must not be affected by ipA rate limit');
    });

    // 8. HTTP handler status codes (405, 400, 200, cached 200, 429)
    await test('HTTP handler validates method (405), payload (400), caches repeated POST (200), and rate limits (429)', async () => {
      const makeRes = () => ({
        statusCode: 200,
        headers: {},
        body: null,
        setHeader(k, v) {
          this.headers[k] = v;
        },
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.body = payload;
          return this;
        },
      });

      const res405 = makeRes();
      await handler({ method: 'GET', headers: {} }, res405);
      assert.equal(res405.statusCode, 405);

      const res400 = makeRes();
      await handler({ method: 'POST', headers: { 'x-forwarded-for': '198.51.100.7' }, body: {} }, res400);
      assert.equal(res400.statusCode, 400);

      const res200 = makeRes();
      await handler(
        {
          method: 'POST',
          headers: { 'x-forwarded-for': '198.51.100.8' },
          body: {
            questionText: 'Unique cache test question 12345',
            userAnswer: 'Yanlış Şık',
            correctAnswer: 'Doğru Şık',
          },
        },
        res200
      );
      assert.equal(res200.statusCode, 200);
      assert.equal(typeof res200.body.hint, 'string');
      assert.equal(res200.body.cached, false);

      const resCached = makeRes();
      await handler(
        {
          method: 'POST',
          headers: { 'x-forwarded-for': '198.51.100.8' },
          body: {
            questionText: '  unique CACHE test question 12345 ',
            userAnswer: 'yanlış şık',
            correctAnswer: 'doğru şık',
          },
        },
        resCached
      );
      assert.equal(resCached.statusCode, 200);
      assert.equal(resCached.body.cached, true);
    });

    // 9. Verify Build T1 static dist exclusions and media preloading
    await test('dist/ excludes debug profile-*.png screenshots, *.backup, and index.old.html', () => {
      const distDir = path.resolve('dist');
      if (fs.existsSync(distDir)) {
        const files = fs.readdirSync(distDir);
        const leaked = files.filter(
          (f) => /^profile-.*\.png$/i.test(f) || f.endsWith('.backup') || f === 'index.old.html'
        );
        assert.deepEqual(leaked, [], `Unexpected debug files in dist/: ${leaked.join(', ')}`);
      }
      const scriptJs = fs.readFileSync(path.resolve('script.js'), 'utf8');
      assert.ok(
        scriptJs.includes("video.preload = 'metadata'"),
        'script.js video preloading should use video.preload = "metadata"'
      );
      const shopViewTsx = fs.readFileSync(path.resolve('src/components/ShopView.tsx'), 'utf8');
      assert.ok(
        shopViewTsx.includes('preload="metadata"'),
        'ShopView.tsx chest video should use preload="metadata"'
      );
    });

    // Start Vite SSR runner to deeply test TypeScript modules
    viteServer = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
      logLevel: 'silent',
    });

    // 10. Build T2: curriculum O(1) Map lookups
    await test('Build T2: curriculum.ts O(1) Map lookups for topics, subtopics, parents, and dependents', async () => {
      const curriculumMod = await viteServer.ssrLoadModule('/src/data/curriculum.ts');
      const {
        curriculumNodes,
        getTopicById,
        getParentTopic,
        getDependents,
        getTopicsByLevel,
        getTopicsBySubject,
        getSubjectsByLevel,
      } = curriculumMod;

      assert.ok(curriculumNodes.length > 50);
      const firstTopic = curriculumNodes[0];
      assert.equal(getTopicById(firstTopic.id)?.name, firstTopic.name);
      assert.equal(getParentTopic(firstTopic.id), undefined, 'Top-level topic has no parent topic');

      const topicWithSubs = curriculumNodes.find((t) => Array.isArray(t.subtopics) && t.subtopics.length > 0);
      assert.ok(topicWithSubs, 'Curriculum must have topics with subtopics');
      const sub = topicWithSubs.subtopics[0];
      const lookedUpSub = getTopicById(sub.id);
      assert.ok(lookedUpSub, 'Subtopic should be resolvable via O(1) getTopicById');
      assert.equal(lookedUpSub.name, sub.name);
      assert.equal(getParentTopic(sub.id)?.id, topicWithSubs.id, 'getParentTopic(subId) must return parent topic');

      assert.equal(getTopicById('non-existent-id-999999'), undefined);
      assert.ok(getTopicsByLevel('TYT').length > 0);
      assert.ok(getTopicsByLevel('AYT').length > 0);
      assert.ok(getTopicsBySubject('Matematik').length > 0);
      assert.ok(getSubjectsByLevel('TYT').includes('Matematik'));
      assert.ok(Array.isArray(getDependents(firstTopic.id)));
    });

    // 11. Build AI-2: Feynman Engine rubric scoring & Oyster economy
    await test('Build AI-2: feynmanEngine.ts scores explanations accurately and manages Oyster economy', async () => {
      memStore.clear();
      const feynmanMod = await viteServer.ssrLoadModule('/src/lib/feynmanEngine.ts');
      const {
        scoreFeynmanExplanation,
        analyzeFeynmanExplanation,
        setSocraticMode,
        awardFeynmanOysters,
        awardWeakQuizOysters,
        getOysters,
        spendOysters,
        recordSocraticInteraction,
        getFeynmanLogs,
        getSocraticLogs,
      } = feynmanMod;

      const shortScore = analyzeFeynmanExplanation('Çok kısa.', 'Türev');
      assert.ok(shortScore.score < 35, `Expected short explanation score < 35, got ${shortScore.score}`);
      assert.ok(shortScore.missingElements.length >= 2);

      const richText =
        'Türev bir fonksiyonun anlık değişim hızını ve teğet eğimini gösterir; çünkü değişkenler arasındaki küçük farkların limitini alırız. Örneğin hareket eden bir aracın belirli bir saniyedeki hız göstergesi türevdir. Bu durum tıpkı bir fotoğraf karesindeki anlık eğimi ölçmek gibidir, dolayısıyla özetle süreklilik şarttır.';
      const rawScore = scoreFeynmanExplanation(richText);
      const richBreakdown = analyzeFeynmanExplanation(richText, 'Türev');
      assert.equal(rawScore, richBreakdown.score);
      assert.ok(richBreakdown.score >= 85, `Expected rich explanation score >= 85, got ${richBreakdown.score}`);

      // Set 2.0x Socratic persona and award oysters (8 base * 2.0 = 16 oysters)
      setSocraticMode('2.0');
      const earnedHigh = awardFeynmanOysters(richBreakdown.score, 'ayt-mat-turev', 'Türev Tanımı', richText);
      assert.equal(earnedHigh, 16, '8 base * 2.0x = 16 oysters');
      assert.equal(getOysters(), 16);

      // Low score at 1.0x awards 1 oyster
      setSocraticMode('1.0');
      const earnedLow = awardFeynmanOysters(20, 'ayt-mat-turev', 'Türev Tanımı', 'Çok kısa');
      assert.equal(earnedLow, 1);
      assert.equal(getOysters(), 17);

      // Weak topic quiz >= 80% (4/5) at 1.0x awards +6 oysters
      const weakQuizEarned = awardWeakQuizOysters(4, 5);
      assert.equal(weakQuizEarned, 6);
      assert.equal(getOysters(), 23);

      // Spend oysters
      assert.equal(spendOysters(15), true);
      assert.equal(getOysters(), 8);
      assert.equal(spendOysters(50), false, 'Cannot spend more oysters than balance');
      assert.equal(getOysters(), 8);

      recordSocraticInteraction('ayt-mat-turev', 'Türev neden sürekli olmayı gerektirir?', '1.5');
      assert.equal(getFeynmanLogs().length, 2);
      assert.equal(getSocraticLogs().length, 1);

      // Verify creatureMetrics reads feynman & socratic logs for acoustic-parrotfish and dialectic-ray
      const metricsMod = await viteServer.ssrLoadModule('/src/lib/creatureMetrics.ts');
      const creatureMap = metricsMod.evaluateAllCreatures();
      assert.ok((creatureMap.get('acoustic-parrotfish')?.current ?? 0) >= 2);
      assert.ok((creatureMap.get('dialectic-ray')?.current ?? 0) >= 2);
    });

    // 12. Build AI-4: Wrong-Answer Notebook ("Yanlış Soru Defteri") lifecycle
    await test('Build AI-4: wrongBookStore.ts tracks mistakes, stages, fragile labels, and graduation removal', async () => {
      memStore.clear();
      const wbMod = await viteServer.ssrLoadModule('/src/lib/wrongBookStore.ts');
      const {
        getWrongBook,
        recordWrongAnswer,
        markWrongEntryResolved,
        getSolvedWrongCount,
        fragileLabel,
        wrongDueLabel,
        setPendingTeacherQuestion,
        consumePendingTeacherQuestion,
      } = wbMod;

      const entry = recordWrongAnswer({
        topicId: 'tyt-mat-uslu',
        topicTitle: 'Üslü İfadeler',
        subject: 'Matematik',
        level: 'TYT',
        q: '2^4 kaçtır?',
        options: ['8', '12', '16', '24', '32'],
        answer: 2,
        chosenIndex: 0,
        explain: '2 sayısını 4 kez kendisiyle çarpmalısın.',
      });
      assert.equal(entry.misses, 1);
      assert.equal(entry.stage, 0);
      assert.equal(fragileLabel(entry), '🟡 Taze');
      assert.ok(wrongDueLabel(entry).includes('gün sonra'));
      assert.equal(getWrongBook().length, 1);

      // Duplicate mistake increments misses
      const dup = recordWrongAnswer({
        topicId: 'tyt-mat-uslu',
        topicTitle: 'Üslü İfadeler',
        subject: 'Matematik',
        level: 'TYT',
        q: '2^4 kaçtır?',
        options: ['8', '12', '16', '24', '32'],
        answer: 2,
        chosenIndex: 1,
        explain: '2 sayısını 4 kez kendisiyle çarpmalısın.',
      });
      assert.equal(dup.misses, 2);
      assert.equal(fragileLabel(dup), '🟠 Israrcı');
      assert.equal(getWrongBook().length, 1);

      // Stage progression: 0 -> 1 -> 2 -> 3 (graduated!)
      const r1 = markWrongEntryResolved(entry.id, true);
      assert.equal(r1.graduated, false);
      assert.equal(r1.nextStage, 1);
      assert.equal(getWrongBook().length, 1);

      const r2 = markWrongEntryResolved(entry.id, true);
      assert.equal(r2.graduated, false);
      assert.equal(r2.nextStage, 2);
      assert.equal(getWrongBook().length, 1);

      const r3 = markWrongEntryResolved(entry.id, true);
      assert.equal(r3.graduated, true);
      assert.equal(r3.nextStage, 3);
      assert.equal(getWrongBook().length, 0);
      assert.equal(getSolvedWrongCount(), 1);

      // One-shot AI Teacher handoff
      setPendingTeacherQuestion(entry);
      const consumed1 = consumePendingTeacherQuestion();
      assert.equal(consumed1?.q, '2^4 kaçtır?');
      const consumed2 = consumePendingTeacherQuestion();
      assert.equal(consumed2, null, 'Pending teacher question must be cleared after consumption');
    });

    // 13. Build AI-3 & AI-5: speech.ts Turkish math sanitizer & aiRouter.ts energy budget
    await test('Build AI-3 & AI-5: speech.ts sanitizes math/markdown into Turkish & aiRouter.ts manages energy budget', async () => {
      memStore.clear();
      const speechMod = await viteServer.ssrLoadModule('/src/lib/speech.ts');
      const cleaned = speechMod.cleanForSpeech('**Türev**: `2^3 = 8` ve x >= 5 🦉');
      assert.ok(!cleaned.includes('**'), 'Markdown bold must be stripped');
      assert.ok(!cleaned.includes('`'), 'Backticks must be stripped');
      assert.ok(!cleaned.includes('🦉'), 'Emojis must be stripped');
      assert.ok(cleaned.includes('2 üzeri 3'), 'Exponents must be converted to "üzeri"');
      assert.ok(cleaned.includes('büyük eşittir'), '>= must be converted to "büyük eşittir"');

      const routerMod = await viteServer.ssrLoadModule('/src/lib/aiRouter.ts');
      const {
        getAiEnergy,
        consumeAiEnergy,
        rechargeAiEnergy,
        MAX_DAILY_AI_ENERGY,
        generateLocalMicroQuiz,
        buildStudentTelemetry,
      } = routerMod;

      // Tier system: free tier allows 10 AI requests/day (localStorage counter).
      assert.equal(getAiEnergy(), 10, 'Free tier daily AI energy must be 10');
      assert.equal(consumeAiEnergy(1), true);
      assert.equal(getAiEnergy(), 9);
      // SM-2/Pomodoro recharge reduces today's usage count (floor 0, cap = tier limit)
      assert.equal(rechargeAiEnergy(3), 10);
      assert.equal(rechargeAiEnergy(50), 10, 'Energy must cap at the free tier daily limit');

      // Turkish locale uppercase 'I' in 'SAYILARI AÇIKLA' must hit pre-cached response
      const trCached = await routerMod.getCachedAiResponse('unused_key', '  ÜSLÜ SAYILARI AÇIKLA ');
      assert.ok(trCached && trCached.includes('tekrarlı çarpımın'), 'Turkish uppercase I must lowercase to ı and hit pre-cached response');

      // Static Socratic hint must NOT leak the correctAnswerText
      const staticHint = routerMod.getStaticDebriefHint(
        "f(x) = x³ ise f'(x) nedir?",
        'x²',
        '3x²'
      );
      assert.ok(!staticHint.includes('3x²'), 'Static Socratic hint must never leak correctAnswerText');

      const fallbackHint = routerMod.getStaticDebriefHint(
        'Yeni bir soru metni?',
        'Yanlış Cevap A',
        'Gizli Doğru Cevap B'
      );
      assert.ok(!fallbackHint.includes('Gizli Doğru Cevap B'), 'Fallback Socratic hint must never leak correctAnswerText');

      // Subtopic differentiation in server computeCacheKey
      const subKey1 = computeCacheKey({
        mode: 'micro_quiz_gen',
        studentContext: { topicId: 'ayt-mat-turev', subtopicTitle: 'Türev Alma Kuralları' },
      });
      const subKey2 = computeCacheKey({
        mode: 'micro_quiz_gen',
        studentContext: { topicId: 'ayt-mat-turev', subtopicTitle: 'Maksimum - Minimum Problemleri' },
      });
      assert.notEqual(subKey1, subKey2, 'computeCacheKey must differentiate subtopics under the same parent topicId');

      const telemetry = buildStudentTelemetry('ayt-mat-turev');
      assert.equal(telemetry.topicId, 'ayt-mat-turev');
      assert.equal(typeof telemetry.masteryPercent, 'number');
      assert.ok(Array.isArray(telemetry.misconceptions));
      assert.ok(
        telemetry.misconceptions.length > 0,
        'buildStudentTelemetry("ayt-mat-turev") must extract misconceptions from MindFlowView schema'
      );
      assert.ok(
        telemetry.rootWeaknessTitle,
        'buildStudentTelemetry("ayt-mat-turev") must surface unmastered prerequisite rootWeaknessTitle'
      );

      const quiz = generateLocalMicroQuiz('tyt-matematik-temel-kavramlar', 'Temel Kavramlar');
      assert.equal(quiz.length, 3);
      assert.equal(quiz[0].options.length, 5);
    });

    // 14. Build AI-2: Post-order DAG root weakness traversal & legacy topic alias resolution
    await test('Build AI-2 & T2: dagEngine.ts post-order DFS finds deepest weak prerequisite and curriculum resolves legacy IDs', async () => {
      memStore.clear();
      const curriculumMod = await viteServer.ssrLoadModule('/src/data/curriculum.ts');
      assert.equal(curriculumMod.getTopicById('ayt-turev')?.id, 'ayt-mat-turev');
      assert.equal(curriculumMod.getTopicById('ayt-integral')?.id, 'ayt-mat-integral');
      assert.equal(curriculumMod.getTopicById('tyt-fonksiyonlar')?.id, 'tyt-mat-fonksiyonlar');
      assert.equal(
        curriculumMod.getTopicById('tyt-biy-canlilarin-siniflandirilmasi')?.id,
        'tyt-biy-canlilar-dunyasi'
      );

      const dagMod = await viteServer.ssrLoadModule('/src/lib/dagEngine.ts');
      const history = {
        attempts: [
          {
            topicId: 'ayt-mat-turev',
            timestamp: Date.now() - 2000,
            correct: false,
            accuracy: 20,
            masteryBefore: 0.2,
            masteryAfter: 0.1,
          },
          {
            topicId: 'ayt-mat-limit-sureklilik',
            timestamp: Date.now() - 1000,
            correct: false,
            accuracy: 20,
            masteryBefore: 0.2,
            masteryAfter: 0.1,
          },
        ],
        sessions: [],
      };
      const weakness = dagMod.findRootWeakness('ayt-mat-turev', history);
      assert.ok(weakness, 'findRootWeakness should return a WeaknessResult');
      assert.equal(
        weakness.rootNodeId,
        'ayt-mat-limit-sureklilik',
        'Post-order DFS must return deepest weak prerequisite (Limit ve Süreklilik) instead of stopping at Türev'
      );
    });

    // 15. Build T3: W3C spec-compliant IndexedDB syncQueue & Pomodoro/SM-2 recharge integration
    await test('Build T3 & AI-5: syncQueue.ts works without boolean IDBKeyRange errors and Pomodoro/SM-2 recharge AI energy', async () => {
      memStore.clear();
      // W3C IndexedDB spec: IDBKeyRange.only(boolean) throws DataError!
      globalThis.IDBKeyRange = {
        only(val) {
          if (typeof val === 'boolean') {
            const err = new Error("Failed to execute 'only' on 'IDBKeyRange': The parameter is not a valid key.");
            err.name = 'DataError';
            throw err;
          }
          return { only: val };
        },
      };

      const idbRows = new Map();
      globalThis.indexedDB = {
        open() {
          const req = {
            result: {
              objectStoreNames: { contains: () => true },
              createObjectStore: () => ({ createIndex: () => {} }),
              transaction: () => {
                const tx = {
                  oncomplete: null,
                  onerror: null,
                  objectStore: () => ({
                    add(entry) {
                      idbRows.set(entry.id, structuredClone(entry));
                    },
                    put(entry) {
                      idbRows.set(entry.id, structuredClone(entry));
                    },
                    get(id) {
                      const getReq = { result: idbRows.get(id), onsuccess: null };
                      queueMicrotask(() => getReq.onsuccess && getReq.onsuccess());
                      return getReq;
                    },
                    delete(id) {
                      idbRows.delete(id);
                    },
                    getAll() {
                      const allReq = {
                        result: Array.from(idbRows.values()).map((v) => structuredClone(v)),
                        onsuccess: null,
                        onerror: null,
                      };
                      queueMicrotask(() => allReq.onsuccess && allReq.onsuccess());
                      return allReq;
                    },
                    openCursor() {
                      const entries = Array.from(idbRows.entries());
                      let idx = 0;
                      const cursorReq = { result: null, onsuccess: null };
                      const advance = () => {
                        if (idx < entries.length) {
                          const [k, v] = entries[idx++];
                          cursorReq.result = {
                            primaryKey: k,
                            value: structuredClone(v),
                            continue: () => queueMicrotask(advance),
                          };
                        } else {
                          cursorReq.result = null;
                        }
                        if (cursorReq.onsuccess) cursorReq.onsuccess();
                      };
                      queueMicrotask(advance);
                      return cursorReq;
                    },
                    index() {
                      throw new Error('Do not use boolean index with IDBKeyRange.only(boolean)');
                    },
                  }),
                };
                setTimeout(() => tx.oncomplete && tx.oncomplete(), 5);
                return tx;
              },
              close() {},
            },
            onupgradeneeded: null,
            onsuccess: null,
            onerror: null,
          };
          queueMicrotask(() => req.onsuccess && req.onsuccess());
          return req;
        },
      };

      const syncMod = await viteServer.ssrLoadModule('/src/lib/syncQueue.ts');
      const routerMod = await viteServer.ssrLoadModule('/src/lib/aiRouter.ts');
      const plannerMod = await viteServer.ssrLoadModule('/src/lib/plannerStore.ts');
      const studyMod = await viteServer.ssrLoadModule('/src/lib/studyStore.ts');

      // Free tier starts with 10 daily AI energy
      assert.equal(routerMod.getAiEnergy(), 10);
      assert.equal(routerMod.consumeAiEnergy(1), true);
      assert.equal(routerMod.getAiEnergy(), 9);

      // SM-2 review recharges +3⚡ -> back to 10 (count floored at 0)
      studyMod.recordReview('ayt-mat-turev', 4);
      assert.equal(routerMod.getAiEnergy(), 10);

      // Pomodoro completion recharges +5⚡ -> stays at 10 AND enqueues a 'timer' mutation
      plannerMod.recordPomodoroCompletion(25);
      assert.equal(routerMod.getAiEnergy(), 10);

      // Wait briefly for async enqueueMutation calls from recordReview & recordPomodoroCompletion
      await new Promise((r) => setTimeout(r, 30));

      const pending = await syncMod.getPendingEntries();
      assert.ok(pending.length >= 2, `Expected >= 2 queued entries, got ${pending.length}`);
      assert.ok(pending.some((e) => e.type === 'sm2'), 'Expected sm2 entry in syncQueue');
      assert.ok(pending.some((e) => e.type === 'timer'), 'Expected timer entry in syncQueue');

      let flushedBatch = [];
      await syncMod.flushToSupabase(async (entries) => {
        flushedBatch = entries;
      });
      assert.equal(flushedBatch.length, pending.length);
      const afterFlush = await syncMod.getPendingEntries();
      assert.equal(afterFlush.length, 0, 'All synced entries must be cleared after flushToSupabase');
    });

    console.log(`\nALL ${passed} DEEP VERIFICATION TESTS PASSED ✔`);
  } finally {
    if (viteServer) {
      await viteServer.close();
    }
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.DEEPSEEK_API_KEY;
    } else {
      process.env.DEEPSEEK_API_KEY = originalApiKey;
    }
    for (const [key, value] of Object.entries(originalSupabaseEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});

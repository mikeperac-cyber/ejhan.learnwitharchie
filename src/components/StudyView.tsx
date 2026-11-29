import { useMemo, useState, type CSSProperties, type ReactElement } from 'react';
import {
  getTopicById,
  getTopicsByLevel,
  getParentTopic,
  getTopLevelTopics,
  getSubtopics,
  getSubjectsByLevel,
  getPrerequisites,
  resolveCanonicalTopicId,
} from '../data/curriculum';
import type { ExamLevel, SubjectCategory, TopicNode } from '../types';
import type { SidebarView } from './Sidebar';
import {
  accuracyToQuality,
  formatReviewDate,
  getAllReviews,
  getMasteryDisplayPercent,
  getMasteryLabel,
  masteryColor,
  recordAttempt,
  recordReview,
} from '../lib/studyStore';
import { CLASS_ICONS } from '../lib/plannerStore';
import {
  buildStudentTelemetry,
  consumeAiEnergy,
  generateLocalMicroQuiz,
  getCachedAiResponse,
  getStaticDebriefHint,
  normalizeCacheKey,
  setCachedAiResponse,
  type MicroQuizItem,
} from '../lib/aiRouter';
import { getBankQuestions } from '../data/questionBank';
import StudyContentPanel from './StudyContentPanel';
import { addToSemanticCache, findSemanticCacheHit } from '../lib/semanticCache';
import {
  fragileLabel,
  getSolvedWrongCount,
  getWrongBook,
  markWrongEntryResolved,
  recordWrongAnswer,
  setPendingTeacherQuestion,
  wrongDueLabel,
  type WrongBookEntry,
} from '../lib/wrongBookStore';
import { awardWeakQuizOysters } from '../lib/feynmanEngine';
import { Whiteboard } from './Whiteboard';
import { ArchieMascot } from './ArchieMascot';
import { getAiAuthorizationHeader } from '../lib/supabase';

interface StudyViewProps {
  onMascotState?: (state: 'idle' | 'focus' | 'success' | 'warning') => void;
  onNavigate?: (view: SidebarView) => void;
}

interface QuizQuestion {
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation?: string;
  socraticHint?: string;
  wrongBookEntryId?: string;
}

// Lightweight per-topic question bank so the quiz can run fully offline.
const QUESTION_BANK: Record<string, QuizQuestion[]> = {
  'ayt-turev': [
    {
      prompt: 'f(x) = x³ ise f\'(x) nedir?',
      options: ['3x²', 'x²', '3x', 'x³/3'],
      answerIndex: 0,
    },
    {
      prompt: 'Sabit sayının türevi kaçtır?',
      options: ['1', '0', 'Kendisi', 'Tanımsız'],
      answerIndex: 1,
    },
    {
      prompt: 'f(x) = 5x ise f\'(x) nedir?',
      options: ['0', '5', '5x', 'x'],
      answerIndex: 1,
    },
    {
      prompt: 'Türevin geometrik anlamı nedir?',
      options: ['Alan', 'Teğet doğrusunun eğimi', 'Hacim', 'Uzunluk'],
      answerIndex: 1,
    },
    {
      prompt: 'f(x) = x² + 2x ise f\'(2) kaçtır?',
      options: ['6', '4', '8', '2'],
      answerIndex: 0,
    },
  ],
  'ayt-integral': [
    {
      prompt: '∫x² dx ifadesi aşağıdakilerden hangisidir?',
      options: ['x³/3 + C', 'x³ + C', '2x + C', 'x + C'],
      answerIndex: 0,
    },
    {
      prompt: '∫1 dx ifadesi nedir?',
      options: ['x + C', '0', '1', 'ln(x) + C'],
      answerIndex: 0,
    },
    {
      prompt: 'Türevi f(x) olan fonksiyona ne denir?',
      options: ['İntegral', 'Limit', 'Türev', 'Belirsiz integral'],
      answerIndex: 3,
    },
    {
      prompt: 'Belirli integral hangi kavramı hesaplar?',
      options: ['Alan', 'Eğim', 'Hız', 'Türev'],
      answerIndex: 0,
    },
    {
      prompt: '∫(2x) dx ifadesi nedir?',
      options: ['x² + C', '2x² + C', 'x + C', '2 + C'],
      answerIndex: 0,
    },
  ],
  'ayt-polinomlar': [
    {
      prompt: 'P(x) = 2x + 3 ise P(1) kaçtır?',
      options: ['5', '4', '6', '3'],
      answerIndex: 0,
    },
    {
      prompt: 'Bir polinomun derecesi 3 ise en yüksek üssü kaçtır?',
      options: ['3', '2', '1', '4'],
      answerIndex: 0,
    },
    {
      prompt: 'P(x) = x² - 4 polinomunun kökleri nelerdir?',
      options: ['±2', '±4', '0 ve 2', '2 ve 4'],
      answerIndex: 0,
    },
    {
      prompt: 'P(x) polinomunda x yerine yazılan değer hangi kavramı verir?',
      options: ['Polinom değeri', 'Türev', 'İntegral', 'Limit'],
      answerIndex: 0,
    },
    {
      prompt: 'Kalan teoremi hangi konuyla ilgilidir?',
      options: ['Polinom bölme', 'İntegral', 'Trigonometri', 'Logaritma'],
      answerIndex: 0,
    },
  ],
  'tyt-fonksiyonlar': [
    {
      prompt: 'f(x) = 2x + 3 ise f(5) kaçtır?',
      options: ['13', '10', '15', '8'],
      answerIndex: 0,
    },
    {
      prompt: 'Hangisi bir fonksiyondur?',
      options: [
        'Her x için iki farklı değer döndüren',
        'Her x için tek değer döndüren',
        'Hiç değer döndürmeyen',
        'Sadece bir x için tanımlanan',
      ],
      answerIndex: 1,
    },
    {
      prompt: 'f(x) = x² ise f(-3) kaçtır?',
      options: ['9', '-9', '6', '3'],
      answerIndex: 0,
    },
    {
      prompt: 'Bileşik fonksiyonda (f∘g)(x) neyi ifade eder?',
      options: ['f(g(x))', 'g(f(x))', 'f(x)+g(x)', 'f(x)·g(x)'],
      answerIndex: 0,
    },
    {
      prompt: 'f(x) = 3x - 1 ise f⁻¹(x) nedir?',
      options: ['(x+1)/3', '3x+1', '(x-1)/3', 'x/3 - 1'],
      answerIndex: 0,
    },
  ],
  'tyt-mat-temel-kavramlar': [
    { prompt: '0 bir doğal sayı mıdır?', options: ['Evet', 'Hayır', 'Tam sayıdır ama doğal değil', 'Rasyoneldir'], answerIndex: 0 },
    { prompt: 'En küçük asal sayı kaçtır?', options: ['1', '2', '3', '0'], answerIndex: 1 },
    { prompt: 'Bir çift sayının 2 katı nedir?', options: ['Tek sayı', 'Çift sayı', 'Asal sayı', 'Belirsiz'], answerIndex: 1 },
    { prompt: '5! kaçtır?', options: ['25', '120', '60', '24'], answerIndex: 1 },
    { prompt: 'Ardışık 3 sayının toplamı 30 ise en küçüğü kaçtır?', options: ['8', '9', '10', '11'], answerIndex: 1 },
  ],
  'tyt-mat-sayi-basamaklari': [
    { prompt: '375 sayısının yüzler basamağındaki rakam kaçtır?', options: ['3', '7', '5', '0'], answerIndex: 0 },
    { prompt: 'Bir sayının birler basamağı 4 ise bu sayı hangi sayıya tam bölünür?', options: ['3', '5', '2', '9'], answerIndex: 2 },
    { prompt: 'abc üç basamaklı sayısında a en az kaç olabilir?', options: ['0', '1', '2', '9'], answerIndex: 1 },
    { prompt: '256 sayısının onlar basamağındaki rakam kaçtır?', options: ['2', '5', '6', '0'], answerIndex: 1 },
    { prompt: 'Bir sayı 10 ile bölündüğünde kalan kaç olabilir?', options: ['0-9 arası', '10', 'Sadece 0', 'Sadece 5'], answerIndex: 0 },
  ],
  'tyt-mat-bolme-bolunebilme': [
    { prompt: '48 sayısının 5 ile bölümünden kalan kaçtır?', options: ['3', '2', '4', '0'], answerIndex: 0 },
    { prompt: 'Bir sayı 3 ile bölünebiliyorsa hangi kural uygulanır?', options: ['Rakamlar toplamı 3e bölünür', 'Son rakam 3tür', 'Çift sayıdır', 'Rakamları aynıdır'], answerIndex: 0 },
    { prompt: '100 sayısının 7 ile bölümünden kalan kaçtır?', options: ['2', '3', '1', '0'], answerIndex: 0 },
    { prompt: 'Bir sayı hem 2 hem 3 ile bölünebiliyorsa hangi sayıya da bölünür?', options: ['4', '5', '6', '9'], answerIndex: 2 },
    { prompt: 'Bir sayının 9 ile bölümünden kalan 0 ise hangi sayıya da bölünür?', options: ['2', '3', '4', '6'], answerIndex: 1 },
  ],
  'tyt-mat-ebob-ekok': [
    { prompt: 'EBOB(12, 18) kaçtır?', options: ['6', '3', '12', '36'], answerIndex: 0 },
    { prompt: 'EKOK(4, 6) kaçtır?', options: ['24', '12', '2', '10'], answerIndex: 1 },
    { prompt: 'EBOB ve EKOK çarpımı neye eşittir?', options: ['İki sayının toplamına', 'İki sayının çarpımına', 'Farkına', 'Bölümüne'], answerIndex: 1 },
    { prompt: 'EBOB(8, 12) kaçtır?', options: ['2', '4', '8', '24'], answerIndex: 1 },
    { prompt: 'EKOK(3, 5) kaçtır?', options: ['8', '15', '30', '5'], answerIndex: 1 },
  ],
  'tyt-mat-rasyonel-ondalik': [
    { prompt: '1/4 ondalık olarak kaçtır?', options: ['0,25', '0,4', '0,5', '0,75'], answerIndex: 0 },
    { prompt: '0,333... hangi kesre eşittir?', options: ['1/2', '1/3', '3/10', '1/9'], answerIndex: 1 },
    { prompt: '2/5 + 1/5 kaçtır?', options: ['3/10', '3/5', '2/5', '1/5'], answerIndex: 1 },
    { prompt: '0,6 hangi kesre eşittir?', options: ['3/5', '6/100', '2/3', '1/6'], answerIndex: 0 },
    { prompt: '1/8 ondalık olarak kaçtır?', options: ['0,125', '0,8', '0,18', '0,25'], answerIndex: 0 },
  ],
  'tyt-mat-problemler': [
    { prompt: 'Bir sayının 3 katının 5 fazlası 26 ise bu sayı kaçtır?', options: ['7', '8', '6', '9'], answerIndex: 0 },
    { prompt: 'Ali 120 TL\'sinin 1/3\'ünü harcadı. Kalan kaç TL dir?', options: ['40', '60', '80', '90'], answerIndex: 2 },
    { prompt: 'Bir mağazada %20 indirimle 80 TL\'ye alınan ürünün asıl fiyatı kaç TL dir?', options: ['96', '100', '110', '120'], answerIndex: 1 },
    { prompt: 'Saatte 60 km hızla giden araç 3 saatte kaç km yol alır?', options: ['120', '150', '180', '200'], answerIndex: 2 },
    { prompt: '5 işçi bir işi 12 günde bitiriyorsa 10 işçi kaç günde bitirir?', options: ['4', '6', '8', '24'], answerIndex: 1 },
  ],
  'tyt-mat-uslu-ifadeler': [
    { prompt: '2⁵ kaçtır?', options: ['10', '25', '32', '64'], answerIndex: 2 },
    { prompt: 'x⁰ kaçtır (x≠0)?', options: ['0', '1', 'x', 'Tanımsız'], answerIndex: 1 },
    { prompt: '3² · 3³ kaçtır?', options: ['3⁵=243', '3⁶=729', '9⁵', '6⁵'], answerIndex: 0 },
    { prompt: '(2³)² kaçtır?', options: ['32', '64', '128', '256'], answerIndex: 1 },
    { prompt: '10⁻² kaçtır?', options: ['-100', '-20', '0,01', '0,1'], answerIndex: 2 },
  ],
  'tyt-mat-koklu-ifadeler': [
    { prompt: '√144 kaçtır?', options: ['11', '12', '13', '14'], answerIndex: 1 },
    { prompt: '√2 · √8 kaçtır?', options: ['√10', '4', '√16=4', '2√2'], answerIndex: 1 },
    { prompt: '³√27 kaçtır?', options: ['3', '9', '27', '√3'], answerIndex: 0 },
    { prompt: '√50 nasıl sadeleşir?', options: ['5√2', '2√5', '25√2', '10√5'], answerIndex: 0 },
    { prompt: '(√3)² kaçtır?', options: ['3', '9', '√3', '6'], answerIndex: 0 },
  ],
  'tyt-mat-carpanlara-ayirma': [
    { prompt: 'x² - 9 nasıl çarpanlara ayrılır?', options: ['(x-3)(x+3)', '(x-9)(x+1)', '(x-3)²', '(x+9)(x-1)'], answerIndex: 0 },
    { prompt: 'x² + 6x + 9 nasıl çarpanlara ayrılır?', options: ['(x+3)²', '(x+9)(x+1)', '(x-3)²', '(x+3)(x-3)'], answerIndex: 0 },
    { prompt: '2x + 10 ortak paranteze alınınca ne olur?', options: ['2(x+5)', '2(x+10)', 'x(2+10)', '10(2x+1)'], answerIndex: 0 },
    { prompt: 'x² - 5x + 6 nasıl çarpanlara ayrılır?', options: ['(x-2)(x-3)', '(x+2)(x+3)', '(x-1)(x-6)', '(x-5)(x+1)'], answerIndex: 0 },
    { prompt: 'a² - b² özdeşliği nedir?', options: ['(a-b)(a+b)', '(a-b)²', '(a+b)²', 'a²+b²'], answerIndex: 0 },
  ],
  'tyt-mat-oran-oranti': [
    { prompt: '3/5 = x/20 ise x kaçtır?', options: ['10', '12', '15', '8'], answerIndex: 1 },
    { prompt: 'Aritmetik ortalaması 10 olan 5 sayının toplamı kaçtır?', options: ['2', '15', '50', '25'], answerIndex: 2 },
    { prompt: '2 ve 8 sayılarının geometrik ortalaması kaçtır?', options: ['4', '5', '10', '16'], answerIndex: 0 },
    { prompt: '3 işçi bir işi 12 günde yapıyorsa 4 işçi kaç günde yapar?', options: ['6', '8', '9', '16'], answerIndex: 2 },
    { prompt: 'a/b = 3/4 ve a+b = 28 ise b kaçtır?', options: ['12', '16', '7', '21'], answerIndex: 1 },
  ],
  'tyt-mat-sayma-olasilik': [
    { prompt: 'P(5,2) kaçtır?', options: ['10', '20', '25', '60'], answerIndex: 1 },
    { prompt: 'C(5,2) kaçtır?', options: ['10', '20', '25', '60'], answerIndex: 0 },
    { prompt: 'Bir zar atıldığında çift gelme olasılığı kaçtır?', options: ['1/6', '1/3', '1/2', '2/3'], answerIndex: 2 },
    { prompt: '5! kaçtır?', options: ['25', '60', '120', '720'], answerIndex: 2 },
    { prompt: '10 kişilik gruptan 3 kişilik takım kaç farklı seçilebilir?', options: ['30', '120', '720', '1000'], answerIndex: 1 },
  ],
  'tyt-mat-veri-istatistik': [
    { prompt: '3, 5, 7, 9, 11 verisinin aritmetik ortalaması kaçtır?', options: ['5', '7', '9', '35'], answerIndex: 1 },
    { prompt: '2, 4, 4, 6, 8 verisinin modu kaçtır?', options: ['2', '4', '6', '8'], answerIndex: 1 },
    { prompt: '1, 3, 5, 7, 9 verisinin medyanı kaçtır?', options: ['3', '5', '7', '25'], answerIndex: 1 },
    { prompt: 'Açıklık nasıl hesaplanır?', options: ['En büyük + en küçük', 'En büyük - en küçük', 'Toplam / veri sayısı', 'En sık tekrar eden'], answerIndex: 1 },
    { prompt: 'Standart sapma neyi ölçer?', options: ['Merkezi eğilim', 'Yayılımı', 'Tekrarı', 'Sıralamayı'], answerIndex: 1 },
  ],
  'tyt-mat-mantik': [
    { prompt: 'p ∧ q önermesi ne zaman doğrudur?', options: ['İkisi de doğruysa', 'En az biri doğruysa', 'İkisi de yanlışsa', 'Biri doğruysa'], answerIndex: 0 },
    { prompt: 'p ∨ q önermesi ne zaman yanlıştır?', options: ['İkisi de yanlışsa', 'En az biri doğruysa', 'İkisi de doğruysa', 'Hiçbir zaman'], answerIndex: 0 },
    { prompt: 'p ⇒ q önermesinin tersi nedir?', options: ['q ⇒ p', '¬p ⇒ ¬q', '¬q ⇒ ¬p', 'p ∧ q'], answerIndex: 0 },
    { prompt: 'p: "Bugün pazartesi" ise ¬p nedir?', options: ['Bugün salı', 'Bugün pazartesi değil', 'Yarın salı', 'Dün pazar'], answerIndex: 1 },
    { prompt: 'p ⇔ q ne zaman doğrudur?', options: ['Aynı doğruluk değerinde', 'Farklı doğruluk değerinde', 'Her zaman', 'Hiçbir zaman'], answerIndex: 0 },
  ],
  'tyt-mat-mutlak-deger': [
    { prompt: '|-5| kaçtır?', options: ['-5', '5', '0', '±5'], answerIndex: 1 },
    { prompt: '|x| = 3 ise x kaç olabilir?', options: ['Sadece 3', 'Sadece -3', '3 veya -3', '0'], answerIndex: 2 },
    { prompt: '|0| kaçtır?', options: ['-1', '0', '1', 'Tanımsız'], answerIndex: 1 },
    { prompt: '|3 - 7| kaçtır?', options: ['-4', '4', '10', '-10'], answerIndex: 1 },
    { prompt: '|x| ≥ 0 önermesi her zaman doğru mudur?', options: ['Evet', 'Hayır', 'Sadece x>0 için', 'Sadece tam sayılar için'], answerIndex: 0 },
  ],
  'tyt-mat-kumeler': [
    { prompt: 'A = {1,2,3} ise A\'nın alt küme sayısı kaçtır?', options: ['3', '6', '8', '9'], answerIndex: 2 },
    { prompt: 'A ∩ B neyi ifade eder?', options: ['Birleşim', 'Kesişim', 'Fark', 'Tümleyen'], answerIndex: 1 },
    { prompt: 'A ∪ B neyi ifade eder?', options: ['Birleşim', 'Kesişim', 'Fark', 'Tümleyen'], answerIndex: 0 },
    { prompt: 'Boş kümenin eleman sayısı kaçtır?', options: ['0', '1', 'Tanımsız', 'Sonsuz'], answerIndex: 0 },
    { prompt: 's(A) = 5, s(B) = 3, s(A∩B) = 2 ise s(A∪B) kaçtır?', options: ['6', '8', '10', '5'], answerIndex: 0 },
  ],
  'tyt-mat-polinomlar': [
    { prompt: 'P(x) = 3x² + 2x + 1 polinomunun derecesi kaçtır?', options: ['1', '2', '3', '4'], answerIndex: 1 },
    { prompt: 'P(x) = x³ - 1 polinomunun bir kökü kaçtır?', options: ['0', '1', '-1', '3'], answerIndex: 1 },
    { prompt: 'P(x) = 2x + 5 polinomunun sabit terimi kaçtır?', options: ['2', '5', '0', '7'], answerIndex: 1 },
    { prompt: 'P(2) = 3 ve P(3) = 5 ise P(x)\'in (x-2)(x-3) ile bölümünden kalan nedir?', options: ['3x-1', '2x+1', 'x+5', 'x-1'], answerIndex: 0 },
    { prompt: 'İki polinomun toplamının derecesi ne olur?', options: ['Her zaman en büyük dereceli olan', 'Dereceler toplamı', 'En büyük dereceden büyük olamaz', 'Sabit'], answerIndex: 2 },
  ],
  'tyt-mat-ikinci-derece-denklemler': [
    { prompt: 'x² - 5x + 6 = 0 denkleminin kökleri nelerdir?', options: ['2 ve 3', '-2 ve -3', '1 ve 6', '-1 ve -6'], answerIndex: 0 },
    { prompt: 'Diskriminant (Δ) < 0 ise ne anlama gelir?', options: ['2 farklı kök', 'Çakışık kök', 'Gerçel kök yok', '1 kök'], answerIndex: 2 },
    { prompt: 'ax² + bx + c = 0 denkleminde kökler toplamı kaçtır?', options: ['-b/a', 'b/a', 'c/a', '-c/a'], answerIndex: 0 },
    { prompt: 'x² - 4 = 0 denkleminin kökleri nelerdir?', options: ['±2', '±4', '2', '-2'], answerIndex: 0 },
    { prompt: 'Δ = b² - 4ac formülünde a=1, b=-6, c=9 ise Δ kaçtır?', options: ['0', '9', '36', '-36'], answerIndex: 0 },
  ],
  'ayt-mat-trigonometri': [
    { prompt: 'sin(0°) kaçtır?', options: ['0', '1', '-1', '1/2'], answerIndex: 0 },
    { prompt: 'cos(90°) kaçtır?', options: ['0', '1', '-1', '1/2'], answerIndex: 0 },
    { prompt: 'sin²x + cos²x kaçtır?', options: ['0', '1', '2', 'x'], answerIndex: 1 },
    { prompt: 'tan(x) hangi ifadeye eşittir?', options: ['sin/cos', 'cos/sin', 'sin·cos', '1/cos'], answerIndex: 0 },
    { prompt: 'sin(30°) kaçtır?', options: ['1/2', '√2/2', '√3/2', '1'], answerIndex: 0 },
  ],
  'ayt-mat-logaritma': [
    { prompt: 'log₂(8) kaçtır?', options: ['2', '3', '4', '8'], answerIndex: 1 },
    { prompt: 'log₁₀(100) kaçtır?', options: ['1', '2', '10', '100'], answerIndex: 1 },
    { prompt: 'ln(e) kaçtır?', options: ['0', '1', 'e', '10'], answerIndex: 1 },
    { prompt: 'log₃(1) kaçtır?', options: ['0', '1', '3', '-1'], answerIndex: 0 },
    { prompt: 'log₂(16) kaçtır?', options: ['2', '3', '4', '8'], answerIndex: 2 },
  ],
  'ayt-mat-diziler': [
    { prompt: 'aₙ = 3n + 1 dizisinin 5. terimi kaçtır?', options: ['14', '15', '16', '17'], answerIndex: 2 },
    { prompt: '2, 5, 8, 11, ... aritmetik dizisinin ortak farkı kaçtır?', options: ['2', '3', '4', '5'], answerIndex: 1 },
    { prompt: '1, 2, 4, 8, ... geometrik dizisinin ortak çarpanı kaçtır?', options: ['1', '2', '3', '4'], answerIndex: 1 },
    { prompt: 'Aritmetik dizide a₁=3, d=4 ise a₁₀ kaçtır?', options: ['39', '40', '43', '36'], answerIndex: 0 },
    { prompt: 'Geometrik dizide a₁=2, r=3 ise a₄ kaçtır?', options: ['18', '27', '54', '162'], answerIndex: 2 },
  ],
  'ayt-mat-limit-sureklilik': [
    { prompt: 'lim(x→2) (x² - 4)/(x - 2) kaçtır?', options: ['0', '2', '4', 'Tanımsız'], answerIndex: 2 },
    { prompt: 'lim(x→0) sin(x)/x kaçtır?', options: ['0', '1', '∞', 'Tanımsız'], answerIndex: 1 },
    { prompt: 'Bir fonksiyonun bir noktada sürekli olması için ne gerekir?', options: ['Limit var olmalı', 'Fonksiyon tanımlı olmalı', 'Limit = fonksiyon değeri', 'Hepsi'], answerIndex: 3 },
    { prompt: 'lim(x→∞) 1/x kaçtır?', options: ['0', '1', '∞', '-1'], answerIndex: 0 },
    { prompt: 'lim(x→3) (2x + 1) kaçtır?', options: ['5', '6', '7', '8'], answerIndex: 2 },
  ],
  'tyt-temel-geometri': [
    { prompt: 'Bir üçgenin iç açıları toplamı kaçtır?', options: ['90°', '180°', '270°', '360°'], answerIndex: 1 },
    { prompt: 'Dik açı kaç derecedir?', options: ['45°', '90°', '180°', '360°'], answerIndex: 1 },
    { prompt: 'Tümler açıların toplamı kaçtır?', options: ['45°', '90°', '180°', '360°'], answerIndex: 1 },
    { prompt: 'Bütünler açıların toplamı kaçtır?', options: ['90°', '180°', '270°', '360°'], answerIndex: 1 },
    { prompt: 'Bir doğrunun üzerindeki açıların toplamı kaçtır?', options: ['90°', '180°', '270°', '360°'], answerIndex: 1 },
  ],
  'tyt-ucgenler': [
    { prompt: 'İkizkenar üçgende hangi kenarlar eşittir?', options: ['Tüm kenarlar', 'İki kenar', 'Hiçbir kenar', 'Taban ve yükseklik'], answerIndex: 1 },
    { prompt: 'Bir üçgende bir dış açı, kendisine komşu olmayan iki iç açının toplamına eşittir. Bu doğru mu?', options: ['Evet', 'Hayır', 'Sadece dik üçgende', 'Sadece eşkenarda'], answerIndex: 0 },
    { prompt: 'Eşkenar üçgenin bir iç açısı kaç derecedir?', options: ['45°', '60°', '90°', '120°'], answerIndex: 1 },
    { prompt: 'Bir üçgenin alanı nasıl hesaplanır?', options: ['a·h', 'a·h/2', '2a·h', 'a+h'], answerIndex: 1 },
    { prompt: 'Pisagor teoremi hangi üçgen için geçerlidir?', options: ['Eşkenar', 'İkizkenar', 'Dik üçgen', 'Her üçgen'], answerIndex: 2 },
  ],
  'tyt-fiz-bilime-giris': [
    { prompt: 'Fiziğin temel dallarından biri aşağıdakilerden hangisidir?', options: ['Mekanik', 'Biyoloji', 'Kimya', 'Jeoloji'], answerIndex: 0 },
    { prompt: 'Hangisi temel bir nicelik değildir?', options: ['Kütle', 'Uzunluk', 'Hız', 'Zaman'], answerIndex: 2 },
    { prompt: 'Skaler bir nicelik hangisidir?', options: ['Kuvvet', 'Hız', 'Sıcaklık', 'İvme'], answerIndex: 2 },
    { prompt: 'Vektörel bir nicelik hangisidir?', options: ['Kütle', 'Sıcaklık', 'Zaman', 'Kuvvet'], answerIndex: 3 },
    { prompt: 'SI birim sisteminde uzunluk birimi nedir?', options: ['cm', 'km', 'metre', 'milimetre'], answerIndex: 2 },
  ],
  'tyt-fiz-madde': [
    { prompt: 'Kütle birimi SI sisteminde nedir?', options: ['gram', 'kilogram', 'ton', 'mg'], answerIndex: 1 },
    { prompt: 'Özkütle formülü nedir?', options: ['m/V', 'V/m', 'm·V', 'm+V'], answerIndex: 0 },
    { prompt: 'Hangisi maddenin ortak bir özelliğidir?', options: ['Sadece katılara özgü', 'Sadece sıvılara özgü', 'Tüm maddelere özgü', 'Sadece gazlara özgü'], answerIndex: 2 },
    { prompt: 'Katılarda dayanıklılık hangi faktöre bağlıdır?', options: ['Sadece kütleye', 'Kesit alanına', 'Sadece hacme', 'Renge'], answerIndex: 1 },
    { prompt: 'Kohezyon (tutma) kuvveti hangi moleküller arasında etki eder?', options: ['Farklı', 'Aynı cins', 'Sadece iyonlar', 'Sadece atomlar'], answerIndex: 1 },
  ],
  'tyt-fiz-hareket-kuvvet': [
    { prompt: 'Sürat birimi SI\'da nedir?', options: ['km/h', 'm/s', 'm/s²', 'N'], answerIndex: 1 },
    { prompt: 'Newton\'un 2. yasası nedir?', options: ['F=m·a', 'F=m/a', 'F=m+a', 'F=a/m'], answerIndex: 0 },
    { prompt: 'Düzgün doğrusal harekette hız nasıl değişir?', options: ['Artar', 'Azalır', 'Sabit kalır', 'Sıfır olur'], answerIndex: 2 },
    { prompt: 'Bir cismin ivmesi sıfır ise ne anlama gelir?', options: ['Hareket etmiyor', 'Sabit hızla gidiyor', 'Yavaşlıyor', 'Hızlanıyor'], answerIndex: 1 },
    { prompt: 'Sürtünme kuvveti hangi yönde etki eder?', options: ['Hareket yönünde', 'Hareketin tersi yönde', 'Dikey', 'Rastgele'], answerIndex: 1 },
  ],
  'tyt-kim-bilim': [
    { prompt: 'Kimyanın temel disiplini hangisidir?', options: ['Organik kimya', 'Fizik', 'Biyoloji', 'Astronomi'], answerIndex: 0 },
    { prompt: 'Altın elementinin sembolü nedir?', options: ['Ag', 'Au', 'Al', 'Am'], answerIndex: 1 },
    { prompt: 'Hangisi bir bileşiktir?', options: ['O₂', 'H₂', 'H₂O', 'N₂'], answerIndex: 2 },
    { prompt: 'Hangisi bir elementtir?', options: ['Su', 'Tuz', 'Oksijen', 'Hava'], answerIndex: 2 },
    { prompt: 'Simya hangi amaçları gütmüştür?', options: ['Altın yapma', 'Ölümsüzlük iksiri', 'Her ikisi de', 'Hiçbiri'], answerIndex: 2 },
  ],
  'tyt-kim-atom-periyodik': [
    { prompt: 'Atomun çekirdeğinde hangi tanecikler bulunur?', options: ['Proton ve elektron', 'Proton ve nötron', 'Nötron ve elektron', 'Sadece proton'], answerIndex: 1 },
    { prompt: 'Periyodik tabloda aynı gruptaki elementlerin ortak özelliği nedir?', options: ['Aynı kütle', 'Aynı değerlik elektron sayısı', 'Aynı proton sayısı', 'Aynı nötron sayısı'], answerIndex: 1 },
    { prompt: 'Atom numarası neyi ifade eder?', options: ['Nötron sayısını', 'Proton sayısını', 'Kütle numarasını', 'Elektron sayısını'], answerIndex: 1 },
    { prompt: 'İzotop nedir?', options: ['Aynı proton, farklı nötron', 'Aynı nötron, farklı proton', 'Aynı kütle', 'Aynı elektron'], answerIndex: 0 },
    { prompt: 'Periyodik tabloda soldan sağa gidildikçe atom yarıçapı nasıl değişir?', options: ['Artar', 'Azalır', 'Değişmez', 'Önce artar sonra azalır'], answerIndex: 1 },
  ],
  'tyt-turk-sozcukte-anlam': [
    { prompt: '"Gerçek" sözcüğünün terim anlamı hangisidir?', options: ['Dürüst kişi', 'Mantıkta doğruluğu kesin olan', 'Hakiki', 'Samimi'], answerIndex: 1 },
    { prompt: 'Eş anlamlı sözcüklere ne denir?', options: ['Zıt anlamlı', 'Eş sesli', 'Anlamdaş', 'Yakın anlamlı'], answerIndex: 2 },
    { prompt: '"Kitap kurt" ifadesinde hangi anlam türü vardır?', options: ['Gerçek', 'Mecaz', 'Terim', 'Yan'], answerIndex: 1 },
    { prompt: 'Deyim nedir?', options: ['Tek sözcüklü ifade', 'Kalıplaşmış söz grubu', 'Bir cümle', 'Bir paragraf'], answerIndex: 1 },
    { prompt: 'Atasözü ile deyim arasındaki fark nedir?', options: ['Atasözü öğüt verir', 'Deyim öğüt verir', 'Fark yoktur', 'İkisi de cümledir'], answerIndex: 0 },
  ],
  'tyt-turk-paragrafta-anlam': [
    { prompt: 'Ana fikir nedir?', options: ['Paragrafın konusu', 'Yazarın vermek istediği temel düşünce', 'Bir detay', 'Bir örnek'], answerIndex: 1 },
    { prompt: 'Yardımcı fikir nedir?', options: ['Ana fikri destekleyen düşünce', 'Ana fikrin kendisi', 'Konu', 'Başlık'], answerIndex: 0 },
    { prompt: 'Paragrafın yapısını incelerken ilk bakılması gereken nedir?', options: ['Son cümle', 'Konu cümlesi', 'Örnekler', 'Bağlaçlar'], answerIndex: 1 },
    { prompt: 'Tümdengelim nedir?', options: ['Özelden genele', 'Genelden özele', 'Nedenden sonuca', 'Sonuçtan nedene'], answerIndex: 1 },
    { prompt: 'Bir paragrafta akışı sağlayan öğe hangisidir?', options: ['Noktalama', 'Bağlaçlar ve geçiş ifadeleri', 'Büyük harfler', 'Yazı tipi'], answerIndex: 1 },
  ],
  'tyt-biy-hucre': [
    { prompt: 'Hücrenin enerji santrali hangi organel?', options: ['Ribozom', 'Mitokondri', 'Lizozom', 'Golgi'], answerIndex: 1 },
    { prompt: 'DNA hangi organelde bulunur?', options: ['Ribozom', 'Çekirdek', 'Golgi', 'Lizozom'], answerIndex: 1 },
    { prompt: 'Prokaryot hücrede hangi organel yoktur?', options: ['Ribozom', 'Zarlı çekirdek', 'Hücre zarı', 'Sitoplazma'], answerIndex: 1 },
    { prompt: 'Fotosentez hangi organelde gerçekleşir?', options: ['Mitokondri', 'Kloroplast', 'Ribozom', 'Lizozom'], answerIndex: 1 },
    { prompt: 'Hücre zarının yapısı nasıldır?', options: ['Tek katlı', 'Çift katlı fosfolipid', 'Protein tek katman', 'Selüloz'], answerIndex: 1 },
  ],
  'tyt-biy-canlilarin-siniflandirilmasi': [
    { prompt: 'Canlıların sınıflandırılmasında en büyük grup hangisidir?', options: ['Familya', 'Takım', 'Alem', 'Cins'], answerIndex: 2 },
    { prompt: 'Bakteriler hangi alemde sınıflandırılır?', options: ['Animalia', 'Plantae', 'Monera', 'Fungi'], answerIndex: 2 },
    { prompt: 'İki isimli adlandırma sistemini kim geliştirmiştir?', options: ['Darwin', 'Linnaeus', 'Lamarck', 'Pasteur'], answerIndex: 1 },
    { prompt: 'Omurgalılar hangi şubeye aittir?', options: ['Arthropoda', 'Chordata', 'Mollusca', 'Annelida'], answerIndex: 1 },
    { prompt: 'Mantarlar hangi gruba girer?', options: ['Bitki', 'Hayvan', 'Kendi alemi', 'Bakteri'], answerIndex: 2 },
  ],
};

const FALLBACK_QUESTIONS: QuizQuestion[] = [
  {
    prompt: 'Hangisi bir fonksiyondur?',
    options: [
      'Her x için iki değer döndüren',
      'Her x için tek değer döndüren',
      'Değer döndürmeyen',
      'Sadece bir x için tanımlanan',
    ],
    answerIndex: 1,
  },
  {
    prompt: 'Bir konunun ön koşulu tamamlanmadan o konuya geçilirse ne olur?',
    options: ['Zayıf kalınır', 'Her şey iyi gider', 'Konu kolaylaşır', 'Fark etmez'],
    answerIndex: 0,
  },
];

const QUALITIES = [
  { q: 0, label: 'Tamamen unuttum' },
  { q: 1, label: 'Zor hatırladım' },
  { q: 2, label: 'Kısmen hatırladım' },
  { q: 3, label: 'Hatırladım ama zorlandım' },
  { q: 4, label: 'İyi hatırladım' },
  { q: 5, label: 'Mükemmel hatırladım' },
];

// Yol Haritası (RoadmapView) ile birebir aynı ders listesi.
const STUDY_SUBJECTS: SubjectCategory[] = [
  'Matematik',
  'Geometri',
  'Edebiyat',
  'Tarih',
  'Coğrafya',
  'Fizik',
  'Kimya',
  'Biyoloji',
  'Din',
  'Felsefe',
];

const QUESTION_BANK_ALIASES: Record<string, string> = {
  'ayt-mat-turev': 'ayt-turev',
  'ayt-mat-integral': 'ayt-integral',
  'ayt-mat-polinomlar': 'ayt-polinomlar',
  'tyt-mat-fonksiyonlar': 'tyt-fonksiyonlar',
  'tyt-biy-canlilar-dunyasi': 'tyt-biy-canlilarin-siniflandirilmasi',
};

function enrichBankQuestions(items: QuizQuestion[]): QuizQuestion[] {
  return items.map((q) => ({
    ...q,
    socraticHint:
      q.socraticHint ?? getStaticDebriefHint(q.prompt, q.options[0] ?? '', '', q.explanation),
  }));
}

function getQuestionsForTopic(topicId: string): QuizQuestion[] {
  const canonicalId = resolveCanonicalTopicId(topicId);
  const directKey = QUESTION_BANK[topicId]
    ? topicId
    : QUESTION_BANK[canonicalId]
      ? canonicalId
      : QUESTION_BANK_ALIASES[canonicalId];
  if (directKey && QUESTION_BANK[directKey]) {
    return enrichBankQuestions(QUESTION_BANK[directKey]);
  }
  const parent = getParentTopic(canonicalId);
  if (parent) {
    const parentKey = QUESTION_BANK[parent.id]
      ? parent.id
      : QUESTION_BANK_ALIASES[parent.id];
    if (parentKey && QUESTION_BANK[parentKey]) {
      return enrichBankQuestions(QUESTION_BANK[parentKey]);
    }
  }
  const node = getTopicById(canonicalId);
  const generated = generateLocalMicroQuiz(canonicalId, node?.name).map((item) => ({
    prompt: item.question,
    options: item.options,
    answerIndex: item.correctIndex,
    explanation: item.explanation,
    socraticHint: item.socraticHint,
  }));
  return generated.length > 0 ? generated : FALLBACK_QUESTIONS;
}

function masteryMatrixData(): { tyt: TopicNode[]; ayt: TopicNode[] } {
  const tyt = getTopicsByLevel('TYT');
  const ayt = getTopicsByLevel('AYT');
  return { tyt, ayt };
}

/**
 * Builds a Duolingo-style learning path for a given main topic.
 * Returns nodes in topological order (prerequisites first) with their
 * depth level and the list of prerequisite topic IDs for edge drawing.
 */
function buildLearningPath(mainTopic: TopicNode): {
  nodes: TopicNode[];
  levels: number[];
} {
  const visited = new Set<string>();
  const ordered: TopicNode[] = [];
  const levels: number[] = [];

  function traverse(node: TopicNode, depth: number): void {
    if (visited.has(node.id)) {
      return;
    }
    visited.add(node.id);

    const prereqs = getPrerequisites(node.id);
    for (const prereq of prereqs) {
      traverse(prereq, depth + 1);
    }

    ordered.push(node);
    levels.push(depth);
  }

  traverse(mainTopic, 0);

  return { nodes: ordered, levels };
}

function computeDaysUntil(isoDate: string): number {
  const targetMs = new Date(isoDate).getTime();
  const todayMs = new Date().setHours(0, 0, 0, 0);
  return Math.ceil((targetMs - todayMs) / (24 * 60 * 60 * 1000));
}

export function StudyView({ onMascotState, onNavigate }: StudyViewProps): ReactElement {
  const [studyPanelMode, setStudyPanelMode] = useState<'none' | 'content' | 'homework'>('none');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('ayt-mat-turev');
  const [level, setLevel] = useState<ExamLevel>('AYT');
  const [selectedSubject, setSelectedSubject] = useState<SubjectCategory | null>(
    null,
  );
  const [showTopicSelector, setShowTopicSelector] = useState(false);
  const [selectedMainTopic, setSelectedMainTopic] = useState<TopicNode | null>(
    null,
  );
  const [selectedSubtopic, setSelectedSubtopic] = useState<TopicNode | null>(
    null,
  );
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [confidence, setConfidence] = useState<'low' | 'medium' | 'high' | null>(null);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [debriefHint, setDebriefHint] = useState<string | null>(null);
  const [isAiDebriefLoaded, setIsAiDebriefLoaded] = useState(false);
  const [isLoadingHint, setIsLoadingHint] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [isWrongBookQuiz, setIsWrongBookQuiz] = useState(false);
  const [lastWrongEntry, setLastWrongEntry] = useState<WrongBookEntry | null>(null);
  const [earnedOystersResult, setEarnedOystersResult] = useState<number>(0);
  const [phase, setPhase] = useState<'setup' | 'quiz' | 'result'>('setup');
  const [suggestedQuality, setSuggestedQuality] = useState(0);
  const [reviewResult, setReviewResult] = useState<{
    date: string;
    intervalDays: number;
    quality: number;
  } | null>(null);
  const [, setRefreshKey] = useState(0);

  const matrix = useMemo(() => masteryMatrixData(), []);
  const reviews = getAllReviews();
  const wrongBookEntries = getWrongBook();
  const solvedWrongTotal = getSolvedWrongCount();

  const activeTopic = getTopicById(selectedTopicId);
  const activeLevel = activeTopic?.level ?? level;

  const levelTopics = useMemo(
    () => getTopicsByLevel(level),
    [level],
  );

  const availableSubjects = useMemo(
    () => getSubjectsByLevel(level),
    [level],
  );

  const mainTopics = useMemo(() => {
    if (!selectedSubject) {
      return [];
    }
    return getTopLevelTopics(selectedSubject, level);
  }, [selectedSubject, level]);

  const subtopics = useMemo(() => {
    if (!selectedMainTopic) {
      return [];
    }
    return getSubtopics(selectedMainTopic.id);
  }, [selectedMainTopic]);

  const learningPath = useMemo(() => {
    if (!selectedMainTopic) {
      return null;
    }
    return buildLearningPath(selectedMainTopic);
  }, [selectedMainTopic]);

  const startQuiz = (topicId?: string, customQuestions?: QuizQuestion[], fromWrongBook = false): void => {
    const id = resolveCanonicalTopicId(topicId ?? selectedTopicId);
    onMascotState?.('focus');
    setSelectedTopicId(id);
    setQuestions(customQuestions ?? getQuestionsForTopic(id));
    setIsWrongBookQuiz(fromWrongBook);
    setCurrentIndex(0);
    setSelectedOption(null);
    setConfidence(null);
    setShowWhiteboard(false);
    setDebriefHint(null);
    setIsAiDebriefLoaded(false);
    setIsLoadingHint(false);
    setLastWrongEntry(null);
    setEarnedOystersResult(0);
    setCorrectCount(0);
    setReviewResult(null);
    setPhase('quiz');
  };

  const startAiMicroQuiz = async (topicId?: string): Promise<void> => {
    const id = resolveCanonicalTopicId(
      topicId ?? (selectedSubtopic?.id || selectedMainTopic?.id || selectedTopicId)
    );
    const node = getTopicById(id);
    const cacheKey = normalizeCacheKey(['micro_quiz_gen', id, node?.name]);
    const cachedRaw = await getCachedAiResponse(cacheKey);
    if (cachedRaw) {
      try {
        const parsed = JSON.parse(cachedRaw) as MicroQuizItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          startQuiz(
            id,
            parsed.map((item) => ({
              prompt: item.question,
              options: item.options,
              answerIndex: item.correctIndex,
              explanation: item.explanation,
              socraticHint: item.socraticHint,
            })),
            false
          );
          return;
        }
      } catch {
        // Proceed to fresh generation
      }
    }

    // Static question bank: real YKS-style questions at $0 cost and 0ms
    // latency. Only falls through to AI/local generation when the bank has
    // no coverage for this subject.
    const bankItems = getBankQuestions(node?.subject, node?.name, 5);
    if (bankItems.length >= 3) {
      startQuiz(
        id,
        bankItems.map((item) => ({
          prompt: item.question,
          options: item.options,
          answerIndex: item.correctIndex,
          explanation: item.explanation,
          socraticHint: item.socraticHint,
        })),
        false
      );
      return;
    }

    if (!consumeAiEnergy(1)) {
      const localItems = generateLocalMicroQuiz(id, node?.name).map((item) => ({
        prompt: item.question,
        options: item.options,
        answerIndex: item.correctIndex,
        explanation: item.explanation,
        socraticHint: item.socraticHint,
      }));
      startQuiz(id, localItems, false);
      return;
    }

    setIsGeneratingQuiz(true);
    try {
      const telemetry = buildStudentTelemetry(id);
      const res = await fetch('/api/debug-thinking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(await getAiAuthorizationHeader()),
        },
        body: JSON.stringify({
          mode: 'micro_quiz_gen',
          studentContext: {
            ...telemetry,
            subtopicTitle: node?.name || telemetry.subtopicTitle,
          },
        }),
      });
      const data = res.ok
        ? ((await res.json()) as { questions?: MicroQuizItem[] })
        : null;
      const hasAiItems = Array.isArray(data?.questions) && data.questions.length > 0;
      if (hasAiItems && data?.questions) {
        setCachedAiResponse(cacheKey, JSON.stringify(data.questions));
      }
      const items =
        hasAiItems && data?.questions
          ? data.questions
          : generateLocalMicroQuiz(id, node?.name);

      const converted: QuizQuestion[] = items.map((item) => ({
        prompt: item.question,
        options: item.options,
        answerIndex: item.correctIndex,
        explanation: item.explanation,
        socraticHint: item.socraticHint,
      }));
      startQuiz(id, converted, false);
    } catch {
      const fallback = generateLocalMicroQuiz(id, node?.name).map((item) => ({
        prompt: item.question,
        options: item.options,
        answerIndex: item.correctIndex,
        explanation: item.explanation,
        socraticHint: item.socraticHint,
      }));
      startQuiz(id, fallback, false);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const startWrongBookQuiz = (): void => {
    const entries = getWrongBook().slice(0, 6);
    if (entries.length === 0) return;
    const wbQuestions: QuizQuestion[] = entries.map((e) => ({
      prompt: e.q,
      options: e.options,
      answerIndex: e.answer,
      explanation: e.explain,
      wrongBookEntryId: e.id,
    }));
    startQuiz(entries[0].topicId, wbQuestions, true);
  };

  const askTeacherAboutWrongEntry = (entry: WrongBookEntry): void => {
    setPendingTeacherQuestion(entry);
    if (onNavigate) {
      onNavigate('ai-teacher');
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('archie:navigate', { detail: { view: 'ai-teacher' } })
      );
    }
  };

  const chooseTopic = (topicId: string): void => {
    const canonicalId = resolveCanonicalTopicId(topicId);
    const node = getTopicById(canonicalId);
    setSelectedTopicId(canonicalId);
    if (node) {
      setLevel(node.level);
    }
  };

  const selectOption = (index: number): void => {
    if (selectedOption !== null) {
      return;
    }
    setSelectedOption(index);
    const q = questions[currentIndex];
    const isCorrect = index === q.answerIndex;

    if (q.wrongBookEntryId) {
      markWrongEntryResolved(q.wrongBookEntryId, isCorrect);
    }

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      onMascotState?.('success');
    } else {
      onMascotState?.('warning');
      const userAnswer = q.options[index] || '';
      const correctAnswer = q.options[q.answerIndex] || '';

      // 1. Instant $0 Socratic hint (Build AI-1): prefer userAnswer-contextual static hint
      const instantHint = getStaticDebriefHint(
        q.prompt,
        userAnswer,
        correctAnswer,
        q.explanation || q.socraticHint
      );
      setDebriefHint(instantHint);
      setIsAiDebriefLoaded(false);

      // 2. Record into Wrong-Answer Notebook ("Yanlış Soru Defteri" - Build AI-4)
      const parent = getParentTopic(selectedTopicId);
      const topicNode = getTopicById(selectedTopicId);
      const recorded = recordWrongAnswer({
        topicId: parent?.id || selectedTopicId,
        topicTitle: parent?.name || topicNode?.name || 'Genel Konu',
        subject: topicNode?.subject || parent?.subject || 'Matematik',
        level: topicNode?.level || parent?.level || level,
        subtopic: parent && topicNode && parent.id !== topicNode.id ? topicNode.name : undefined,
        q: q.prompt,
        options: q.options,
        answer: q.answerIndex,
        chosenIndex: index,
        explain: q.explanation || instantHint,
      });
      setLastWrongEntry(recorded);
      setRefreshKey((v) => v + 1);
    }
  };

  const requestDeepDebrief = async (): Promise<void> => {
    if (selectedOption === null || isLoadingHint) return;
    const q = questions[currentIndex];
    const userAnswer = q.options[selectedOption] || '';
    const correctAnswer = q.options[q.answerIndex] || '';
    const cacheKey = normalizeCacheKey(['debrief', selectedTopicId, q.prompt, userAnswer]);
    const cached = await getCachedAiResponse(cacheKey);
    if (cached) {
      setDebriefHint(cached);
      setIsAiDebriefLoaded(true);
      return;
    }

    // Fuzzy-match a semantically similar past debrief ($0 cost)
    const semanticKey = `${q.prompt} ${userAnswer}`;
    const semanticHint = findSemanticCacheHit(semanticKey);
    if (semanticHint) {
      setDebriefHint(semanticHint);
      setIsAiDebriefLoaded(true);
      return;
    }

    if (!consumeAiEnergy(1)) {
      setDebriefHint((prev) =>
        `${prev ? prev + '\n\n' : ''}⚡ Günlük AI enerjin doldu! Pomodoro tamamlayarak (+5⚡) veya SM-2 tekrarı yaparak (+3⚡) enerji kazanabilirsin.`
      );
      setIsAiDebriefLoaded(true);
      return;
    }

    setIsLoadingHint(true);
    const telemetry = buildStudentTelemetry(selectedTopicId);
    fetch('/api/debug-thinking', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await getAiAuthorizationHeader()),
      },
      body: JSON.stringify({
        mode: 'debrief',
        questionText: q.prompt,
        userAnswer,
        correctAnswer,
        studentContext: telemetry,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { hint?: string } | null) => {
        if (data?.hint) {
          setDebriefHint(data.hint);
          setCachedAiResponse(cacheKey, data.hint);
          addToSemanticCache(semanticKey, data.hint);
          setIsAiDebriefLoaded(true);
        }
      })
      .catch(() => {
        // Keep the existing zero-cost Socratic hint on network error
      })
      .finally(() => {
        setIsLoadingHint(false);
      });
  };

  const nextQuestion = (): void => {
    if (currentIndex + 1 >= questions.length) {
      finishQuiz();
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setConfidence(null);
    setDebriefHint(null);
    setIsAiDebriefLoaded(false);
    setIsLoadingHint(false);
    setLastWrongEntry(null);
  };

  const finishQuiz = (): void => {
    const total = questions.length;
    const accuracy = Math.round((correctCount / total) * 100);
    recordAttempt(selectedTopicId, correctCount >= total / 2, accuracy);
    setSuggestedQuality(accuracyToQuality(accuracy));
    if (isWrongBookQuiz && correctCount > 0) {
      const oysters = awardWeakQuizOysters(correctCount, total);
      setEarnedOystersResult(oysters);
    }
    setRefreshKey((v) => v + 1);
    setPhase('result');
  };

  const submitQuality = (quality: number): void => {
    const result = recordReview(selectedTopicId, quality);
    setReviewResult({
      date: result.nextReviewDate,
      intervalDays: result.intervalDays,
      quality: result.quality,
    });
    onMascotState?.('success');
    setRefreshKey((v) => v + 1);
  };

  const handleSubjectClick = (subject: SubjectCategory): void => {
    setSelectedSubject(subject);
    setShowTopicSelector(true);
    setSelectedMainTopic(null);
    setSelectedSubtopic(null);
  };

  const handleMainTopicClick = (topic: TopicNode): void => {
    setSelectedMainTopic(topic);
    setSelectedSubtopic(null);
  };

  const handleSubtopicClick = (topic: TopicNode): void => {
    setSelectedSubtopic(topic);
    setSelectedTopicId(topic.id);
    setLevel(topic.level);
  };

  const startQuizFromTree = (): void => {
    const topicToQuiz = selectedSubtopic ?? selectedMainTopic;
    if (!topicToQuiz) {
      return;
    }
    startQuiz(topicToQuiz.id);
  };

  const renderSetup = (): ReactElement => (
    <div className="study-panel">
      <div className="study-panel-title">📚 Konu Seç ve Quiz&apos;e Başla</div>

      {selectedSubject && (
        <div className="study-subject-bubble-bar">
          <span className="study-subject-bubble-label">Seçilen Ders:</span>
          <span className="study-subject-bubble-selected">
            {CLASS_ICONS[selectedSubject]} {selectedSubject}
          </span>
          <button
            type="button"
            className="study-topic-select-btn"
            onClick={() => setShowTopicSelector(!showTopicSelector)}
          >
            {showTopicSelector ? '🔼 Gizle' : '🔽 Konuları Göster'}
          </button>
        </div>
      )}

      {selectedSubject && showTopicSelector && (
        <div className="study-topic-tree">
          <div className="study-topic-tree-title">
            {CLASS_ICONS[selectedSubject]} {selectedSubject} - Büyük Konular
          </div>
          <div className="study-main-topics-bubbles">
            {mainTopics.map((topic) => {
              const percent = getMasteryDisplayPercent(topic.id);
              const color = masteryColor(percent);
              const isSelected = selectedMainTopic?.id === topic.id;
              return (
                <button
                  key={topic.id}
                  type="button"
                  className={`study-main-topic-bubble ${isSelected ? 'selected' : ''}`}
                  style={
                    {
                      '--topic-color': color,
                    } as CSSProperties
                  }
                  onClick={() => handleMainTopicClick(topic)}
                >
                  <span className="study-main-topic-bubble-name">{topic.name}</span>
                  {topic.estimatedMinutes && (
                    <span className="study-main-topic-bubble-meta">
                      ⏱️ {topic.estimatedMinutes} dk
                    </span>
                  )}
                  <span
                    className="study-main-topic-bubble-mastery"
                    style={{ color, borderColor: color }}
                  >
                    {getMasteryLabel(percent)}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedMainTopic && (
            <div className="study-subtopic-section">
              <div className="study-subtopic-title">
                {selectedMainTopic.name} - Alt Başlıklar
              </div>
              <div className="study-subtopics-bubbles">
                {subtopics.length > 0 ? (
                  subtopics.map((sub) => {
                    const percent = getMasteryDisplayPercent(sub.id);
                    const color = masteryColor(percent);
                    const isSelected = selectedSubtopic?.id === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        className={`study-subtopic-bubble ${isSelected ? 'selected' : ''}`}
                        style={
                          {
                            '--subtopic-color': color,
                          } as CSSProperties
                        }
                        onClick={() => handleSubtopicClick(sub)}
                      >
                        <span className="study-subtopic-bubble-name">{sub.name}</span>
                        <span
                          className="study-subtopic-bubble-mastery"
                          style={{ color, borderColor: color }}
                        >
                          {getMasteryLabel(percent)}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="study-empty-subtopics">
                    Bu konunun alt başlığı bulunmamaktadır.
                  </div>
                )}
              </div>
            </div>
          )}

          {(selectedSubtopic || selectedMainTopic) && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
              <button
                type="button"
                className="study-start-btn"
                onClick={startQuizFromTree}
              >
                🎯{' '}
                {selectedSubtopic
                  ? `${selectedSubtopic.name} - Quiz'i Başlat`
                  : `${selectedMainTopic?.name} - Quiz'i Başlat`}
              </button>
              <button
                type="button"
                className="study-start-btn"
                disabled={isGeneratingQuiz}
                onClick={() => void startAiMicroQuiz()}
                style={{
                  background: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
                }}
              >
                {isGeneratingQuiz
                  ? '⏳ Mikro-Quiz Hazırlanıyor...'
                  : '✨ AI ile Alt Başlığa Özel 3 Soru Üret'}
              </button>
              <button
                type="button"
                className="study-start-btn"
                onClick={() =>
                  setStudyPanelMode((m) => (m === 'content' ? 'none' : 'content'))
                }
                style={{
                  background:
                    studyPanelMode === 'content'
                      ? 'linear-gradient(135deg, #0ea5e9, #6366f1)'
                      : undefined,
                }}
              >
                📖 Konu Anlatımı
              </button>
              <button
                type="button"
                className="study-start-btn"
                onClick={() =>
                  setStudyPanelMode((m) => (m === 'homework' ? 'none' : 'homework'))
                }
                style={{
                  background:
                    studyPanelMode === 'homework'
                      ? 'linear-gradient(135deg, #0ea5e9, #6366f1)'
                      : undefined,
                }}
              >
                📝 Ödev Alıştırması
              </button>
            </div>
          )}

          {(selectedSubtopic || selectedMainTopic) && studyPanelMode !== 'none' && (
            <StudyContentPanel
              mode={studyPanelMode}
              topic={selectedSubtopic ?? selectedMainTopic ?? undefined}
              onStartQuiz={(tid) => startQuiz(tid)}
            />
          )}
        </div>
      )}

      {selectedMainTopic && learningPath && (
        <div className="study-roadmap">
          <div className="study-roadmap-title">
            🗺️ {selectedMainTopic.name} - Yol Haritası
          </div>
          <div className="study-roadmap-subtitle">
            Konuyu öğrenmek için sırayla ilerle. Bağlantılar ön koşulları gösterir.
          </div>
          <div className="study-roadmap-graph">
            {renderRoadmap(learningPath)}
          </div>
        </div>
      )}

      {!selectedSubject && (
        <>
          <div className="study-topic-grid">
            {levelTopics.map((topic) => {
              const percent = getMasteryDisplayPercent(topic.id);
              const color = masteryColor(percent);
              return (
                <button
                  key={topic.id}
                  type="button"
                  className={`study-topic-card ${
                    selectedTopicId === topic.id ? 'selected' : ''
                  }`}
                  onClick={() => chooseTopic(topic.id)}
                >
                  <span className="study-topic-name">{topic.name}</span>
                  <span
                    className="study-topic-mastery"
                    style={{ color, borderColor: color }}
                  >
                    {getMasteryLabel(percent)}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="study-start-btn"
              onClick={() => startQuiz()}
            >
              🎯 Quiz&apos;i Başlat
            </button>
            <button
              type="button"
              className="study-start-btn"
              disabled={isGeneratingQuiz}
              onClick={() => void startAiMicroQuiz(selectedTopicId)}
              style={{
                background: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
              }}
            >
              {isGeneratingQuiz ? '⏳ Hazırlanıyor...' : '✨ Özel Mikro-Quiz Üret'}
            </button>
          </div>
        </>
      )}
    </div>
  );

  function renderRoadmap(path: { nodes: TopicNode[]; levels: number[] }): ReactElement {
    const { nodes, levels } = path;
    const maxLevel = Math.max(...levels, 0);

    const levelGroups: TopicNode[][] = [];
    for (let i = 0; i <= maxLevel; i++) {
      levelGroups.push([]);
    }
    nodes.forEach((node, idx) => {
      const lvl = levels[idx];
      levelGroups[lvl].push(node);
    });

    const nodePositions = new Map<string, { x: number; y: number }>();

    const completedCount = nodes.filter((n) => getMasteryDisplayPercent(n.id) >= 70).length;
    const totalCount = nodes.length;
    const completionPercent = Math.round((completedCount / totalCount) * 100);

    return (
      <div className="study-roadmap-container">
        <div className="study-roadmap-progress-header">
          <div className="study-roadmap-progress-bar">
            <div
              className="study-roadmap-progress-fill"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
          <div className="study-roadmap-progress-stats">
            <span className="study-roadmap-completed">
              {completedCount}/{totalCount} konu tamamlandı
            </span>
            <span className="study-roadmap-percent">{completionPercent}%</span>
          </div>
        </div>

        <div className="study-roadmap-wrapper">
          <svg
            className="study-roadmap-svg"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
          >
            {nodes.map((node, idx) => {
              const lvl = levels[idx];
              const group = levelGroups[lvl];
              const groupIdx = group.indexOf(node);
              const x = lvl * (100 / Math.max(maxLevel, 1));
              const y =
                group.length > 1
                  ? (groupIdx / (group.length - 1)) * 100
                  : 50;
              nodePositions.set(node.id, { x, y });
              return null;
            })}

            {nodes.map((node) => {
              const prereqs = getPrerequisites(node.id);
              return prereqs.map((prereq) => {
                const from = nodePositions.get(prereq.id);
                const to = nodePositions.get(node.id);
                if (!from || !to) {
                  return null;
                }
                const prereqPercent = getMasteryDisplayPercent(prereq.id);
                const isPrereqComplete = prereqPercent >= 70;
                return (
                  <line
                    key={`${prereq.id}-${node.id}`}
                    x1={`${from.x}%`}
                    y1={`${from.y}%`}
                    x2={`${to.x}%`}
                    y2={`${to.y}%`}
                    className={`study-roadmap-edge ${isPrereqComplete ? 'complete' : ''}`}
                  />
                );
              });
            })}
          </svg>

          <div className="study-roadmap-columns">
            {levelGroups.map((group, lvl) => (
              <div
                key={lvl}
                className="study-roadmap-column"
                style={
                  {
                    '--column-index': lvl,
                  } as CSSProperties
                }
              >
                <div className="study-roadmap-column-label">
                  {lvl === 0
                    ? 'Başlangıç'
                    : lvl === 1
                      ? 'Temel'
                      : lvl === 2
                        ? 'İleri'
                        : `Seviye ${lvl + 1}`}
                </div>
                {group.map((node) => {
                  const percent = getMasteryDisplayPercent(node.id);
                  const color = masteryColor(percent);
                  const isSolved = percent > 0;
                  const isMastered = percent >= 70;
                  const isSelected = selectedTopicId === node.id;
                  const prereqs = getPrerequisites(node.id);
                  const prereqsMet = prereqs.every((p) => getMasteryDisplayPercent(p.id) >= 70);
                  const isLocked = !isSolved && prereqs.length > 0 && !prereqsMet;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      className={`study-roadmap-node ${isSelected ? 'selected' : ''} ${
                        isMastered ? 'mastered' : ''
                      } ${isLocked ? 'locked' : ''}`}
                      style={
                        {
                          '--node-color': color,
                          '--node-text-color': isSolved ? 'var(--canvas)' : 'var(--text)',
                        } as CSSProperties
                      }
                      onClick={() => {
                        if (!isLocked) {
                          setSelectedTopicId(node.id);
                          setSelectedSubtopic(node);
                          setLevel(node.level);
                        }
                      }}
                      disabled={isLocked}
                      title={
                        isLocked
                          ? `Ön koşul tamamlanmalı: ${prereqs.map((p) => p.name).join(', ')}`
                          : ''
                      }
                    >
                      <div className="study-roadmap-node-icon">
                        {isMastered ? '✓' : isSolved ? `${percent}%` : isLocked ? '🔒' : '○'}
                      </div>
                      <span className="study-roadmap-node-name">{node.name}</span>
                      {isMastered && <span className="study-roadmap-node-badge">Mast. oldu</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const renderQuiz = (): ReactElement => {
    const question = questions[currentIndex];
    const isWrong = selectedOption !== null && selectedOption !== question.answerIndex;

    return (
      <div className="study-panel">
        <div className="study-progress-row">
          <div className="study-progress">
            <span className="study-progress-text">
              Soru {currentIndex + 1} / {questions.length}
              {isWrongBookQuiz ? ' • 📕 Yanlış Defteri Tekrarı' : ''}
            </span>
            <div className="study-progress-bar">
              <div
                className="study-progress-fill"
                style={{
                  width: `${((currentIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            className={`study-whiteboard-toggle-btn ${showWhiteboard ? 'active' : ''}`}
            onClick={() => setShowWhiteboard(!showWhiteboard)}
          >
            ✏️ {showWhiteboard ? 'Tahtayı Kapat' : 'Karalama Tahtası'}
          </button>
        </div>

        {showWhiteboard && (
          <div className="study-whiteboard-drawer">
            <div className="whiteboard-drawer-header">
              <span>📝 Karalama ve Çözüm Alanı</span>
              <button
                type="button"
                className="whiteboard-close-btn"
                onClick={() => setShowWhiteboard(false)}
              >
                ✕
              </button>
            </div>
            <div style={{ height: '320px', position: 'relative' }}>
              <Whiteboard compact />
            </div>
          </div>
        )}

        <div className="study-question">{question.prompt}</div>

        <div className="study-confidence-box">
          <span className="confidence-title">🧠 Cevaplamadan önce kendine güvenin:</span>
          <div className="confidence-buttons">
            {(['low', 'medium', 'high'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`confidence-btn ${confidence === lvl ? 'selected' : ''}`}
                onClick={() => setConfidence(lvl)}
              >
                {lvl === 'low'
                  ? '🌱 Düşük Güven'
                  : lvl === 'medium'
                    ? '⚡ Orta Güven'
                    : '🔥 Yüksek Güven'}
              </button>
            ))}
          </div>
        </div>

        <div className="study-options">
          {question.options.map((option, index) => {
            let className = 'study-option';
            if (selectedOption !== null) {
              if (index === question.answerIndex) {
                className += ' correct';
              } else if (index === selectedOption) {
                className += ' wrong';
              } else {
                className += ' dimmed';
              }
            }
            return (
              <button
                key={option}
                type="button"
                className={className}
                onClick={() => selectOption(index)}
                disabled={selectedOption !== null}
              >
                {option}
              </button>
            );
          })}
        </div>

        {/* Socratic Debrief Guidance (Zero-Cost First + On-Demand Deep AI + Wrong-Book Handoff) */}
        {isWrong && (
          <div className="study-debrief-card">
            <div className="study-debrief-header">
              <ArchieMascot state="focus" size={36} />
              <strong>Archie Sokratik Hata Ayıklama</strong>
              <span
                style={{
                  marginLeft: 'auto',
                  fontSize: '11px',
                  color: '#38bdf8',
                  background: 'rgba(56, 189, 248, 0.12)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {isAiDebriefLoaded ? '✨ Derin Sokratik Analiz' : '⚡ Anlık Sokratik İpucu'}
              </span>
            </div>
            {isLoadingHint ? (
              <p className="study-debrief-loading">Archie kavramsal ipucunu derinleştiriyor...</p>
            ) : (
              <p className="study-debrief-hint">{debriefHint}</p>
            )}
            <div
              style={{
                display: 'flex',
                gap: '8px',
                flexWrap: 'wrap',
                marginTop: '10px',
              }}
            >
              {!isAiDebriefLoaded && (
                <button
                  type="button"
                  onClick={requestDeepDebrief}
                  disabled={isLoadingHint}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid rgba(56, 189, 248, 0.4)',
                    background: 'rgba(15, 23, 42, 0.7)',
                    color: '#38bdf8',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  🧠 Derin Sokratik Analiz İste (AI)
                </button>
              )}
              {lastWrongEntry && (
                <button
                  type="button"
                  onClick={() => askTeacherAboutWrongEntry(lastWrongEntry)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid rgba(74, 222, 128, 0.4)',
                    background: 'rgba(20, 83, 45, 0.35)',
                    color: '#4ade80',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  🧑‍🏫 AI Öğretmen&apos;de Adım Adım Çöz
                </button>
              )}
            </div>
          </div>
        )}

        {activeTopic && (
          <div className="study-topic-context">
            {activeTopic.subject} • {activeTopic.name}
          </div>
        )}

        {selectedOption !== null && (
          <button
            type="button"
            className="study-next-btn"
            onClick={nextQuestion}
          >
            {currentIndex + 1 >= questions.length
              ? '🏁 Sonucu Gör'
              : '▶️ Sonraki Soru'}
          </button>
        )}
      </div>
    );
  };

  const renderResult = (): ReactElement => {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    const topicName = activeTopic ? activeTopic.name : selectedTopicId;

    return (
      <div className="study-panel study-result">
        <div className="study-result-icon">
          {accuracy >= 70 ? '🏆' : accuracy >= 40 ? '👍' : '📚'}
        </div>
        <h3 className="study-result-title">
          {accuracy >= 70
            ? 'Harikasın!'
            : accuracy >= 40
              ? 'İyi gidiyor!'
              : 'Tekrar etmelisin!'}
        </h3>
        <p className="study-result-text">
          {topicName} konusunda {correctCount}/{questions.length} doğru yaptın
          ({accuracy}%).
        </p>

        {earnedOystersResult > 0 && (
          <div
            className="study-review-badge"
            style={{ marginBottom: '12px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399' }}
          >
            🪸 Yanlış Soru Defteri tekrarından +{earnedOystersResult} İstiridye kazandın!
          </div>
        )}

        {reviewResult ? (
          <div className="study-review-summary">
            <div className="study-review-badge">📅 SM-2 Tekrar Planı</div>
            <p className="study-review-date">
              Bu konuyu <strong>{formatReviewDate(reviewResult.date)}</strong>{' '}
              tarihinde tekrar etmelisin.
            </p>
            <p className="study-review-meta">
              Kalite: {reviewResult.quality}/5 • Aralık:{' '}
              {reviewResult.intervalDays} gün • ⚡ +3 AI Enerjisi Yüklendi!
            </p>
          </div>
        ) : (
          <>
            <div className="quality-label">
              Bu konuyu ne kadar iyi hatırladığını değerlendir (SM-2 kalite,
              önerilen: {suggestedQuality}):
            </div>
            <div className="quality-options">
              {QUALITIES.map(({ q, label }) => (
                <button
                  key={q}
                  type="button"
                  className={`quality-option ${
                    q === suggestedQuality ? 'suggested' : ''
                  }`}
                  onClick={() => submitQuality(q)}
                >
                  <span className="quality-value">{q}</span>
                  <span className="quality-label">{label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          className="study-start-btn"
          onClick={() => startQuiz(selectedTopicId)}
        >
          🔄 Tekrar Çöz
        </button>
        <button
          type="button"
          className="study-new-btn"
          onClick={() => {
            setPhase('setup');
            setSelectedSubject(null);
            setShowTopicSelector(false);
            setSelectedMainTopic(null);
            setSelectedSubtopic(null);
          }}
        >
          Konu Seç
        </button>
      </div>
    );
  };

  const renderWrongBook = (): ReactElement => (
    <div className="study-panel" style={{ marginBottom: '16px' }}>
      <div
        className="study-panel-title"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <span>📕 Yanlış Soru Defteri ({wrongBookEntries.length})</span>
        {solvedWrongTotal > 0 && (
          <span style={{ fontSize: '12px', color: '#4ade80' }}>
            ✅ {solvedWrongTotal} Mezun Soru
          </span>
        )}
      </div>
      {wrongBookEntries.length === 0 ? (
        <p className="study-empty">
          Henüz yanlış defterinde kayıt yok. Quizlerde yanlış yaptığın sorular 3-7-15 gün aralıklı
          tekrar ve Sokratik koçluk için buraya eklenir.
        </p>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="study-start-btn"
              onClick={startWrongBookQuiz}
              style={{ padding: '7px 12px', fontSize: '12px' }}
            >
              🔄 Yanlışları Tekrar Çöz ({Math.min(6, wrongBookEntries.length)})
            </button>
          </div>
          <div className="study-scheduler-list">
            {wrongBookEntries.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="study-scheduler-item"
                style={{ flexDirection: 'column', alignItems: 'stretch', gap: '6px' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span className="study-scheduler-name" style={{ fontSize: '12px' }}>
                    {entry.subject} • {entry.topicTitle}
                  </span>
                  <span style={{ fontSize: '11px', color: '#f59e0b' }}>
                    {fragileLabel(entry)}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                  {entry.q.length > 90 ? `${entry.q.slice(0, 90)}...` : entry.q}
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '2px',
                  }}
                >
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                    {wrongDueLabel(entry)}
                  </span>
                  <button
                    type="button"
                    onClick={() => askTeacherAboutWrongEntry(entry)}
                    style={{
                      padding: '4px 9px',
                      borderRadius: '6px',
                      border: '1px solid rgba(0, 216, 246, 0.4)',
                      background: 'rgba(0, 216, 246, 0.12)',
                      color: '#00D8F6',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    🧑‍🏫 Öğretmene Sor
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  const renderScheduler = (): ReactElement => (
    <div className="study-panel">
      <div className="study-panel-title">📅 Yaklaşan Tekrarlar (SM-2)</div>
      {reviews.length === 0 ? (
        <p className="study-empty">
          Henüz tekrar planın yok. Bir quiz çözüp kalite derecelendirmesi yap,
          SM-2 sana tam tekrar tarihini söylesin.
        </p>
      ) : (
        <div className="study-scheduler-list">
          {reviews
            .slice()
            .sort(
              (a, b) =>
                new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime(),
            )
            .map((card) => {
              const node = getTopicById(card.topicId);
              const days = computeDaysUntil(card.dueDate);
              const dueLabel =
                days <= 0
                  ? 'Bugün!'
                  : days === 1
                    ? 'Yarın'
                    : `${days} gün sonra`;
              return (
                <div key={card.topicId} className="study-scheduler-item">
                  <div className="study-scheduler-info">
                    <span className="study-scheduler-name">
                      {node ? node.name : card.topicId}
                    </span>
                    <span className="study-scheduler-date">
                      {formatReviewDate(card.dueDate)}
                    </span>
                  </div>
                  <span
                    className={`study-scheduler-badge ${
                      days <= 1 ? 'due' : ''
                    }`}
                  >
                    {dueLabel}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );

  const renderMatrix = (): ReactElement => (
    <div className="study-panel">
      <div className="study-panel-title">🗺️ Konu Ustalık Matrisi</div>
      <div className="mastery-legend">
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#ff5864' }} />
          0-39% Zayıf
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#ffc800' }} />
          40-69% Gelişiyor
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#4ade80' }} />
          70-100% Güçlü
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: '#1f3a5f' }} />
          Çözülmedi
        </span>
      </div>
      {(['TYT', 'AYT'] as ExamLevel[]).map((lv) => (
        <div key={lv} className="mastery-section">
          <div className="mastery-section-title">{lv} Konuları</div>
          <div className="mastery-row">
            {matrix[lv === 'TYT' ? 'tyt' : 'ayt'].map((node) => {
              const percent = getMasteryDisplayPercent(node.id);
              const isSolved = percent > 0;
              const color = isSolved ? masteryColor(percent) : '#1f3a5f';
              const textColor = isSolved ? 'var(--canvas)' : '#f8fafc';
              return (
                <button
                  key={node.id}
                  type="button"
                  className="mastery-cell"
                  style={{ background: color, color: textColor }}
                  title={`${node.name}: ${isSolved ? `${percent}%` : 'Çözülmedi'}`}
                  onClick={() => {
                    chooseTopic(node.id);
                    setPhase('setup');
                    setSelectedSubject(null);
                    setShowTopicSelector(false);
                    setSelectedMainTopic(null);
                    setSelectedSubtopic(null);
                  }}
                >
                  <span className="mastery-cell-name">{node.name}</span>
                  <span className="mastery-cell-pct">
                    {isSolved ? `${percent}%` : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const renderSubjectBubbles = (): ReactElement => (
    <div className="study-subject-sidebar">
      <div className="study-subject-sidebar-title">📖 Dersler</div>
      <div className="study-subject-bubbles">
        {STUDY_SUBJECTS.map((subject) => {
          const isSelected = selectedSubject === subject;
          const hasTopics = availableSubjects.includes(subject);
          return (
            <button
              key={subject}
              type="button"
              className={`study-subject-bubble ${isSelected ? 'selected' : ''}`}
              onClick={() => handleSubjectClick(subject)}
              disabled={!hasTopics}
            >
              <span className="study-subject-bubble-icon">
                {CLASS_ICONS[subject]}
              </span>
              <span className="study-subject-bubble-name">{subject}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="study-view">
      <div className="study-level-bar">
        <div className="study-level-tabs">
          {(['TYT', 'AYT'] as ExamLevel[]).map((lv) => (
            <button
              key={lv}
              type="button"
              className={`study-level-tab ${level === lv ? 'active' : ''}`}
              onClick={() => {
                setLevel(lv);
                setSelectedSubject(null);
                setShowTopicSelector(false);
                setSelectedMainTopic(null);
                setSelectedSubtopic(null);
                setPhase('setup');
              }}
            >
              {lv}
            </button>
          ))}
        </div>
        <div className="study-active-topic">
          Aktif konu: {activeTopic ? `${activeTopic.subject} • ${activeTopic.name} (${activeLevel})` : '—'}
        </div>
      </div>

      <div className="study-view-grid">
        <div className="study-view-main">
          <div className="study-view-header">
            <h2>Çalışma & Tekrar</h2>
            <span className="study-view-sub">
              {selectedSubject
                ? `${selectedSubject} dersine göre konular gösteriliyor`
                : 'Bir ders seçin veya yol haritasından konu seçin'}
            </span>
          </div>
          {phase === 'setup' && renderSetup()}
          {phase === 'quiz' && renderQuiz()}
          {phase === 'result' && renderResult()}
        </div>

        <div className="study-view-subjects">
          {renderSubjectBubbles()}
        </div>

        <div className="study-view-side">
          {renderWrongBook()}
          {renderScheduler()}
          {renderMatrix()}
        </div>
      </div>
    </div>
  );
}


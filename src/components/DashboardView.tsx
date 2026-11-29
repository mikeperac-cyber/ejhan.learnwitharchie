import { useMemo, useState, useEffect, type ReactElement } from 'react';
import type { User } from '@supabase/supabase-js';
import { ArchieMascot } from './ArchieMascot';
import { getDueCards } from '../lib/sm2Engine';
import { getAllReviews, getAttempts } from '../lib/studyStore';
import { getStreak, getPlannerStats } from '../lib/plannerStore';
import { findWeakTopics } from '../lib/dagEngine';
import { getTopicById } from '../data/curriculum';
import type { MascotState, UserHistory } from '../types';

interface DashboardViewProps {
  user: User;
  onNavigate: (view: 'study' | 'roadmap' | 'planner' | 'exam' | 'ecosystem' | 'shop') => void;
  onMascotState?: (state: MascotState) => void;
}

interface DailyGoal {
  id: string;
  text: string;
  target: number;
  current: number;
  unit: string;
  completed: boolean;
}

const DEFAULT_GOALS: DailyGoal[] = [
  { id: 'g1', text: 'Günde 2 Pomodoro Odaklan', target: 2, current: 0, unit: 'oturum', completed: false },
  { id: 'g2', text: '15 Soru Çöz ve Tekrar Et', target: 15, current: 0, unit: 'soru', completed: false },
  { id: 'g3', text: 'SM-2 Tekrar Kuyruğunu Temizle', target: 1, current: 0, unit: 'tekrar', completed: false },
];

export function DashboardView({ user, onNavigate, onMascotState }: DashboardViewProps): ReactElement {
  const [goals, setGoals] = useState<DailyGoal[]>(() => {
    try {
      const saved = localStorage.getItem('archie.daily_goals');
      return saved ? (JSON.parse(saved) as DailyGoal[]) : DEFAULT_GOALS;
    } catch {
      return DEFAULT_GOALS;
    }
  });

  const [countdown, setCountdown] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });

  // YKS Countdown to June 2027 (or nearest June second Saturday)
  useEffect(() => {
    const calculateCountdown = () => {
      const now = new Date();
      let targetYear = now.getFullYear();
      // YKS is typically mid-June
      let examDate = new Date(targetYear, 5, 20, 10, 15, 0);
      if (now.getTime() > examDate.getTime()) {
        examDate = new Date(targetYear + 1, 5, 20, 10, 15, 0);
      }
      const diff = examDate.getTime() - now.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / 1000 / 60) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      setCountdown({ days, hours, mins, secs });
    };

    calculateCountdown();
    const interval = setInterval(calculateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  const streak = useMemo(() => getStreak(), []);
  const plannerStats = useMemo(() => getPlannerStats(), []);
  const dueReviews = useMemo(() => getDueCards(getAllReviews()), []);

  const attempts = useMemo(() => getAttempts(), []);
  const history: UserHistory = useMemo(() => ({
    attempts: attempts.map(a => ({
      topicId: a.topicId,
      timestamp: a.timestamp,
      correct: a.correct,
      accuracy: a.accuracy,
      masteryBefore: 0.2,
      masteryAfter: 0.5,
    })),
    sessions: [],
  }), [attempts]);

  const weakTopics = useMemo(() => findWeakTopics(history), [history]);
  const primaryWeakTopic = weakTopics[0] ?? null;

  const toggleGoal = (id: string) => {
    setGoals(prev => {
      const next = prev.map(g => (g.id === id ? { ...g, completed: !g.completed } : g));
      try {
        localStorage.setItem('archie.daily_goals', JSON.stringify(next));
      } catch {
        // ignore
      }
      if (next.every(g => g.completed)) {
        onMascotState?.('success');
      }
      return next;
    });
  };

  const correctAttempts = attempts.filter(a => a.correct).length;
  const totalCorrectQuestions = Math.round(correctAttempts * 4.2);
  const xp = totalCorrectQuestions * 15 + plannerStats.completed * 25 + streak * 50;

  return (
    <div className="dashboard-container">
      {/* Top Banner with Countdown & Archie */}
      <div className="dash-hero">
        <div className="dash-hero-info">
          <div className="dash-badge">🚀 YKS Hazırlık Yolculuğu</div>
          <h2 className="dash-hero-title">
            Hoş geldin, <span className="dash-name">{user.email?.split('@')[0] ?? 'Öğrenci'}</span>!
          </h2>
          <p className="dash-hero-subtitle">
            Her gün tamamlanan küçük hedefler, büyük üniversite kapılarını aralar. Bugünün rotası hazır!
          </p>
          <div className="dash-quick-actions">
            <button
              type="button"
              className="dash-primary-btn"
              onClick={() => onNavigate('study')}
            >
              🎯 Bugünün Çalışmasına Başla
            </button>
            <button
              type="button"
              className="dash-secondary-btn"
              onClick={() => onNavigate('roadmap')}
            >
              🗺️ Yol Haritası
            </button>
          </div>
        </div>

        <div className="dash-countdown-card">
          <span className="dash-countdown-label">⏳ YKS Geri Sayım</span>
          <div className="dash-countdown-grid">
            <div className="dash-time-box">
              <span className="dash-time-num">{countdown.days}</span>
              <span className="dash-time-unit">Gün</span>
            </div>
            <div className="dash-time-box">
              <span className="dash-time-num">{countdown.hours}</span>
              <span className="dash-time-unit">Saat</span>
            </div>
            <div className="dash-time-box">
              <span className="dash-time-num">{countdown.mins}</span>
              <span className="dash-time-unit">Dk</span>
            </div>
            <div className="dash-time-box">
              <span className="dash-time-num">{countdown.secs}</span>
              <span className="dash-time-unit">Sn</span>
            </div>
          </div>
          <div className="dash-mascot-corner">
            <ArchieMascot state="focus" size={72} />
          </div>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="dash-stats-grid">
        <div className="dash-stat-card">
          <div className="dash-stat-icon">🔥</div>
          <div className="dash-stat-body">
            <span className="dash-stat-val">{streak} Gün</span>
            <span className="dash-stat-lbl">Çalışma Serisi</span>
          </div>
        </div>

        <div className="dash-stat-card">
          <div className="dash-stat-icon">⚡</div>
          <div className="dash-stat-body">
            <span className="dash-stat-val">{xp} XP</span>
            <span className="dash-stat-lbl">Kazanılan Puan</span>
          </div>
        </div>

        <div className="dash-stat-card">
          <div className="dash-stat-icon">📅</div>
          <div className="dash-stat-body">
            <span className="dash-stat-val">
              {plannerStats.completed}/{plannerStats.total}
            </span>
            <span className="dash-stat-lbl">Bugünkü Görevler</span>
          </div>
        </div>

        <div className="dash-stat-card">
          <div className="dash-stat-icon">🔁</div>
          <div className="dash-stat-body">
            <span className="dash-stat-val">{dueReviews.length} Konu</span>
            <span className="dash-stat-lbl">SM-2 Tekrarı Bekliyor</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Goals + Recommendations */}
      <div className="dash-sections-grid">
        {/* Left: Daily Goals */}
        <div className="dash-card">
          <div className="dash-card-header">
            <h3>🎯 Günlük Mini Hedefler</h3>
            <span className="dash-card-badge">
              {goals.filter(g => g.completed).length}/{goals.length} Tamam
            </span>
          </div>
          <p className="dash-card-desc">Bilişsel tükenmişliği önleyen, her gün yapılabilir mikro hedefler.</p>

          <div className="dash-goals-list">
            {goals.map(goal => (
              <label key={goal.id} className={`dash-goal-item ${goal.completed ? 'done' : ''}`}>
                <input
                  type="checkbox"
                  checked={goal.completed}
                  onChange={() => toggleGoal(goal.id)}
                />
                <span className="dash-goal-text">{goal.text}</span>
                <span className="dash-goal-tag">{goal.completed ? 'Tamamlandı ✨' : 'Bekliyor'}</span>
              </label>
            ))}
          </div>

          <div className="dash-card-footer">
            <button
              type="button"
              className="dash-link-btn"
              onClick={() => onNavigate('planner')}
            >
              📅 Haftalık Planlayıcıya Git →
            </button>
          </div>
        </div>

        {/* Right: Smart Recommendations & Weakness Detector */}
        <div className="dash-card">
          <div className="dash-card-header">
            <h3>🧠 Akıllı Öğrenme Radar Tavsiyesi</h3>
            <span className="dash-card-badge-ai">Archie AI</span>
          </div>
          <p className="dash-card-desc">
            DAG Müfredat Motoru ve Bayes Bilgi İzleme (BKT) verilerinize göre önerilen aksiyonlar:
          </p>

          <div className="dash-recommendations">
            {primaryWeakTopic ? (
              <div className="dash-rec-item alert">
                <span className="dash-rec-icon">⚠️</span>
                <div className="dash-rec-content">
                  <strong>Ön Koşul Eksikliği: {primaryWeakTopic.name}</strong>
                  <p>
                    {primaryWeakTopic.subject} dersinde quiz başarı oranı düşük seyrediyor. Üst konulara geçmeden önce bu
                    temel konuyu pekiştirmen önerilir.
                  </p>
                  <button
                    type="button"
                    className="dash-rec-btn"
                    onClick={() => onNavigate('study')}
                  >
                    Hemen Pekiştir
                  </button>
                </div>
              </div>
            ) : (
              <div className="dash-rec-item success">
                <span className="dash-rec-icon">✅</span>
                <div className="dash-rec-content">
                  <strong>Ön Koşul Zincirleri Sağlam!</strong>
                  <p>Kritik bir temel eksikliği saptanmadı. Yol haritasındaki yeni konulara güvenle adım atabilirsin.</p>
                </div>
              </div>
            )}

            {dueReviews.length > 0 && (
              <div className="dash-rec-item info">
                <span className="dash-rec-icon">📅</span>
                <div className="dash-rec-content">
                  <strong>SM-2 Aralıklı Tekrar Vakti Geldi</strong>
                  <p>
                    Hafızanın unutma eğrisine göre{' '}
                    <strong>{getTopicById(dueReviews[0].topicId)?.name ?? dueReviews[0].topicId}</strong> konusunu bugün
                    tekrar etmelisin.
                  </p>
                  <button
                    type="button"
                    className="dash-rec-btn"
                    onClick={() => onNavigate('study')}
                  >
                    Tekrar Quiz&apos;ini Başlat
                  </button>
                </div>
              </div>
            )}

            <div className="dash-rec-item neutral">
              <span className="dash-rec-icon">🐠</span>
              <div className="dash-rec-content">
                <strong>Biyo-Bilişsel Ekosistem Uyarısı</strong>
                <p>Akvaryumundaki canlıların formunu korumak için bugün en az 1 Pomodoro odak oturumu tamamla.</p>
                <button
                  type="button"
                  className="dash-rec-btn"
                  onClick={() => onNavigate('ecosystem')}
                >
                  Akvaryumu Görüntüle
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

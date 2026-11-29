import { useEffect, useRef, useMemo, useState, type ReactElement } from 'react';
import type { User } from '@supabase/supabase-js';
import { Chart, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';
import {
  getAllAccuracies,
  getAttempts,
  getAllReviews,
  getMasteryDisplayPercent,
} from '../lib/studyStore';
import { getStreak } from '../lib/plannerStore';
import { calculatePercentile } from '../lib/osymScoreEngine';
import { getTopicById } from '../data/curriculum';
import { ArchieMascot } from './ArchieMascot';
import type { SubjectCategory } from '../types';

Chart.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

interface ProfileViewProps {
  user: User;
}

interface Badge {
  id: string;
  name: string;
  icon: string;
  desc: string;
  unlocked: boolean;
}

export function ProfileView({ user }: ProfileViewProps): ReactElement {
  const radarCanvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const handleStatsUpdated = (): void => {
      setRefreshTick((v) => v + 1);
    };
    window.addEventListener('archie:stats-updated', handleStatsUpdated);
    return () => {
      window.removeEventListener('archie:stats-updated', handleStatsUpdated);
    };
  }, []);

  const streak = useMemo(() => {
    void refreshTick;
    return getStreak();
  }, [refreshTick]);
  const attempts = useMemo(() => {
    void refreshTick;
    return getAttempts();
  }, [refreshTick]);
  const reviews = useMemo(() => {
    void refreshTick;
    return getAllReviews();
  }, [refreshTick]);
  const accuracies = useMemo(() => {
    void refreshTick;
    return getAllAccuracies();
  }, [refreshTick]);

  // Compute subject mastery for radar using O(1) curriculum topic lookup + BKT/accuracy blend
  const subjectScores = useMemo(() => {
    const subjects: SubjectCategory[] = [
      'Matematik',
      'Geometri',
      'Fizik',
      'Kimya',
      'Biyoloji',
      'Edebiyat',
      'Tarih',
      'Coğrafya',
    ];

    const scores = subjects.map((subj) => {
      let totalAcc = 0;
      let count = 0;
      Object.entries(accuracies).forEach(([topicId, acc]) => {
        const topic = getTopicById(topicId);
        if (topic?.subject === subj && acc.total > 0) {
          const avgAccuracy =
            typeof acc.accuracySum === 'number'
              ? acc.accuracySum / acc.total
              : (acc.correct / acc.total) * 100;
          const bktBlended = getMasteryDisplayPercent(topicId);
          totalAcc += Math.round((avgAccuracy + bktBlended) / 2);
          count++;
        }
      });
      // Deterministic BKT prior baseline (20%) when no attempts recorded yet
      return count > 0 ? Math.min(100, Math.round(totalAcc / count)) : 20;
    });

    return { subjects, scores };
  }, [accuracies]);

  // Setup Chart.js Radar
  useEffect(() => {
    if (!radarCanvasRef.current) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = radarCanvasRef.current.getContext('2d');
    if (!ctx) return;

    chartInstanceRef.current = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: subjectScores.subjects,
        datasets: [
          {
            label: 'Mevcut Bilişsel Hazırbulunuşluk (%)',
            data: subjectScores.scores,
            backgroundColor: 'rgba(0, 216, 246, 0.25)',
            borderColor: '#00D8F6',
            borderWidth: 2,
            pointBackgroundColor: '#00D8F6',
            pointBorderColor: '#ffffff',
            pointHoverBackgroundColor: '#ffffff',
            pointHoverBorderColor: '#00D8F6',
          },
          {
            label: 'YKS Hedef Bandı (%)',
            data: [85, 80, 75, 75, 80, 85, 85, 80],
            backgroundColor: 'rgba(74, 222, 128, 0.1)',
            borderColor: '#4ADE80',
            borderDash: [4, 4],
            borderWidth: 1.5,
            pointRadius: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            angleLines: { color: 'rgba(148, 163, 184, 0.2)' },
            grid: { color: 'rgba(148, 163, 184, 0.15)' },
            pointLabels: {
              color: '#F8FAFC',
              font: { size: 12, weight: 'bold' },
            },
            ticks: {
              display: false,
              stepSize: 20,
            },
            suggestedMin: 0,
            suggestedMax: 100,
          },
        },
        plugins: {
          legend: {
            labels: { color: '#94A3B8', font: { size: 11 } },
          },
        },
      },
    });

    return () => {
      chartInstanceRef.current?.destroy();
    };
  }, [subjectScores]);

  const badges: Badge[] = useMemo(() => [
    {
      id: 'b1',
      name: 'İlk Adım',
      icon: '🌱',
      desc: 'Platformda ilk quizini tamamladın.',
      unlocked: attempts.length > 0,
    },
    {
      id: 'b2',
      name: 'Hafıza Şampiyonu',
      icon: '🧠',
      desc: 'SM-2 tekrar kartını 3 kez başarıyla gözden geçirdin.',
      unlocked: reviews.length >= 3,
    },
    {
      id: 'b3',
      name: 'Zinciri Kırma',
      icon: '🔥',
      desc: '3 gün boyunca aralıksız çalışma serisini sürdürdün.',
      unlocked: streak >= 3,
    },
    {
      id: 'b4',
      name: 'Sokratik Zihin',
      icon: '🏛️',
      desc: 'Düşünceni Hata Ayıkla modunda yönlendirici ipucu aldın.',
      unlocked: attempts.some(a => !a.correct),
    },
    {
      id: 'b5',
      name: 'Okyanus Koruyucusu',
      icon: '🐠',
      desc: 'Ekosistemde canlıları formda tutmayı başardın.',
      unlocked: true,
    },
  ], [attempts, reviews, streak]);

  const averageAccuracy = attempts.length > 0
    ? Math.round(attempts.reduce((sum, a) => sum + a.accuracy, 0) / attempts.length)
    : 0;

  const predictedPercentile = calculatePercentile((averageAccuracy - 50) / 15);

  return (
    <div className="profile-view-container">
      {/* User Header */}
      <div className="profile-header-card">
        <div className="profile-avatar-wrap">
          <div className="profile-avatar-circle">
            {user.email?.charAt(0).toUpperCase()}
          </div>
        </div>
        <div className="profile-header-info">
          <h2>{user.email}</h2>
          <span className="profile-tier-badge">Premium YKS Öğrencisi · 12. Sınıf & Mezun</span>
          <p className="profile-meta-text">
            Biyo-Bilişsel Seviye: <strong>Seviye 4 Kâşif</strong> · Tahmini Türkiye Dilimi:{' '}
            <strong style={{ color: '#00D8F6' }}>%{predictedPercentile.toFixed(1)}</strong>
          </p>
        </div>
        <div className="profile-mascot-badge">
          <ArchieMascot state="success" size={90} />
        </div>
      </div>

      <div className="profile-grid">
        {/* Metacognitive Radar */}
        <div className="profile-radar-card">
          <div className="profile-card-title">
            <h3>📊 Metabilişsel Öğrenme Radarı</h3>
            <span className="radar-tag">BKT Motoru Destekli</span>
          </div>
          <p className="profile-card-sub">
            6 temel ders ekseninde gerçek hazırbulunuşluk seviyeniz ile hedef YKS bandı arasındaki karşılaştırma:
          </p>
          <div className="radar-canvas-container" style={{ position: 'relative', height: '320px', width: '100%' }}>
            <canvas ref={radarCanvasRef} />
          </div>
        </div>

        {/* Cognitive Calibration & Badges */}
        <div className="profile-side-card">
          <div className="profile-card-title">
            <h3>🏆 Başarı Rozetleri</h3>
            <span className="badge-count">
              {badges.filter(b => b.unlocked).length}/{badges.length}
            </span>
          </div>
          <div className="profile-badges-list">
            {badges.map(b => (
              <div key={b.id} className={`profile-badge-item ${b.unlocked ? 'unlocked' : 'locked'}`}>
                <span className="badge-item-icon">{b.icon}</span>
                <div className="badge-item-text">
                  <strong>{b.name}</strong>
                  <p>{b.desc}</p>
                </div>
                <span className="badge-status-pill">{b.unlocked ? 'Kazanıldı' : 'Kilitli 🔒'}</span>
              </div>
            ))}
          </div>

          <div className="profile-calibration-box">
            <h4>🎯 Bilişsel Kalibrasyon Puanı</h4>
            <div className="calibration-meter">
              <div className="calibration-fill" style={{ width: `${Math.max(20, averageAccuracy)}%` }} />
            </div>
            <div className="calibration-labels">
              <span>Aşırı Güven</span>
              <span style={{ color: '#00D8F6', fontWeight: 'bold' }}>%{averageAccuracy} Uyum</span>
              <span>Düşük Güven</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

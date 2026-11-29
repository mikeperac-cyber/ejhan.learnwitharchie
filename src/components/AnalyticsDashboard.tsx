/**
 * Analytics Dashboard for API Usage Tracking
 * Displays AI usage statistics, cache hit rates, and cost estimates
 */

import { useState, useEffect, useCallback } from 'react';
import { getCacheStats } from '../lib/supabaseCache';
import { getUserTier, getTierLimits, getRemainingAiEnergy } from '../lib/userTier';

interface AnalyticsData {
  totalRequests: number;
  cacheHits: number;
  cacheMisses: number;
  cacheHitRate: number;
  totalTokens: number;
  estimatedCost: number;
  dailyUsage: Array<{ date: string; requests: number; cost: number }>;
  modeBreakdown: Record<string, number>;
  topTopics: Array<{ topicId: string; topicName: string; requests: number }>;
}

export function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [cacheStats, setCacheStats] = useState<{
    totalEntries: number;
    totalHits: number;
    avgHitsPerEntry: number;
    cacheHitRate: number;
  } | null>(null);
  const [userTier, setUserTier] = useState<'free' | 'premium' | 'education'>('free');
  const [tierLimits, setTierLimits] = useState({
    dailyAiEnergy: 0,
    perMinuteRequests: 0,
  });
  const [remainingEnergy, setRemainingEnergy] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    try {
      // Load cache stats
      const stats = await getCacheStats();
      setCacheStats(stats);

      // Load user tier info
      const tier = getUserTier();
      setUserTier(tier);
      setTierLimits(getTierLimits());
      setRemainingEnergy(getRemainingAiEnergy());

      // Mock analytics data (would be fetched from Supabase in production)
      const mockAnalytics: AnalyticsData = {
        totalRequests: 150,
        cacheHits: 105,
        cacheMisses: 45,
        cacheHitRate: 0.7,
        totalTokens: 25000,
        estimatedCost: 0.25,
        dailyUsage: [
          { date: '2026-10-15', requests: 30, cost: 0.05 },
          { date: '2026-10-16', requests: 45, cost: 0.08 },
          { date: '2026-10-17', requests: 25, cost: 0.04 },
          { date: '2026-10-18', requests: 35, cost: 0.06 },
          { date: '2026-10-19', requests: 15, cost: 0.02 },
        ],
        modeBreakdown: {
          debrief: 80,
          socratic_tutor: 35,
          feynman_student: 25,
          micro_quiz_gen: 10,
        },
        topTopics: [
          { topicId: 'tyt-mat-turev', topicName: 'Türev', requests: 25 },
          { topicId: 'tyt-fiz-kuvvet', topicName: 'Kuvvet ve Hareket', requests: 20 },
          { topicId: 'tyt-kim-atom', topicName: 'Atom Yapısı', requests: 18 },
          { topicId: 'ayt-mat-integral', topicName: 'İntegral', requests: 15 },
          { topicId: 'tyt-biy-hucre', topicName: 'Hücre', requests: 12 },
        ],
      };
      setAnalytics(mockAnalytics);
    } catch (err) {
      console.error('Error loading analytics:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Async data fetch; all setState calls happen after the first await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="p-6 bg-[#0F213A] rounded-lg">
        <div className="text-[#94A3B8]">Yükleniyor...</div>
      </div>
    );
  }

  const tierColors: Record<string, string> = {
    free: '#FF5864',
    premium: '#00D8F6',
    education: '#10B981',
  };

  return (
    <div className="p-6 bg-[#0F213A] rounded-lg space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-[#F8FAFC]">AI Kullanım Analitiği</h2>
        <button
          onClick={() => {
            setLoading(true);
            void loadAnalytics();
          }}
          className="px-4 py-2 bg-[#00D8F6] text-[#070F1E] rounded hover:bg-[#00B8D6] transition-colors"
        >
          Yenile
        </button>
      </div>

      {/* User Tier Status */}
      <div className="p-4 bg-[#070F1E] rounded-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[#94A3B8]">Kullanıcı Katmanı</span>
          <span
            className="font-bold"
            style={{ color: tierColors[userTier] }}
          >
            {userTier === 'free' ? 'Ücretsiz' : userTier === 'premium' ? 'Premium' : 'Eğitim'}
          </span>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-[#94A3B8]">Günlük AI Enerjisi</span>
            <span className="text-[#F8FAFC]">
              {remainingEnergy} / {tierLimits.dailyAiEnergy}
            </span>
          </div>
          <div className="w-full bg-[#0F213A] rounded-full h-2">
            <div
              className="h-2 rounded-full transition-all"
              style={{
                width: `${(remainingEnergy / tierLimits.dailyAiEnergy) * 100}%`,
                backgroundColor: tierColors[userTier],
              }}
            />
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#94A3B8]">Dakikada İstek Limiti</span>
            <span className="text-[#F8FAFC]">{tierLimits.perMinuteRequests}</span>
          </div>
        </div>
      </div>

      {/* Cache Statistics */}
      {cacheStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#00D8F6]">{cacheStats.totalEntries}</div>
            <div className="text-sm text-[#94A3B8]">Önbellek Girdisi</div>
          </div>
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#10B981]">{cacheStats.totalHits}</div>
            <div className="text-sm text-[#94A3B8]">Toplam Hit</div>
          </div>
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#F8FAFC]">
              {cacheStats.avgHitsPerEntry.toFixed(1)}
            </div>
            <div className="text-sm text-[#94A3B8]">Ortalama Hit/Girdi</div>
          </div>
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#FF5864]">
              {(cacheStats.cacheHitRate * 100).toFixed(1)}%
            </div>
            <div className="text-sm text-[#94A3B8]">Önbellek Hit Oranı</div>
          </div>
        </div>
      )}

      {/* Overall Statistics */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#F8FAFC]">{analytics.totalRequests}</div>
            <div className="text-sm text-[#94A3B8]">Toplam İstek</div>
          </div>
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#10B981]">{analytics.cacheHits}</div>
            <div className="text-sm text-[#94A3B8]">Önbellek Hit</div>
          </div>
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#FF5864]">{analytics.cacheMisses}</div>
            <div className="text-sm text-[#94A3B8]">Önbellek Miss</div>
          </div>
          <div className="p-4 bg-[#070F1E] rounded-lg">
            <div className="text-2xl font-bold text-[#00D8F6]">
              ${analytics.estimatedCost.toFixed(2)}
            </div>
            <div className="text-sm text-[#94A3B8]">Tahmini Maliyet</div>
          </div>
        </div>
      )}

      {/* Mode Breakdown */}
      {analytics && (
        <div className="p-4 bg-[#070F1E] rounded-lg">
          <h3 className="text-lg font-bold text-[#F8FAFC] mb-4">Mod Dağılımı</h3>
          <div className="space-y-3">
            {Object.entries(analytics.modeBreakdown).map(([mode, count]) => (
              <div key={mode} className="flex items-center justify-between">
                <span className="text-[#94A3B8] capitalize">{mode.replace('_', ' ')}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-[#0F213A] rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-[#00D8F6]"
                      style={{
                        width: `${(count / analytics.totalRequests) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-[#F8FAFC] w-8 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Topics */}
      {analytics && analytics.topTopics.length > 0 && (
        <div className="p-4 bg-[#070F1E] rounded-lg">
          <h3 className="text-lg font-bold text-[#F8FAFC] mb-4">En Çok Kullanılan Konular</h3>
          <div className="space-y-2">
            {analytics.topTopics.map((topic, index) => (
              <div key={topic.topicId} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[#94A3B8]">{index + 1}.</span>
                  <span className="text-[#F8FAFC]">{topic.topicName}</span>
                </div>
                <span className="text-[#00D8F6]">{topic.requests} istek</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cost Optimization Tips */}
      <div className="p-4 bg-[#070F1E] rounded-lg border-l-4 border-[#10B981]">
        <h3 className="text-lg font-bold text-[#F8FAFC] mb-2">Maliyet Optimizasyon İpuçları</h3>
        <ul className="space-y-1 text-sm text-[#94A3B8]">
          <li>• Önbellek hit oranınız {analytics?.cacheHitRate ? (analytics.cacheHitRate * 100).toFixed(1) : 0}% - Hedef: 80%+</li>
          <li>• Toplam tahmini maliyet: ${analytics?.estimatedCost.toFixed(2)}</li>
          <li>• Katmanınızı yükselterek daha fazla günlük istek hakkı kazanabilirsiniz</li>
          <li>• Önbellek etkinliğini artırmak için benzer soruları gruplandırın</li>
        </ul>
      </div>
    </div>
  );
}

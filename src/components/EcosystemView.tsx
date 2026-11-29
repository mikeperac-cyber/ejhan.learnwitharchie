import { useEffect, useState, type ReactElement } from 'react';
import { CREATURE_STATE_MACHINES, type CreatureStateMachine, type CreatureState } from '../data/creatureStateMachines';
import { evaluateAllCreatures, type CreatureMetric } from '../lib/creatureMetrics';

const RARITY_COLORS: Record<string, string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#a78bfa',
  legendary: '#fbbf24',
};

const RARITY_LABELS: Record<string, string> = {
  common: 'Sıradan',
  rare: 'Nadir',
  epic: 'Epik',
  legendary: 'Efsanevi',
};

function EcoCard({ creature, metric }: { creature: CreatureStateMachine; metric: CreatureMetric }): ReactElement {
  const state = metric.state;
  const stateIcon = state === 'HEALTHY' ? '💚' : state === 'STRESTE' ? '⚠️' : creature.loss_type === 'fled' ? '🌊' : '🪸';
  const stateLabel = state === 'HEALTHY' ? 'Formda' : state === 'STRESTE' ? 'Streste' : 'Kayıp';
  const msg = state === 'HEALTHY' ? '' : state === 'STRESTE' ? creature.messages.warning : creature.messages.lost;
  const stressed = state === 'STRESTE';

  return (
    <div className={`eco-card eco-state-${state.toLowerCase()}`}>
      <div className="eco-card-header">
        <span className="eco-card-icon">{stateIcon}</span>
        <div className="eco-card-info">
          <strong className="eco-card-name">{creature.name}</strong>
          <span className="eco-card-old">{creature.old_name}</span>
        </div>
        <span className="eco-card-rarity" style={{ color: RARITY_COLORS[creature.rarity] }}>
          {RARITY_LABELS[creature.rarity]}
        </span>
      </div>
      <div className="eco-req">
        <div className="eco-req-head">
          <span className="eco-req-label">{metric.requirement}</span>
          <span className="eco-req-value">
            {metric.currentText} <span className="eco-req-sep">/</span> {metric.targetText}
          </span>
        </div>
        <div className="eco-req-bar" role="progressbar" aria-valuenow={metric.health} aria-valuemin={0} aria-valuemax={100}>
          <div
            className={`eco-req-fill eco-req-fill-${state.toLowerCase()}`}
            style={{ width: `${metric.health}%` }}
          />
        </div>
        <span className="eco-req-status">
          {state === 'HEALTHY'
            ? '✅ İhtiyaçları karşılandı'
            : `Sağlık: %${metric.health}`}
        </span>
      </div>
      <div className="eco-card-meta">
        <span className={`eco-card-state eco-badge-${state.toLowerCase()}`}>{stateLabel}</span>
        <span className="eco-card-window">📅 {creature.check_window_days} gün</span>
        <span className="eco-card-grace">⏳ {creature.grace_period_hours}s</span>
        {stressed && <span className="eco-card-dim-hint">✨ Solgun</span>}
      </div>
      {msg && <div className="eco-card-message">{msg}</div>}
      {state !== 'HEALTHY' && (
        <div className="eco-card-recovery">💡 {creature.messages.recovery_hint}</div>
      )}
    </div>
  );
}

const FISH_CREATURES = CREATURE_STATE_MACHINES.filter((c) => c.category === 'fish');
const CORAL_CREATURES = CREATURE_STATE_MACHINES.filter((c) => c.category === 'coral');

function countCreatureStates(
  creatures: CreatureStateMachine[],
  metrics: Map<string, CreatureMetric>
): Record<CreatureState, number> {
  const counts: Record<CreatureState, number> = { HEALTHY: 0, STRESTE: 0, LOST: 0 };
  for (const c of creatures) {
    counts[metrics.get(c.id)?.state ?? 'LOST']++;
  }
  return counts;
}

export function EcosystemView(): ReactElement {
  const [, setRefreshTick] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => setRefreshTick((t) => t + 1), 10000);
    const onStatsUpdated = (): void => setRefreshTick((t) => t + 1);
    window.addEventListener('archie:stats-updated', onStatsUpdated);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('archie:stats-updated', onStatsUpdated);
    };
  }, []);

  const metrics = evaluateAllCreatures();
  const fish = FISH_CREATURES;
  const corals = CORAL_CREATURES;

  const fishStates = countCreatureStates(fish, metrics);
  const coralStates = countCreatureStates(corals, metrics);

  return (
    <div className="ecosystem-container" style={{ display: '' }}>
      <div className="eco-banner">
        <div className="eco-banner-icon">🧬</div>
        <div className="eco-banner-text">
          <h2>Biyo-Bilişsel Ekosistem</h2>
          <p>26 canlıdan oluşan akvaryumunun durum makinesi. Her canlı bir çalışma alışkanlığını izler; ihtiyacı karşılanırsa hemen formda duruma döner.</p>
        </div>
        <div className="eco-legend">
          <span className="eco-legend-item eco-legend-healthy">💚 Formda</span>
          <span className="eco-legend-item eco-legend-stress">⚠️ Streste</span>
          <span className="eco-legend-item eco-legend-lost">🌊 Kayıp</span>
        </div>
      </div>

      <div className="eco-section">
        <div className="eco-section-header">
          <span className="eco-section-icon">🐠</span>
          <div>
            <h3>Balıklar</h3>
            <p>{fishStates.HEALTHY} formda · {fishStates.STRESTE} streste · {fishStates.LOST} kayıp</p>
          </div>
        </div>
        <div className="eco-grid">
          {fish.map((c) => (
            <EcoCard key={c.id} creature={c} metric={metrics.get(c.id) ?? {
              state: 'LOST',
              health: 0,
              current: 0,
              target: 0,
              requirement: '',
              currentText: '',
              targetText: '',
            }} />
          ))}
        </div>
      </div>

      <div className="eco-section">
        <div className="eco-section-header">
          <span className="eco-section-icon">🪸</span>
          <div>
            <h3>Mercanlar</h3>
            <p>{coralStates.HEALTHY} formda · {coralStates.STRESTE} streste · {coralStates.LOST} kayıp</p>
          </div>
        </div>
        <div className="eco-grid eco-grid-coral">
          {corals.map((c) => (
            <EcoCard key={c.id} creature={c} metric={metrics.get(c.id) ?? {
              state: 'LOST',
              health: 0,
              current: 0,
              target: 0,
              requirement: '',
              currentText: '',
              targetText: '',
            }} />
          ))}
        </div>
      </div>
    </div>
  );
}

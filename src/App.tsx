import { lazy, Suspense, useEffect, useState, type ReactElement } from 'react';
import type { User } from '@supabase/supabase-js';
import { ArchieMascot } from './components/ArchieMascot';
import { Sidebar, type SidebarView } from './components/Sidebar';

// Views are lazy-loaded so each screen ships in its own chunk and only
// downloads when the user navigates to it (code-splitting / on-demand load).
// Components use named exports, so map each to a `default` for React.lazy.
const DashboardView = lazy(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView })),
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView })),
);
const MindFlowView = lazy(() =>
  import('./components/MindFlowView').then((m) => ({ default: m.MindFlowView })),
);
const StudyView = lazy(() =>
  import('./components/StudyView').then((m) => ({ default: m.StudyView })),
);
const PlannerView = lazy(() =>
  import('./components/PlannerView').then((m) => ({ default: m.PlannerView })),
);
const EcosystemView = lazy(() =>
  import('./components/EcosystemView').then((m) => ({ default: m.EcosystemView })),
);
const ExamView = lazy(() =>
  import('./components/ExamView').then((m) => ({ default: m.ExamView })),
);
const TimerView = lazy(() =>
  import('./components/TimerView').then((m) => ({ default: m.TimerView })),
);
const ShopView = lazy(() =>
  import('./components/ShopView').then((m) => ({ default: m.ShopView })),
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView })),
);
const AiTeacherView = lazy(() =>
  import('./components/AiTeacherView').then((m) => ({ default: m.AiTeacherView })),
);
// SignUpView is the pre-auth landing screen; keep it eager to avoid a
// visible loading flash on first paint for logged-out users.
import { SignUpView } from './components/SignUpView';

import { getCurrentUser, onAuthStateChange, signOutUser, supabase } from './lib/supabase';
import { flushToSupabase, registerOnlineSyncListener } from './lib/syncQueue';
import type { MascotState, SyncQueueEntry } from './types';

export function App(): ReactElement {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mascotState, setMascotState] = useState<MascotState>('idle');
  const [activeView, setActiveView] = useState<SidebarView>('panel');

  useEffect(() => {
    let isMounted = true;

    const flushCallback = async (entries: SyncQueueEntry[]): Promise<void> => {
      if (!supabase) {
        return;
      }
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) {
        return;
      }

      // Deduplicate and group mutations by target table for batched upserts
      const sessionMap = new Map<string, Record<string, unknown>>();
      const timerMap = new Map<string, Record<string, unknown>>();
      const attemptMap = new Map<string, Record<string, unknown>>();
      const masteryByTopic = new Map<string, Record<string, unknown>>();
      const sm2ByTopic = new Map<string, Record<string, unknown>>();

      for (const entry of entries) {
        if (entry.type === 'session') {
          const payload = entry.payload as {
            id?: string;
            topicId: string;
            startedAt: string;
            endedAt: string;
            durationMinutes: number;
            pomodoroCount: number;
          };
          const rowId = payload.id || entry.id;
          sessionMap.set(rowId, {
            id: rowId,
            user_id: userId,
            topic_id: payload.topicId,
            started_at: payload.startedAt,
            ended_at: payload.endedAt,
            duration_minutes: payload.durationMinutes,
            pomodoro_count: payload.pomodoroCount,
          });
        } else if (entry.type === 'timer') {
          const payload = entry.payload as {
            id?: string;
            topicId: string;
            startedAt: string;
            endedAt: string;
            durationMinutes: number;
            completed: boolean;
          };
          const rowId = payload.id || entry.id;
          timerMap.set(rowId, {
            id: rowId,
            user_id: userId,
            topic_id: payload.topicId,
            started_at: payload.startedAt,
            ended_at: payload.endedAt,
            duration_minutes: payload.durationMinutes,
            completed: payload.completed,
          });
        } else if (entry.type === 'attempt') {
          const payload = entry.payload as {
            topicId: string;
            timestamp: string;
            correct: boolean;
            accuracy: number;
            masteryBefore: number;
            masteryAfter: number;
          };
          attemptMap.set(entry.id, {
            id: entry.id,
            user_id: userId,
            topic_id: payload.topicId,
            timestamp: payload.timestamp,
            correct: payload.correct,
            accuracy: payload.accuracy,
            mastery_before: payload.masteryBefore,
            mastery_after: payload.masteryAfter,
          });
        } else if (entry.type === 'mastery') {
          const payload = entry.payload as {
            topicId: string;
            probability: number;
            lastUpdated: string;
            attempts: number;
          };
          masteryByTopic.set(payload.topicId, {
            user_id: userId,
            topic_id: payload.topicId,
            probability: payload.probability,
            last_updated: payload.lastUpdated,
            attempts: payload.attempts,
          });
        } else if (entry.type === 'sm2') {
          const payload = entry.payload as {
            topicId: string;
            easinessFactor: number;
            intervalDays: number;
            repetitions: number;
            dueDate: string;
            lastReviewedAt: string | null;
          };
          sm2ByTopic.set(payload.topicId, {
            user_id: userId,
            topic_id: payload.topicId,
            easiness_factor: payload.easinessFactor,
            interval_days: payload.intervalDays,
            repetitions: payload.repetitions,
            due_date: payload.dueDate,
            last_reviewed_at: payload.lastReviewedAt,
          });
        }
      }

      let firstError: unknown = null;
      const runBatch = async (op: () => Promise<{ error: unknown }>): Promise<void> => {
        try {
          const { error } = await op();
          if (error) throw error;
        } catch (e) {
          if (!firstError) {
            firstError = e;
          }
          window.dispatchEvent(new CustomEvent('archie:sync-error', { detail: e }));
        }
      };

      if (sessionMap.size > 0) {
        await runBatch(async () =>
          await supabase!.from('study_sessions').upsert(Array.from(sessionMap.values())),
        );
      }
      if (timerMap.size > 0) {
        await runBatch(async () =>
          await supabase!.from('timer_results').upsert(Array.from(timerMap.values())),
        );
      }
      if (attemptMap.size > 0) {
        await runBatch(async () =>
          await supabase!.from('topic_attempts').upsert(Array.from(attemptMap.values())),
        );
      }
      if (masteryByTopic.size > 0) {
        await runBatch(async () =>
          await supabase!
            .from('mastery_states')
            .upsert(Array.from(masteryByTopic.values()), { onConflict: 'user_id,topic_id' }),
        );
      }
      if (sm2ByTopic.size > 0) {
        await runBatch(async () =>
          await supabase!
            .from('sm2_cards')
            .upsert(Array.from(sm2ByTopic.values()), { onConflict: 'user_id,topic_id' }),
        );
      }

      // Throw if any table batch failed so flushToSupabase keeps the batch pending for retry.
      if (firstError) {
        throw firstError;
      }
    };

    const initialize = async (): Promise<void> => {
      const currentUser = await getCurrentUser();
      if (isMounted) {
        setUser(currentUser);
        setIsLoading(false);
      }
      if (currentUser && navigator.onLine) {
        void flushToSupabase(flushCallback);
      }
    };

    void initialize();

    const unsubscribe = onAuthStateChange((nextUser) => {
      if (isMounted) {
        setUser(nextUser);
        setIsLoading(false);
      }
      if (nextUser && navigator.onLine) {
        void flushToSupabase(flushCallback);
      }
    });

    const removeOnlineListener = registerOnlineSyncListener(flushCallback);

    const handleNavigateEvent = (event: Event): void => {
      const custom = event as CustomEvent<{ view?: SidebarView } | SidebarView>;
      const targetView =
        typeof custom.detail === 'string' ? custom.detail : custom.detail?.view;
      if (targetView) {
        setActiveView(targetView);
      }
    };
    window.addEventListener('archie:navigate', handleNavigateEvent);

    return () => {
      isMounted = false;
      unsubscribe();
      removeOnlineListener();
      window.removeEventListener('archie:navigate', handleNavigateEvent);
    };
  }, []);

  const handleAuthenticated = (): void => {
    setMascotState('success');
    setTimeout(() => setMascotState('idle'), 3000);
    // In demo mode there is no auth-state event, so re-fetch the user here.
    void getCurrentUser().then((currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      }
      setIsLoading(false);
    });
  };

  const handleSignOut = async (): Promise<void> => {
    await signOutUser();
    setUser(null);
    setMascotState('idle');
  };

  if (isLoading) {
    return (
      <div className="app-loading">
        <ArchieMascot state="idle" size={80} label="Yükleniyor..." />
      </div>
    );
  }

  if (!user) {
    return <SignUpView onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="app-shell flex h-screen overflow-hidden">
      <Sidebar
        activeView={activeView}
        onSelect={setActiveView}
        userInitial={user.email ? user.email.slice(0, 2).toUpperCase() : 'ÖG'}
        userClass="YKS 2027 · Sayısal / EA"
      />

      <div className="app-content-column flex-1 flex flex-col h-full overflow-hidden">
        <header className="app-header">
          <div className="app-header-left">
            <h1>Learn with Archie</h1>
            <span className="app-header-user">{user.email}</span>
          </div>
          <div className="app-header-right">
            <ArchieMascot state={mascotState} size={44} />
            <button
              type="button"
              className="app-signout-btn"
              onClick={() => void handleSignOut()}
            >
              Çıkış Yap
            </button>
          </div>
        </header>

        <main className="app-main flex-1 overflow-y-auto">
          <Suspense fallback={<div className="app-loading">Yükleniyor...</div>}>
            {activeView === 'panel' && (
              <DashboardView
                user={user}
                onNavigate={(target: SidebarView) => setActiveView(target)}
                onMascotState={setMascotState}
              />
            )}
            {activeView === 'study' && (
              <StudyView
                onMascotState={setMascotState}
                onNavigate={(target: SidebarView) => setActiveView(target)}
              />
            )}
            {activeView === 'roadmap' && <RoadmapView />}
            {activeView === 'mindflow' && <MindFlowView />}
            {activeView === 'planner' && <PlannerView onMascotState={setMascotState} />}
            {activeView === 'ecosystem' && <EcosystemView />}
            {activeView === 'exam' && <ExamView />}
            {activeView === 'timer' && <TimerView />}
            {activeView === 'shop' && <ShopView />}
            {activeView === 'profile' && <ProfileView user={user} />}
            {activeView === 'ai-teacher' && <AiTeacherView />}
          </Suspense>
        </main>
      </div>
    </div>
  );
}


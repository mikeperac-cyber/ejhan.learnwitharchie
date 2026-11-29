import { useMemo, type ReactElement } from 'react';
import { getTopicContent } from '../data/topicContent';
import { generateHomework } from '../lib/homework';
import type { TopicNode } from '../types';

interface Props {
  mode: 'content' | 'homework';
  topic: TopicNode | undefined;
  onStartQuiz: (topicId: string) => void;
}

/** Inline panel showing konu anlatımı or a generated ödev alıştırması. */
export default function StudyContentPanel({ mode, topic, onStartQuiz }: Props): ReactElement | null {
  const content = useMemo(() => getTopicContent(topic), [topic]);
  const homework = useMemo(() => generateHomework(topic), [topic]);

  if (!topic) return null;

  if (mode === 'content') {
    if (!content) return null;
    return (
      <div className="study-content-panel">
        <div className="study-content-panel-title">📖 {content.title}</div>
        <div className="study-content-panel-sub">
          {topic.subject} • {topic.level}
        </div>
        {content.sections.map((s) => (
          <div key={s.heading} className="study-content-section">
            <div className="study-content-section-heading">{s.heading}</div>
            <p className="study-content-section-body">{s.body}</p>
          </div>
        ))}
        {content.keyPoints.length > 0 && (
          <div className="study-content-block">
            <div className="study-content-block-title">🎯 Kilit Noktalar</div>
            <ul className="study-content-list">
              {content.keyPoints.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}
        {content.commonMistakes.length > 0 && (
          <div className="study-content-block">
            <div className="study-content-block-title">⚠️ Yaygın Hatalar</div>
            <ul className="study-content-list">
              {content.commonMistakes.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  if (!homework) return null;
  return (
    <div className="study-content-panel">
      <div className="study-content-panel-title">
        📝 Ödev: {homework.topicName}
      </div>
      <div className="study-content-panel-sub">
        {homework.subject} • {homework.level} • ~{homework.totalMinutes} dk
      </div>
      <div className="study-homework-tasks">
        {homework.tasks.map((t, i) => (
          <div key={t.id} className="study-homework-task">
            <span className="study-homework-task-num">{i + 1}</span>
            <span className="study-homework-task-icon">{t.icon}</span>
            <div className="study-homework-task-body">
              <div className="study-homework-task-title">
                {t.title}{' '}
                <span className="study-homework-task-time">~{t.estimatedMinutes} dk</span>
              </div>
              <div className="study-homework-task-detail">{t.detail}</div>
            </div>
            {t.action === 'quiz' && (
              <button
                type="button"
                className="study-start-btn study-homework-quiz-btn"
                onClick={() => onStartQuiz(homework.topicId)}
              >
                ▶ Çöz
              </button>
            )}
          </div>
        ))}
      </div>
      {homework.practiceQuestions.length > 0 && (
        <div className="study-content-block">
          <div className="study-content-block-title">✏️ Örnek Pratik Sorular</div>
          <ul className="study-content-list">
            {homework.practiceQuestions.map((q, i) => (
              <li key={i}>
                <strong>S{i + 1}.</strong> {q.question}
                <span className="study-homework-q-options">
                  {' '}
                  ({q.options.slice(0, 2).join(' / ')} ...)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

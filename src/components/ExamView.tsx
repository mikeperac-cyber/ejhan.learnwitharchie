import { useState, useEffect, type ReactElement } from 'react';
import { predictOsymScore, predictOverallPercentile } from '../lib/osymScoreEngine';
import type { ExamLevel, SubjectCategory, OsymScoreResult } from '../types';

interface ExamQuestion {
  id: number;
  subject: SubjectCategory;
  prompt: string;
  options: string[];
  correctIndex: number;
}

const MOCK_TYT_QUESTIONS: ExamQuestion[] = [
  { id: 1, subject: 'Matematik', prompt: 'a ve b pozitif tam sayılar olmak üzere, a·b = 48 olduğuna göre a + b toplamının alabileceği en küçük değer kaçtır?', options: ['14', '16', '19', '26', '49'], correctIndex: 0 },
  { id: 2, subject: 'Matematik', prompt: 'Bir sınıftaki öğrencilerin %60’ı erkektir. Erkeklerin %40’ı, kızların ise %50’si gözlüklü olduğuna göre sınıftaki gözlüklü öğrenci oranı yüzde kaçtır?', options: ['42', '44', '46', '48', '50'], correctIndex: 1 },
  { id: 3, subject: 'Matematik', prompt: 'f(x) doğrusal fonksiyon olmak üzere, f(1) = 5 ve f(3) = 11 olduğuna göre f(5) kaçtır?', options: ['15', '16', '17', '18', '19'], correctIndex: 2 },
  { id: 4, subject: 'Fizik', prompt: 'Sürtünmesiz yatay düzlemde durmakta olan 4 kg kütleli cisme 20 N büyüklüğünde yatay kuvvet 5 saniye boyunca uygulanıyor. Cismin son hızı kaç m/s olur?', options: ['15', '20', '25', '30', '40'], correctIndex: 2 },
  { id: 5, subject: 'Kimya', prompt: 'Periyodik tablonun aynı periyodunda soldan sağa doğru gidildikçe aşağıdakilerden hangisi genellikle artar?', options: ['Atom yarıçapı', 'Metalik aktiflik', 'Elektronegatiflik', 'Temel enerji seviyesi', 'Hacim'], correctIndex: 2 },
  { id: 6, subject: 'Biyoloji', prompt: 'Aşağıdaki organellerden hangisinde nükleik asit (DNA veya RNA) bulunmaz?', options: ['Ribozom', 'Mitokondri', 'Kloroplast', 'Golgi aygıtı', 'Çekirdek'], correctIndex: 3 },
  { id: 7, subject: 'Edebiyat', prompt: 'Divan edebiyatında aruz ölçüsünün kusurlarından sayılan, kısa heceyi ölçü gereği uzun okumaya ne ad verilir?', options: ['Zihaf', 'İmale', 'Taktî', 'Vasl', 'Kaside'], correctIndex: 1 },
  { id: 8, subject: 'Tarih', prompt: 'İlk Türk devletlerinde hükümdara devleti yönetme yetkisinin Gök Tanrı tarafından verildiğine inanılmasına ne denir?', options: ['Kurultay', 'Kut anlayışı', 'Töre', 'Balbal', 'İkili teşkilat'], correctIndex: 1 },
  { id: 9, subject: 'Coğrafya', prompt: 'Türkiye\'de yerel saat farkının en fazla olduğu iki il arasındaki farkın temel sebebi aşağıdakilerden hangisidir?', options: ['Enlem farkı', 'Boylam farkı', 'Yükselti farkı', 'Denizellik', 'Karasallık'], correctIndex: 1 },
  { id: 10, subject: 'Felsefe', prompt: 'Bilginin kaynağının yalnızca akıl olduğunu ve doğuştan geldiğini savunan felsefi akım hangisidir?', options: ['Empirizm', 'Rasyonalizm', 'Kritisizm', 'Pozitivizm', 'Pragmatizm'], correctIndex: 1 },
];

export function ExamView(): ReactElement {
  const [examLevel, setExamLevel] = useState<ExamLevel>('TYT');
  const [timeRemaining, setTimeRemaining] = useState<number>(165 * 60); // 165 mins for TYT
  const [isActive, setIsActive] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [examResult, setExamResult] = useState<{
    subjectResults: Record<string, OsymScoreResult>;
    overallPercentile: number;
    totalNet: number;
  } | null>(null);

  // Timer
  useEffect(() => {
    if (!isActive || timeRemaining <= 0) return;
    const timer = setInterval(() => setTimeRemaining(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [isActive, timeRemaining]);

  const formatExamTime = (secs: number) => {
    const hours = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStartExam = () => {
    setIsActive(true);
    setSelectedAnswers({});
    setExamResult(null);
    setCurrentQIndex(0);
    setTimeRemaining(examLevel === 'TYT' ? 165 * 60 : 180 * 60);
  };

  const selectAnswer = (questionId: number, optionIndex: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: prev[questionId] === optionIndex ? -1 : optionIndex, // toggle or unselect
    }));
  };

  const finishExam = () => {
    setIsActive(false);

    // Group questions by subject
    const bySubject: Record<string, { correct: number; incorrect: number; blank: number }> = {};

    MOCK_TYT_QUESTIONS.forEach(q => {
      if (!bySubject[q.subject]) {
        bySubject[q.subject] = { correct: 0, incorrect: 0, blank: 0 };
      }
      const ans = selectedAnswers[q.id];
      if (ans === undefined || ans === -1) {
        bySubject[q.subject].blank++;
      } else if (ans === q.correctIndex) {
        bySubject[q.subject].correct++;
      } else {
        bySubject[q.subject].incorrect++;
      }
    });

    const subjectResults: Record<string, OsymScoreResult> = {};
    const resultsList: OsymScoreResult[] = [];
    let totalNet = 0;

    Object.entries(bySubject).forEach(([subj, data]) => {
      const res = predictOsymScore(data.correct, data.incorrect, data.blank, subj as SubjectCategory);
      subjectResults[subj] = res;
      resultsList.push(res);
      totalNet += res.netScore;
    });

    const overallPercentile = predictOverallPercentile(resultsList);

    setExamResult({
      subjectResults,
      overallPercentile,
      totalNet: Math.round(totalNet * 100) / 100,
    });
  };

  const activeQuestion = MOCK_TYT_QUESTIONS[currentQIndex];

  return (
    <div className="exam-view-container">
      {/* Top Header */}
      <div className="exam-header-bar">
        <div>
          <h2>🏛️ ÖSYM Simülasyon Deneme Modu</h2>
          <span className="exam-sub">Resmi sınav formatı, optik form ve gerçekçi net/yüzdelik dilim tahmini</span>
        </div>
        <div className="exam-actions">
          {!isActive && !examResult && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {(['TYT', 'AYT'] as ExamLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`exam-level-btn ${examLevel === lvl ? 'active' : ''}`}
                  onClick={() => setExamLevel(lvl)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--accent)',
                    background: examLevel === lvl ? 'var(--accent)' : 'transparent',
                    color: examLevel === lvl ? '#070f1e' : 'var(--text)',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lvl}
                </button>
              ))}
              <button type="button" className="exam-start-btn" onClick={handleStartExam}>
                ▶️ {examLevel} Denemesini Başlat
              </button>
            </div>
          )}
          {isActive && (
            <div className="exam-live-control">
              <span className="exam-timer-display">⏱️ {formatExamTime(timeRemaining)}</span>
              <button type="button" className="exam-finish-btn" onClick={finishExam}>
                🏁 Sınavı Bitir ve Optiği Değerlendir
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Result Page if finished */}
      {examResult && (
        <div className="exam-result-card">
          <div className="exam-result-top">
            <span className="result-big-icon">📊</span>
            <div>
              <h3>Deneme Sınavı Raporu Hazırlandı</h3>
              <p>ÖSYM geçmiş yıllar standart sapma ve çan eğrisine göre tahmin edilen sonuçların:</p>
            </div>
          </div>

          <div className="exam-summary-grid">
            <div className="summary-box">
              <span className="summary-val">{examResult.totalNet}</span>
              <span className="summary-lbl">Toplam Net Puan</span>
            </div>
            <div className="summary-box highlight">
              <span className="summary-val">%{examResult.overallPercentile.toFixed(1)}</span>
              <span className="summary-lbl">Tahmini Türkiye Dilimi</span>
            </div>
          </div>

          <div className="exam-subject-breakdown">
            <h4>Ders Bazlı Net Dağılımı</h4>
            <div className="subject-table">
              {Object.entries(examResult.subjectResults).map(([subj, res]) => (
                <div key={subj} className="subject-row">
                  <span className="subj-name">{subj}</span>
                  <span className="subj-correct">✅ {res.correctCount} D</span>
                  <span className="subj-wrong">❌ {res.incorrectCount} Y</span>
                  <span className="subj-blank">⚪ {res.blankCount} B</span>
                  <span className="subj-net">Net: {res.netScore}</span>
                  <span className="subj-pct">%{res.percentile.toFixed(0)} Dilim</span>
                </div>
              ))}
            </div>
          </div>

          <button type="button" className="exam-retry-btn" onClick={handleStartExam}>
            🔄 Yeni Bir Deneme Başlat
          </button>
        </div>
      )}

      {/* Active Exam Interface */}
      {isActive && (
        <div className="exam-grid">
          {/* Question View (Left) */}
          <div className="exam-question-card">
            <div className="exam-q-meta">
              <span>Soru {activeQuestion.id} / {MOCK_TYT_QUESTIONS.length}</span>
              <span className="exam-subj-badge">{activeQuestion.subject}</span>
            </div>

            <div className="exam-q-prompt">{activeQuestion.prompt}</div>

            <div className="exam-options-list">
              {activeQuestion.options.map((opt, i) => {
                const isSelected = selectedAnswers[activeQuestion.id] === i;
                const letter = String.fromCharCode(65 + i);
                return (
                  <button
                    key={i}
                    type="button"
                    className={`exam-opt-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => selectAnswer(activeQuestion.id, i)}
                  >
                    <span className="opt-letter">{letter}</span>
                    <span className="opt-text">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="exam-nav-btns">
              <button
                type="button"
                className="exam-nav-prev"
                disabled={currentQIndex === 0}
                onClick={() => setCurrentQIndex(prev => prev - 1)}
              >
                ◀ Önceki Soru
              </button>
              <button
                type="button"
                className="exam-nav-next"
                disabled={currentQIndex === MOCK_TYT_QUESTIONS.length - 1}
                onClick={() => setCurrentQIndex(prev => prev + 1)}
              >
                Sonraki Soru ▶
              </button>
            </div>
          </div>

          {/* Optical Form (Right) */}
          <div className="exam-optical-card">
            <div className="optical-header">
              <h4>📑 Optik Cevap Formu</h4>
              <span>İşaretlemeleri buradan kontrol edebilirsin</span>
            </div>

            <div className="optical-bubbles-grid">
              {MOCK_TYT_QUESTIONS.map(q => {
                const chosen = selectedAnswers[q.id];
                return (
                  <div
                    key={q.id}
                    className={`optical-row ${currentQIndex === q.id - 1 ? 'active-q' : ''}`}
                    onClick={() => setCurrentQIndex(q.id - 1)}
                  >
                    <span className="optical-num">{q.id.toString().padStart(2, '0')}</span>
                    {['A', 'B', 'C', 'D', 'E'].map((letter, optIdx) => (
                      <span
                        key={letter}
                        className={`optical-bubble ${chosen === optIdx ? 'filled' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          selectAnswer(q.id, optIdx);
                        }}
                      >
                        {chosen === optIdx ? '●' : letter}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {!isActive && !examResult && (
        <div className="exam-idle-placeholder">
          <div className="idle-icon">⏱️</div>
          <h3>Gerçek Sınav Ortamını Deneyimle</h3>
          <p>
            165 dakikalık resmi süre yönetimi, optik form kodlama alışkanlığı ve ÖSYM çan eğrisi standardında
            net/yüzdelik hesaplama motoruyla kendini gerçek sınava hazırla.
          </p>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, ArrowRight, Flag } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button, Md, Progress } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { gradeAnswer, XP_BY_DIFFICULTY } from '../lib/quiz.js';
import { cx } from '../lib/utils.js';

export default function QuizPlay() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateData, awardXp, logQuest, bumpStatEvent, touchActivity, runAchCheck } = useApp();

  const parsed = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('lockin_quiz') || 'null');
    } catch {
      return null;
    }
  }, []);

  const questions = parsed?.questions || [];
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [input, setInput] = useState('');
  const [answered, setAnswered] = useState(false);
  const [results, setResults] = useState([]);

  const q = questions[idx];

  useEffect(() => {
    if (!parsed || !questions.length) navigate(`/materials/${id}/quiz`, { replace: true });
  }, [parsed, questions.length, id, navigate]);

  if (!parsed || !q) return null;

  const isLast = idx + 1 >= questions.length;

  const submit = () => {
    const response = q.type === 'Short Answer' ? input.trim() : selected;
    if (!response) return;
    const correct = gradeAnswer(q, response);
    setResults((r) => [...r, { q, response, correct }]);
    setAnswered(true);
  };

  const finish = (finalResults) => {
    const all = finalResults;
    const total = all.length;
    const correctCount = all.filter((r) => r.correct).length;
    const acc = total ? correctCount / total : 0;

    const perTopic = {};
    all.forEach((r) => {
      const t = r.q.topicId;
      if (!t) return;
      perTopic[t] = perTopic[t] || { c: 0, n: 0 };
      perTopic[t].n += 1;
      if (r.correct) perTopic[t].c += 1;
    });

    updateData((d) => {
      const m = d.materials[id];
      if (!m) return d;
      const progress = { ...m.progress };
      Object.entries(perTopic).forEach(([t, v]) => {
        const p = progress[t] || { studiedMinutes: 0, quizCorrect: 0, quizTotal: 0, cardsKnown: 0, cardsTotal: 0, lastStudied: null };
        progress[t] = { ...p, quizCorrect: p.quizCorrect + v.c, quizTotal: p.quizTotal + v.n, lastStudied: Date.now() };
      });
      return {
        ...d,
        materials: {
          ...d.materials,
          [id]: {
            ...m,
            progress,
            quizHistory: [{ ts: Date.now(), total, correct: correctCount, topicId: parsed.meta.topicId }, ...(m.quizHistory || [])],
          },
        },
      };
    });

    const xp = all.reduce((a, r) => a + (r.correct ? XP_BY_DIFFICULTY[r.q.difficulty] || 10 : 0), 0);
    awardXp(xp, 'Quiz complete');
    logQuest('quiz_question', total);
    logQuest('quiz_complete');
    if (acc >= 0.8) logQuest('score80');
    if (acc === 1) bumpStatEvent('perfectQuizzes');
    touchActivity(Math.max(2, Math.round(total * 0.8)));
    runAchCheck();

    sessionStorage.setItem(
      'lockin_quiz_result',
      JSON.stringify({
        materialId: id,
        total,
        correct: correctCount,
        acc,
        xp,
        meta: parsed.meta,
        results: all.map((r) => ({
          question: r.q.question,
          type: r.q.type,
          response: r.response,
          correctAnswer: r.q.correctAnswer,
          correct: r.correct,
          explanation: r.q.explanation,
          topicId: r.q.topicId,
          difficulty: r.q.difficulty,
        })),
      })
    );
    navigate(`/materials/${id}/quiz/result`);
  };

  const nextQ = () => {
    if (isLast) {
      finish(results);
      return;
    }
    setIdx((i) => i + 1);
    setSelected(null);
    setInput('');
    setAnswered(false);
  };

  const lastResult = results[results.length - 1];

  return (
    <Page>
      <TopBar title={`Question ${idx + 1} of ${questions.length}`} backTo={`/materials/${id}/quiz`} />
      <div className="scroll">
        <Progress value={(idx / questions.length) * 100} style={{ height: 5, marginBottom: 14 }} />

        <div className="row" style={{ gap: 7, marginBottom: 12 }}>
          <Chip className={q.difficulty === 'easy' ? 'green' : q.difficulty === 'medium' ? 'amber' : 'red'}>
            {q.difficulty}
          </Chip>
          <Chip>{q.type === 'MCQ' ? 'Multiple choice' : q.type === 'True-False' ? 'True / False' : 'Short answer'}</Chip>
        </div>

        <Card>
          <div className="quiz-q">
            <Md text={q.question} />
          </div>

          {q.type !== 'Short Answer' ? (
            <div>
              {q.options.map((o, i) => {
                const isSel = selected === o;
                const isCorrect = answered && o === q.correctAnswer;
                const isWrongSel = answered && isSel && o !== q.correctAnswer;
                return (
                  <button
                    key={i}
                    className={cx(
                      'opt-btn',
                      isCorrect && 'correct',
                      isWrongSel && 'wrong',
                      answered && !isSel && !isCorrect && 'dim'
                    )}
                    onClick={() => !answered && setSelected(o)}
                  >
                    <span className="opt-key">{q.type === 'MCQ' ? String.fromCharCode(65 + i) : o === 'True' ? '✓' : '✗'}</span>
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div>
              <textarea
                className="input"
                rows={3}
                placeholder="Type your answer…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={answered}
              />
            </div>
          )}

          {!answered ? (
            <Button onClick={submit} disabled={q.type === 'Short Answer' ? !input.trim() : !selected} style={{ marginTop: 10 }}>
              Check answer
            </Button>
          ) : (
            <div style={{ marginTop: 12 }}>
              <Card
                style={{
                  background: lastResult.correct ? 'rgba(74,222,128,0.08)' : 'rgba(255,107,107,0.08)',
                  borderColor: lastResult.correct ? 'rgba(74,222,128,0.4)' : 'rgba(255,107,107,0.4)',
                  marginBottom: 12,
                }}
              >
                <div className="row" style={{ gap: 9, marginBottom: 8 }}>
                  {lastResult.correct ? (
                    <CheckCircle2 size={18} color="var(--green)" />
                  ) : (
                    <XCircle size={18} color="var(--red)" />
                  )}
                  <span className="bold" style={{ color: lastResult.correct ? 'var(--green)' : 'var(--red)' }}>
                    {lastResult.correct ? 'Correct' : 'Not quite'}
                  </span>
                </div>
                {!lastResult.correct && (
                  <div className="small" style={{ marginBottom: 8 }}>
                    <span className="faint">Correct answer:</span> <strong>{q.correctAnswer}</strong>
                  </div>
                )}
                <Md text={q.explanation} className="small" />
              </Card>
              <Button onClick={nextQ}>
                {isLast ? (
                  <>
                    <Flag size={15} /> Finish quiz
                  </>
                ) : (
                  <>
                    Next <ArrowRight size={15} />
                  </>
                )}
              </Button>
            </div>
          )}
        </Card>
      </div>
    </Page>
  );
}

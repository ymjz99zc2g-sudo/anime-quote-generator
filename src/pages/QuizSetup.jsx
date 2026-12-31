import { useState } from 'react';
import { useNavigate, useParams, useLocation, Navigate } from 'react-router-dom';
import { Layers, ChevronRight, Info } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { Sheet, SheetOption } from '../components/BottomSheet.jsx';
import { generateQuiz } from '../lib/quiz.js';
import { cx } from '../lib/utils.js';

const DIFFICULTIES = [
  ['mixed', 'Mixed'],
  ['easy', 'Easy'],
  ['medium', 'Medium'],
  ['hard', 'Hard'],
];

export default function QuizSetup() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { data, toast } = useApp();
  const material = data?.materials?.[id];

  const initialTopic = (() => {
    const p = new URLSearchParams(location.search);
    return p.get('topic') || 'all';
  })();

  const [topicId, setTopicId] = useState(initialTopic);
  const [difficulty, setDifficulty] = useState('mixed');
  const [count, setCount] = useState(10);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (!material) return <Navigate to="/quiz" replace />;

  const start = () => {
    const questions = generateQuiz(material, { count, difficulty, topicId, seed: Date.now() % 2147483647 });
    if (!questions.length) {
      toast('Not enough material for a quiz here yet — try a bigger scope.', 'error');
      return;
    }
    sessionStorage.setItem(
      'lockin_quiz',
      JSON.stringify({ materialId: id, questions, meta: { topicId, difficulty, count } })
    );
    navigate(`/materials/${id}/quiz/play`);
  };

  return (
    <Page>
      <TopBar title="Generate quiz" backTo={`/materials/${id}`} />
      <div className="scroll">
        <Card className="card-glow">
          <div className="tiny faint bold" style={{ letterSpacing: '0.07em', marginBottom: 8 }}>
            SOURCE MATERIAL
          </div>
          <div className="bold" style={{ fontSize: 16 }}>
            {material.name}
          </div>
          <div className="small muted">
            {material.estimates?.quizQuestions || 0} possible questions · {material.estimates?.termCount || 0} terms
          </div>
        </Card>

        <div className="section-title">
          <h2>Scope</h2>
        </div>
        <div className="row" style={{ gap: 7, flexWrap: 'wrap' }}>
          <button className={`chip ${topicId === 'all' ? 'lime' : ''}`} style={{ padding: '9px 14px', cursor: 'pointer' }} onClick={() => setTopicId('all')}>
            All topics
          </button>
          {material.topics.map((t) => (
            <button
              key={t.id}
              className={`chip ${topicId === t.id ? 'lime' : ''}`}
              style={{ padding: '9px 14px', cursor: 'pointer', maxWidth: 220 }}
              onClick={() => setTopicId(t.id)}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</span>
            </button>
          ))}
        </div>

        <div className="section-title">
          <h2>Questions</h2>
        </div>
        <button className="card row spread" style={{ width: '100%', cursor: 'pointer', padding: 15 }} onClick={() => setSheetOpen(true)}>
          <div className="row" style={{ gap: 11 }}>
            <Layers size={18} color="var(--lime)" />
            <span className="bold">{count} questions</span>
          </div>
          <ChevronRight size={17} color="var(--faint)" />
        </button>

        <div className="section-title">
          <h2>Difficulty</h2>
        </div>
        <div className="seg" style={{ marginBottom: 20 }}>
          {DIFFICULTIES.map(([k, label]) => (
            <button key={k} className={cx(difficulty === k && 'active')} onClick={() => setDifficulty(k)}>
              {label}
            </button>
          ))}
        </div>

        <Button onClick={start}>Start quiz · {count} questions</Button>

        <div className="row" style={{ gap: 9, marginTop: 14 }}>
          <Info size={15} color="var(--faint)" style={{ flex: 'none', marginTop: 2 }} />
          <div className="tiny faint">
            Questions are generated only from your uploaded material, with explanations tied to the source.
          </div>
        </div>
      </div>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="How many questions?">
        {[5, 10, 20].map((n) => (
          <SheetOption
            key={n}
            active={count === n}
            onClick={() => {
              setCount(n);
              setSheetOpen(false);
            }}
          >
            <span style={{ flex: 1, textAlign: 'left' }}>{n} questions</span>
            <span className="tiny faint">{n === 5 ? '≈ 5 min' : n === 10 ? '≈ 10 min' : '≈ 20 min'}</span>
          </SheetOption>
        ))}
      </Sheet>
    </Page>
  );
}

import { useMemo } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, RotateCcw, Home, AlertTriangle, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button, Ring, Md, Stat } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';

export default function QuizResult() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data } = useApp();
  const material = data?.materials?.[id];

  const result = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('lockin_quiz_result') || 'null');
    } catch {
      return null;
    }
  }, []);

  if (!result || !material) return <Navigate to={`/materials/${id}`} replace />;

  const missed = result.results.filter((r) => !r.correct);

  // per-topic accuracy
  const perTopic = {};
  result.results.forEach((r) => {
    if (!r.topicId) return;
    perTopic[r.topicId] = perTopic[r.topicId] || { c: 0, n: 0 };
    perTopic[r.topicId].n += 1;
    if (r.correct) perTopic[r.topicId].c += 1;
  });
  const weak = Object.entries(perTopic)
    .map(([tid, v]) => ({
      topic: material.topics.find((t) => t.id === tid),
      acc: v.c / v.n,
      wrong: v.n - v.c,
      n: v.n,
    }))
    .filter((x) => x.topic && x.acc < 0.6)
    .sort((a, b) => a.acc - b.acc);

  return (
    <Page>
      <TopBar title="Quiz results" backTo={`/materials/${id}`} />
      <div className="scroll">
        <Card className="card-glow center">
          <Ring value={result.acc} size={118} tint={result.acc >= 0.8 ? '#c8f04b' : result.acc >= 0.5 ? '#ffc24b' : '#ff6b6b'}>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 26 }}>
              {Math.round(result.acc * 100)}%
            </span>
            <span className="tiny faint">accuracy</span>
          </Ring>
          <div className="row" style={{ gap: 10, marginTop: 18 }}>
            <Stat k="Score" v={`${result.correct}/${result.total}`} />
            <Stat k="Missed" v={missed.length} />
            <Stat k="XP earned" v={`+${result.xp}`} />
          </div>
          <div className="small muted" style={{ marginTop: 12 }}>
            {result.acc >= 0.8
              ? 'Locked in. This material barely stands a chance against you now.'
              : result.acc >= 0.5
              ? 'Solid base. A focused review will close the gaps.'
              : 'Rough one — but now you know exactly what to fix.'}
          </div>
        </Card>

        {weak.length > 0 && (
          <>
            <div className="section-title">
              <h2>You should review</h2>
            </div>
            {weak.map((w) => (
              <Card key={w.topic.id} style={{ marginBottom: 9, borderColor: 'rgba(255,107,107,0.3)' }}>
                <div className="row" style={{ gap: 9, marginBottom: 8 }}>
                  <AlertTriangle size={16} color="var(--red)" style={{ flex: 'none', marginTop: 1 }} />
                  <div className="bold">{w.topic.title}</div>
                </div>
                <div className="small muted" style={{ marginBottom: 11 }}>
                  You answered {w.wrong}/{w.n} questions incorrectly here.
                </div>
                <Button
                  size="sm"
                  variant="dark"
                  onClick={() => navigate(`/materials/${id}/topic/${w.topic.id}`)}
                >
                  Review topic
                </Button>
              </Card>
            ))}
          </>
        )}

        {missed.length > 0 && (
          <>
            <div className="section-title">
              <h2>Questions missed</h2>
              <span className="tiny faint">{missed.length}</span>
            </div>
            {missed.map((r, i) => (
              <Card key={i} style={{ marginBottom: 9 }}>
                <div className="row" style={{ gap: 9, marginBottom: 8 }}>
                  <XCircle size={16} color="var(--red)" style={{ flex: 'none', marginTop: 2 }} />
                  <div className="small bold">
                    <Md text={r.question} />
                  </div>
                </div>
                <div className="small" style={{ marginBottom: 6 }}>
                  <span className="faint">Your answer:</span> {r.response || '—'}
                </div>
                <div className="small" style={{ marginBottom: 8 }}>
                  <span className="faint">Correct:</span> <strong style={{ color: 'var(--green)' }}>{r.correctAnswer}</strong>
                </div>
                <div className="small muted">
                  <Md text={r.explanation} />
                </div>
              </Card>
            ))}
          </>
        )}

        {missed.length === 0 && (
          <Card className="center" style={{ marginTop: 10 }}>
            <CheckCircle2 size={34} color="var(--lime)" style={{ margin: '0 auto 8px' }} />
            <div className="bold">Perfect run</div>
            <div className="small muted">Every question correct. Screenshot this feeling.</div>
          </Card>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
          <Button variant="dark" onClick={() => navigate(`/materials/${id}/quiz`)}>
            <RotateCcw size={15} /> Retake
          </Button>
          <Button onClick={() => navigate(`/materials/${id}`)}>
            <Home size={15} /> Material
          </Button>
        </div>
      </div>
    </Page>
  );
}

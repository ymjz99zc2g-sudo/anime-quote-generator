import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { TrendingUp, Target, Layers, Clock3, AlertTriangle, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Ring, Progress, Stat, Button } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { overallMastery, topicStatuses, weakTopics, labelOf } from '../lib/mastery.js';
import { formatMinutes, timeAgo } from '../lib/utils.js';

export default function MaterialProgress({ materialId }) {
  const { id } = useParams();
  const mid = materialId || id;
  const navigate = useNavigate();
  const { data } = useApp();
  const material = data?.materials?.[mid];

  if (!material) return materialId ? null : <Navigate to="/progress" replace />;

  const mastery = overallMastery(material);
  const statuses = topicStatuses(material);
  const weak = weakTopics(material, 4);
  const quizTotal = statuses.reduce((a, t) => a + (material.progress?.[t.id]?.quizTotal || 0), 0);
  const quizCorrect = statuses.reduce((a, t) => a + (material.progress?.[t.id]?.quizCorrect || 0), 0);
  const cardsKnown = statuses.reduce((a, t) => a + (material.progress?.[t.id]?.cardsKnown || 0), 0);
  const minutes = statuses.reduce((a, t) => a + (material.progress?.[t.id]?.studiedMinutes || 0), 0);

  const groups = {
    strong: statuses.filter((t) => t.mastery >= 0.65),
    developing: statuses.filter((t) => t.mastery >= 0.4 && t.mastery < 0.65),
    weak: statuses.filter((t) => t.mastery < 0.4 && t.mastery > 0.02),
    untouched: statuses.filter((t) => t.mastery <= 0.02),
  };

  return (
    <Page>
      <TopBar title="Progress" backTo={materialId ? '/progress' : `/materials/${mid}`} />
      <div className="scroll">
        <Card className="card-glow">
          <div className="row" style={{ gap: 14 }}>
            <Ring value={mastery / 100} size={80}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>{mastery}%</span>
            </Ring>
            <div style={{ flex: 1 }}>
              <div className="bold" style={{ fontSize: 16 }}>
                {material.name}
              </div>
              <div className="tiny faint" style={{ marginTop: 2 }}>
                {material.subject} · {statuses.length} topics
              </div>
              <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                <Chip className="green">Strong {groups.strong.length}</Chip>
                <Chip className="amber">Developing {groups.developing.length}</Chip>
                <Chip className="red">Weak {groups.weak.length}</Chip>
                <Chip>Not studied {groups.untouched.length}</Chip>
              </div>
            </div>
          </div>
        </Card>

        <div className="row" style={{ gap: 9, marginTop: 12 }}>
          <Stat k="Quizzes" v={`${quizCorrect}/${quizTotal}`} style={{ flex: 1 }} />
          <Stat k="Cards known" v={cardsKnown} style={{ flex: 1 }} />
          <Stat k="Minutes" v={formatMinutes(minutes)} style={{ flex: 1 }} />
        </div>

        {weak.length > 0 && (
          <>
            <div className="section-title">
              <h2>Needs attention</h2>
            </div>
            {weak.map((t) => (
              <Card key={t.id} style={{ marginBottom: 9, borderColor: 'rgba(255,107,107,0.3)' }}>
                <div className="row" style={{ gap: 9 }}>
                  <AlertTriangle size={15} color="var(--red)" style={{ flex: 'none', marginTop: 2 }} />
                  <div style={{ flex: 1 }}>
                    <div className="bold small">{t.title}</div>
                    <div className="tiny faint">
                      Recommended: 10-min review · 5 flashcards · 5-question quiz
                    </div>
                  </div>
                  <Button size="sm" variant="dark" onClick={() => navigate(`/materials/${mid}/topic/${t.id}`)}>
                    Review
                  </Button>
                </div>
              </Card>
            ))}
          </>
        )}

        <div className="section-title">
          <h2>All topics</h2>
        </div>
        {statuses.map((t) => (
          <div key={t.id} style={{ marginBottom: 9 }}>
            <div className="row spread" style={{ marginBottom: 5 }}>
              <span className="small bold">{t.title}</span>
              <Chip
                className={
                  t.mastery >= 0.85 ? 'lime' : t.mastery >= 0.65 ? 'green' : t.mastery >= 0.4 ? 'amber' : t.mastery > 0.02 ? 'cyan' : ''
                }
                style={{ fontSize: 10 }}
              >
                {labelOf(t.mastery)}
              </Chip>
            </div>
            <Progress value={t.mastery * 100} tint={t.mastery >= 0.65 ? '' : t.mastery >= 0.4 ? 'amber' : 'red'} />
          </div>
        ))}

        {(material.quizHistory || []).length > 0 && (
          <>
            <div className="section-title">
              <h2>Recent quizzes</h2>
            </div>
            {material.quizHistory.slice(0, 5).map((h, i) => (
              <div key={i} className="check-row">
                <Target size={15} color={h.correct / h.total >= 0.6 ? 'var(--lime)' : 'var(--red)'} />
                <span className="small" style={{ flex: 1 }}>
                  {h.correct}/{h.total} correct
                </span>
                <span className="tiny faint">{timeAgo(h.ts)}</span>
              </div>
            ))}
          </>
        )}
      </div>
    </Page>
  );
}

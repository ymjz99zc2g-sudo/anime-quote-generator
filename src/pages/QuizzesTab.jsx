import { useNavigate } from 'react-router-dom';
import { Target, ChevronRight, Play } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Button, Empty, Chip } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';
import { SUBJECT_EMOJI, timeAgo } from '../lib/utils.js';

export default function QuizzesTab() {
  const { data } = useApp();
  const navigate = useNavigate();
  const materials = Object.values(data?.materials || {}).sort((a, b) => b.uploadedAt - a.uploadedAt);

  const history = materials
    .flatMap((m) => (m.quizHistory || []).map((h) => ({ ...h, materialName: m.name, materialId: m.id })))
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 8);

  return (
    <Page>
      <div className="topbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700 }}>Quizzes</div>
          <div className="tiny faint">Test yourself on your materials</div>
        </div>
      </div>

      <PullToRefresh onRefresh={async () => {}}>
        <div style={{ padding: '14px 16px 90px' }}>
          {materials.length === 0 ? (
            <Empty
              icon={<Target size={30} />}
              title="No quizzes yet"
              sub="Upload a material first — then generate a quiz from it in one tap."
            />
          ) : (
            <>
              <div className="section-title" style={{ marginTop: 4 }}>
                <h2>Start a quiz</h2>
              </div>
              {materials.map((m) => {
                const last = m.quizHistory?.[0];
                return (
                  <Card key={m.id} style={{ marginBottom: 10 }}>
                    <div className="row" style={{ gap: 12 }}>
                      <div style={{ fontSize: 24 }}>{SUBJECT_EMOJI[m.subject] || '📚'}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="bold" style={{ fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {m.name}
                        </div>
                        <div className="tiny faint" style={{ marginTop: 2 }}>
                          {m.estimates?.quizQuestions || 0} questions available
                        </div>
                        {last && (
                          <div style={{ marginTop: 7 }}>
                            <Chip className={last.correct / last.total >= 0.6 ? 'green' : 'red'}>
                              Last: {last.correct}/{last.total} · {timeAgo(last.ts)}
                            </Chip>
                          </div>
                        )}
                      </div>
                      <button className="icon-btn" style={{ background: 'var(--lime)', color: 'var(--lime-ink)', border: 'none' }} onClick={() => navigate(`/materials/${m.id}/quiz`)} aria-label="Start quiz">
                        <Play size={16} />
                      </button>
                    </div>
                  </Card>
                );
              })}

              {history.length > 0 && (
                <>
                  <div className="section-title">
                    <h2>Recent scores</h2>
                  </div>
                  {history.map((h, i) => (
                    <div key={i} className="check-row" style={{ cursor: 'pointer' }} onClick={() => navigate(`/materials/${h.materialId}/quiz`)}>
                      <div style={{ flex: 1 }}>
                        <div className="small bold">{h.materialName}</div>
                        <div className="tiny faint">{timeAgo(h.ts)}</div>
                      </div>
                      <Chip className={h.correct / h.total >= 0.6 ? 'green' : 'red'}>
                        {h.correct}/{h.total}
                      </Chip>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </PullToRefresh>
    </Page>
  );
}

import { useNavigate } from 'react-router-dom';
import { TrendingUp, Flame, Zap, ChevronRight, AlertTriangle, Target, Clock3 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button, Progress, Stat, Empty } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';
import { currentStreak, levelFor } from '../lib/gamification.js';
import { overallMastery, weakTopics, topicStatuses } from '../lib/mastery.js';
import { formatMinutes, SUBJECT_EMOJI } from '../lib/utils.js';

export default function ProgressTab() {
  const { data } = useApp();
  const navigate = useNavigate();
  const materials = Object.values(data?.materials || {}).sort((a, b) => b.uploadedAt - a.uploadedAt);

  const streak = currentStreak(data?.activityDates || []);
  const lvl = levelFor(data?.xp || 0);
  const stats = data?.stats || {};
  const totalMinutes = materials.reduce(
    (a, m) => a + (m.topics || []).reduce((x, t) => x + (m.progress?.[t.id]?.studiedMinutes || 0), 0),
    0
  );

  const weakAcross = materials
    .flatMap((m) => weakTopics(m, 3).map((t) => ({ ...t, material: m })))
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 5);

  return (
    <Page>
      <div className="topbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700 }}>Progress</div>
          <div className="tiny faint">Mastery across everything</div>
        </div>
      </div>

      <PullToRefresh onRefresh={async () => {}}>
        <div style={{ padding: '14px 16px 90px' }}>
          <div className="row" style={{ gap: 9 }}>
            <Stat k="Level" v={lvl.level} className="" style={{ flex: 1 }} />
            <Stat k="Streak" v={`${streak}d`} style={{ flex: 1 }} />
            <Stat k="Study time" v={formatMinutes(totalMinutes)} style={{ flex: 1 }} />
          </div>

          <Card className="card-glow" style={{ marginTop: 12 }}>
            <div className="row" style={{ gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  background: 'rgba(200,240,75,0.12)',
                  border: '1px solid rgba(200,240,75,0.3)',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--lime)',
                }}
              >
                <Zap size={19} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="bold small">Total XP</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22 }}>{data?.xp || 0}</div>
                <Progress value={lvl.pct * 100} style={{ marginTop: 8, height: 6 }} />
                <div className="tiny faint" style={{ marginTop: 5 }}>
                  {lvl.next - (data?.xp || 0)} XP to level {lvl.level + 1}
                </div>
              </div>
            </div>
          </Card>

          {weakAcross.length > 0 && (
            <>
              <div className="section-title">
                <h2>Needs attention</h2>
              </div>
              {weakAcross.map((t) => (
                <Card key={t.id} style={{ marginBottom: 9, borderColor: 'rgba(255,107,107,0.3)' }}>
                  <div className="row" style={{ gap: 9 }}>
                    <AlertTriangle size={15} color="var(--red)" style={{ flex: 'none', marginTop: 2 }} />
                    <div style={{ flex: 1 }}>
                      <div className="bold small">{t.title}</div>
                      <div className="tiny faint">{t.material.name}</div>
                    </div>
                    <Button size="sm" variant="dark" onClick={() => navigate(`/materials/${t.material.id}/topic/${t.id}`)}>
                      Review
                    </Button>
                  </div>
                </Card>
              ))}
            </>
          )}

          <div className="section-title">
            <h2>Subjects</h2>
          </div>
          {materials.length === 0 ? (
            <Empty icon={<TrendingUp size={30} />} title="Nothing to track yet" sub="Upload a material and your mastery appears here." />
          ) : (
            materials.map((m) => {
              const mastery = overallMastery(m);
              const statuses = topicStatuses(m);
              const counts = {
                strong: statuses.filter((t) => t.mastery >= 0.65).length,
                developing: statuses.filter((t) => t.mastery >= 0.4 && t.mastery < 0.65).length,
                weak: statuses.filter((t) => t.mastery < 0.4 && t.mastery > 0.02).length,
              };
              return (
                <Card key={m.id} style={{ marginBottom: 10, cursor: 'pointer' }} onClick={() => navigate(`/materials/${m.id}/progress`)}>
                  <div className="row" style={{ gap: 12 }}>
                    <div style={{ fontSize: 26 }}>{SUBJECT_EMOJI[m.subject] || '📚'}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="bold" style={{ fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.name}
                      </div>
                      <div className="row" style={{ gap: 8, marginTop: 7 }}>
                        <Progress value={mastery} style={{ flex: 1, height: 6 }} tint={mastery >= 65 ? '' : mastery >= 40 ? 'amber' : 'red'} />
                        <span className="tiny" style={{ color: 'var(--lime)', fontWeight: 700 }}>
                          {mastery}%
                        </span>
                      </div>
                      <div className="row" style={{ gap: 7, marginTop: 8, flexWrap: 'wrap' }}>
                        {counts.strong > 0 && <Chip className="green">Strong {counts.strong}</Chip>}
                        {counts.developing > 0 && <Chip className="amber">Developing {counts.developing}</Chip>}
                        {counts.weak > 0 && <Chip className="red">Weak {counts.weak}</Chip>}
                      </div>
                    </div>
                    <ChevronRight size={17} color="var(--faint)" />
                  </div>
                </Card>
              );
            })
          )}

          <div className="tiny faint center" style={{ marginTop: 18 }}>
            <Target size={11} style={{ verticalAlign: -1 }} /> Mastery is based on quiz accuracy, flashcards and study time — not
            just reading.
          </div>
        </div>
      </PullToRefresh>
    </Page>
  );
}

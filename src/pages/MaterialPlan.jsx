import { useState } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { CalendarDays, Plus, RotateCcw, Flame, Check, ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button, Progress } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { Sheet, SheetOption } from '../components/BottomSheet.jsx';
import { generatePlan, planProgress, ACTIVITY_META } from '../lib/plan.js';
import { weakTopics } from '../lib/mastery.js';
import { addDays, todayStr, cx } from '../lib/utils.js';

export default function MaterialPlan({ materialId, embedded = false }) {
  const { id } = useParams();
  const mid = materialId || id;
  const navigate = useNavigate();
  const { data, updateMaterial, touchActivity, awardXp, toast } = useApp();
  const material = data?.materials?.[mid];

  const [examDate, setExamDate] = useState(material?.examDate || addDays(todayStr(), 14));
  const [dailyMinutes, setDailyMinutes] = useState(material?.dailyMinutes || 30);
  const [days, setDays] = useState(null);
  const [regenOpen, setRegenOpen] = useState(false);

  if (!material) return materialId ? null : <Navigate to="/plan" replace />;

  const plan = material.plan;
  const weak = weakTopics(material);
  const shownDays = days || plan?.days || null;
  const prog = planProgress(plan);

  const generate = () => {
    if (!examDate) {
      toast('Pick an exam date first', 'error');
      return;
    }
    const p = generatePlan(material, { examDate, dailyMinutes, weakTopicIds: weak.map((t) => t.id) });
    updateMaterial(mid, { plan: p, examDate, dailyMinutes });
    setDays(null);
    toast('Study plan created', 'success');
  };

  const toggleDay = (dayIdx, itemIdx) => {
    if (!plan || !shownDays) return;
    const wasDone = shownDays[dayIdx].items[itemIdx].done;
    const next = shownDays.map((d, i) =>
      i !== dayIdx ? d : { ...d, items: d.items.map((it, j) => (j !== itemIdx ? it : { ...it, done: !it.done })) }
    );
    setDays(next); // optimistic
    try {
      updateMaterial(mid, { plan: { ...plan, days: next } });
      if (!wasDone) {
        const it = next[dayIdx].items[itemIdx];
        touchActivity(it.minutes || 10);
        if (next[dayIdx].items.every((x) => x.done)) awardXp(10, 'Day complete');
      }
    } catch {
      setDays(plan.days); // rollback
      toast('Could not save your plan', 'error');
    }
  };

  const daysLeft = Math.max(0, Math.round((new Date(`${examDate}T12:00:00`) - new Date(`${todayStr()}T12:00:00`)) / 86400000));

  const body = (
    <>
      <div className="scroll">
        <Card className="card-glow">
          <div className="row" style={{ gap: 12 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 15,
                background: 'rgba(154,140,255,0.12)',
                border: '1px solid rgba(154,140,255,0.3)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--violet)',
              }}
            >
              <CalendarDays size={21} />
            </div>
            <div style={{ flex: 1 }}>
              <div className="bold" style={{ fontSize: 16 }}>
                {material.name}
              </div>
              {plan ? (
                <div className="tiny faint" style={{ marginTop: 2 }}>
                  {daysLeft === 0 ? 'Exam is today' : `${daysLeft} days until exam`} · {plan.days.length} day plan ·{' '}
                  {prog.done}/{prog.total} done
                </div>
              ) : (
                <div className="tiny faint" style={{ marginTop: 2 }}>
                  When do you need to learn this by?
                </div>
              )}
            </div>
          </div>

          {plan && (
            <div style={{ marginTop: 12 }}>
              <Progress value={prog.pct} tint="violet" />
            </div>
          )}
        </Card>

        {!plan ? (
          <>
            <div className="section-title">
              <h2>Exam date</h2>
            </div>
            <input
              type="date"
              className="input"
              value={examDate}
              min={todayStr()}
              onChange={(e) => setExamDate(e.target.value)}
              style={{ marginBottom: 18, colorScheme: 'dark' }}
            />

            <div className="section-title">
              <h2>Available study time</h2>
            </div>
            <div className="seg" style={{ marginBottom: 18 }}>
              {[
                [15, '15 min/day'],
                [30, '30 min/day'],
                [60, '1 hour/day'],
                [120, '2+ hours/day'],
              ].map(([v, label]) => (
                <button key={v} className={cx(dailyMinutes === v && 'active')} onClick={() => setDailyMinutes(v)}>
                  {label.replace('/day', '')}
                </button>
              ))}
            </div>

            {weak.length > 0 && (
              <>
                <div className="section-title">
                  <h2>Auto-review</h2>
                </div>
                <div className="row" style={{ gap: 7, flexWrap: 'wrap', marginBottom: 18 }}>
                  {weak.slice(0, 4).map((t) => (
                    <Chip key={t.id} className="amber">
                      {t.title}
                    </Chip>
                  ))}
                </div>
                <div className="tiny faint" style={{ marginBottom: 18 }}>
                  LOCKIN will schedule extra review for your weakest topics automatically.
                </div>
              </>
            )}

            <Button onClick={generate}>
              <Plus size={16} /> Generate my plan
            </Button>
          </>
        ) : (
          <>
            <div className="row spread" style={{ marginTop: 8, marginBottom: 10 }}>
              <span className="bold small">YOUR {plan.days.length}-DAY PLAN</span>
              <button className="tiny" style={{ color: 'var(--lime)', fontWeight: 700 }} onClick={() => setRegenOpen(true)}>
                <RotateCcw size={12} style={{ verticalAlign: -1 }} /> Regenerate
              </button>
            </div>

            {shownDays.map((d, di) => {
              const allDone = d.items.every((it) => it.done);
              return (
                <div key={di} className="day-card">
                  <div className="row spread" style={{ marginBottom: 8 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <span className="tiny faint" style={{ fontWeight: 700, letterSpacing: '0.06em' }}>
                        DAY {di + 1}
                      </span>
                      <span className="tiny faint">{d.label}</span>
                    </div>
                    {allDone && <Chip className="lime">Done</Chip>}
                  </div>
                  {d.items.map((it, ii) => {
                    const meta = ACTIVITY_META[it.activity] || { icon: Check, tint: 'lime' };
                    const Icon = meta.icon;
                    return (
                      <button
                        key={it.id}
                        className={cx('check-row', it.done && 'done')}
                        style={{ width: '100%', textAlign: 'left', cursor: 'pointer', marginBottom: 7 }}
                        onClick={() => toggleDay(di, ii)}
                      >
                        <span className="box">
                          <Check size={13} />
                        </span>
                        <span className="txt small" style={{ flex: 1 }}>
                          <span className="bold">{it.title}</span>
                          <span className="faint"> · {it.activity} · {it.minutes}m</span>
                        </span>
                        <Icon size={15} color={meta.tint === 'lime' ? 'var(--lime)' : meta.tint === 'amber' ? 'var(--amber)' : meta.tint === 'violet' ? 'var(--violet)' : 'var(--pink)'} />
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </>
        )}
      </div>

      <Sheet open={regenOpen} onClose={() => setRegenOpen(false)} title="Regenerate plan?">
        <p className="small muted" style={{ marginBottom: 14 }}>
          Your completed days will be kept where possible. Weak topics will be rescheduled first.
        </p>
        <SheetOption
          onClick={() => {
            generate();
            setRegenOpen(false);
          }}
        >
          <RotateCcw size={16} /> Regenerate
        </SheetOption>
      </Sheet>
    </>
  );

  if (embedded) return body;

  return (
    <Page>
      <TopBar title="Study plan" backTo={`/materials/${mid}`} />
      {body}
    </Page>
  );
}

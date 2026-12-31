import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Flame,
  Zap,
  ChevronRight,
  Target,
  Layers,
  CalendarDays,
  Sparkles,
  Upload,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Progress, SectionTitle, Avatar, Button, Empty } from '../components/ui.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';
import UploadModal from '../components/UploadModal.jsx';
import Carousel from '../components/Carousel.jsx';
import { currentStreak, levelFor } from '../lib/gamification.js';
import { weakTopics, nextStudyTopic, overallMastery } from '../lib/mastery.js';
import { greeting, firstName, formatMinutes, todayStr, SUBJECT_EMOJI, timeAgo, cx } from '../lib/utils.js';

function computeNextAction(materials) {
  for (const m of materials) {
    const t = nextStudyTopic(m);
    if (t && t.status === 'NOT STARTED') {
      return {
        material: m,
        topic: t,
        reason: `“${t.title}” is the next step in your ${m.subject} path.`,
        minutes: t.estMinutes || 10,
        to: `/materials/${m.id}/topic/${t.id}`,
      };
    }
  }
  for (const m of materials) {
    const w = weakTopics(m, 1)[0];
    if (w) {
      return {
        material: m,
        topic: w,
        reason: `“${w.title}” is your weakest topic (${Math.round(w.mastery * 100)}%). A short review will lock it in.`,
        minutes: 10,
        to: `/materials/${m.id}/topic/${w.id}`,
      };
    }
  }
  if (materials.length) {
    const m = materials[0];
    const t = nextStudyTopic(m);
    if (t) {
      return {
        material: m,
        topic: t,
        reason: `Keep your streak going with “${t.title}”.`,
        minutes: t.estMinutes || 10,
        to: `/materials/${m.id}/topic/${t.id}`,
      };
    }
  }
  return null;
}

function computeTodayItems(materials) {
  const today = todayStr();
  const items = [];
  materials.forEach((m) => {
    (m.plan?.days || []).forEach((d) => {
      if (d.date === today) {
        d.items.forEach((it) => items.push({ ...it, materialId: m.id, materialName: m.name }));
      }
    });
  });
  return items;
}

export default function Home() {
  const { user, data } = useApp();
  const navigate = useNavigate();
  const [uploadOpen, setUploadOpen] = useState(false);

  if (!data) return null;

  const materials = Object.values(data.materials).sort((a, b) => b.uploadedAt - a.uploadedAt);
  const streak = currentStreak(data.activityDates);
  const lvl = levelFor(data.xp);
  const quests = data.quests?.items || [];
  const action = computeNextAction(materials);
  const todayItems = computeTodayItems(materials);
  const todayMinutes = todayItems.reduce((a, x) => a + x.minutes, 0);

  const refresh = async () => {
    await new Promise((r) => setTimeout(r, 700));
  };

  return (
    <Page>
      <div className="topbar" style={{ justifyContent: 'space-between' }}>
        <div className="row" style={{ gap: 10 }}>
          <Avatar name={user.name} color={user.avatarColor} />
          <div>
            <div className="tiny faint">{greeting()},</div>
            <div className="bold" style={{ fontFamily: 'var(--font-display)' }}>
              {firstName(user.name)}
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Chip className={streak > 0 ? 'amber' : ''}>
            <Flame size={13} /> {streak}
          </Chip>
          <Chip className="lime">
            <Zap size={13} /> Lv {lvl.level}
          </Chip>
        </div>
      </div>

      <div style={{ padding: '12px 16px 0', flex: 'none' }}>
        <div style={{ position: 'relative', height: 116, borderRadius: 18, overflow: 'hidden', border: '1px solid var(--line)' }}>
          <Carousel images={['/images/hero-girl.jpg', '/images/hero-boy.jpg']} interval={4000} style={{ width: '100%', height: '100%' }} />
          <div
            style={{
              position: 'absolute',
              left: 12,
              bottom: 10,
              background: 'rgba(7,11,18,0.72)',
              backdropFilter: 'blur(6px)',
              borderRadius: 10,
              padding: '5px 10px',
            }}
          >
            <span className="grad-text" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, letterSpacing: '0.06em' }}>
              LOCK IN. LEARN.
            </span>
          </div>
        </div>
      </div>

      <PullToRefresh onRefresh={refresh}>
        <div style={{ padding: '14px 16px 90px' }}>
          <div className="row" style={{ gap: 10, marginBottom: 4 }}>
            <div className="bar" style={{ flex: 1 }}>
              <i style={{ width: `${lvl.pct * 100}%` }} />
            </div>
            <span className="tiny faint">
              {data.xp} XP · next {lvl.next}
            </span>
          </div>

          {action ? (
            <Card className="card-glow" style={{ marginTop: 12 }}>
              <div className="row" style={{ gap: 8, marginBottom: 10 }}>
                <Sparkles size={15} color="var(--lime)" />
                <span className="tiny faint" style={{ letterSpacing: '0.08em', fontWeight: 700 }}>
                  YOUR NEXT BEST ACTION
                </span>
              </div>
              <div style={{ fontSize: 17, fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                {action.topic.title}
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                {action.reason}
              </div>
              <div style={{ marginTop: 14 }}>
                <Button size="sm" onClick={() => navigate(action.to)}>
                  Start · {formatMinutes(action.minutes)} <ChevronRight size={15} />
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="card-glow center" style={{ marginTop: 12 }}>
              <div style={{ fontSize: 32 }}>📄</div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, marginTop: 6 }}>
                GOT A PDF?
              </div>
              <p className="small muted" style={{ marginTop: 4 }}>
                Drop it here. LOCKIN turns it into topics, quizzes, flashcards and a study plan.
              </p>
              <div style={{ marginTop: 14 }}>
                <Button size="sm" onClick={() => setUploadOpen(true)}>
                  <Upload size={15} /> Upload material
                </Button>
              </div>
            </Card>
          )}

          <Card style={{ marginTop: 12 }}>
            <div className="row spread" style={{ marginBottom: 8 }}>
              <span className="bold small">Daily quests</span>
              <span className="tiny faint">{todayStr()}</span>
            </div>
            {quests.map((q) => (
              <div key={q.id} className="row" style={{ gap: 10, padding: '7px 0' }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 10,
                    background: q.claimed ? 'rgba(200,240,75,0.15)' : 'var(--card-2)',
                    border: `1px solid ${q.claimed ? 'rgba(200,240,75,0.4)' : 'var(--line-2)'}`,
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--lime)',
                    flex: 'none',
                  }}
                >
                  {q.claimed ? <Check size={14} /> : <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)' }}>{q.xp}</span>}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="small" style={{ fontWeight: 600, opacity: q.claimed ? 0.6 : 1 }}>
                    {q.text}
                  </div>
                  <Progress value={(q.progress / q.target) * 100} style={{ marginTop: 6, height: 5 }} />
                </div>
                <span className="tiny faint">
                  {q.progress}/{q.target}
                </span>
              </div>
            ))}
          </Card>

          {todayItems.length > 0 && (
            <Card style={{ marginTop: 12 }}>
              <div className="row spread" style={{ marginBottom: 6 }}>
                <span className="bold small">TODAY'S LOCKIN PLAN</span>
                <span className="tiny faint">{formatMinutes(todayMinutes)}</span>
              </div>
              {todayItems.map((it, i) => (
                <div key={i} className="row" style={{ gap: 10, padding: '6px 0' }}>
                  <span className="tiny faint" style={{ width: 74, flex: 'none' }}>
                    {it.activity}
                  </span>
                  <span className="small" style={{ flex: 1, opacity: it.done ? 0.5 : 1 }}>
                    {it.title}
                  </span>
                  <span className="tiny faint">{it.minutes}m</span>
                </div>
              ))}
              <div style={{ marginTop: 10 }}>
                <Button variant="dark" size="sm" onClick={() => navigate('/plan')}>
                  View full plan
                </Button>
              </div>
            </Card>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
            {[
              { icon: Upload, label: 'Upload', fn: () => setUploadOpen(true) },
              { icon: Target, label: 'Quizzes', fn: () => navigate('/quiz') },
              { icon: Layers, label: 'Flashcards', fn: () => navigate('/flashcards') },
              { icon: CalendarDays, label: 'Study plan', fn: () => navigate('/plan') },
            ].map((a) => {
              const Icon = a.icon;
              return (
                <button
                  key={a.label}
                  onClick={a.fn}
                  className="card"
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 14px', cursor: 'pointer' }}
                >
                  <Icon size={18} color="var(--lime)" />
                  <span className="bold small">{a.label}</span>
                </button>
              );
            })}
          </div>

          {materials.length > 0 && (
            <SectionTitle title="Continue learning" linkText="All materials" onLink={() => navigate('/materials')} />
          )}

          {materials.map((m) => {
            const mastery = overallMastery(m);
            const last = m.topics?.reduce((acc, t) => {
              const p = m.progress?.[t.id];
              return p?.lastStudied && p.lastStudied > acc ? p.lastStudied : acc;
            }, 0);
            return (
              <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                <Card
                  style={{ marginBottom: 10, cursor: 'pointer', display: 'flex', gap: 13, alignItems: 'center' }}
                  onClick={() => navigate(`/materials/${m.id}`)}
                >
                  <div style={{ fontSize: 26 }}>{SUBJECT_EMOJI[m.subject] || '📚'}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="bold" style={{ fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.name}
                    </div>
                    <div className="tiny faint" style={{ marginTop: 2 }}>
                      {m.subject} · {m.topics?.length || 0} topics{m.pageCount ? ` · ${m.pageCount} pages` : ''}
                    </div>
                    <div className="row" style={{ gap: 8, marginTop: 7 }}>
                      <div className="bar" style={{ flex: 1, height: 5 }}>
                        <i style={{ width: `${mastery}%` }} />
                      </div>
                      <span className="tiny" style={{ color: 'var(--lime)', fontWeight: 700 }}>
                        {mastery}%
                      </span>
                    </div>
                  </div>
                  <div className="col" style={{ alignItems: 'flex-end', gap: 4, flex: 'none' }}>
                    <ChevronRight size={17} color="var(--faint)" />
                    {last ? <span className="tiny faint">{timeAgo(last)}</span> : <span className="tiny faint">new</span>}
                  </div>
                </Card>
              </motion.div>
            );
          })}

          {materials.length === 0 && (
            <Empty
              icon={<Upload size={30} />}
              title="No materials yet"
              sub="Upload your first PDF or notes and LOCKIN will build your learning path."
              action={
                <Button onClick={() => setUploadOpen(true)}>
                  <Upload size={16} /> Upload material
                </Button>
              }
            />
          )}
        </div>
      </PullToRefresh>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={(m) => navigate(`/materials/${m.id}`)} />
    </Page>
  );
}

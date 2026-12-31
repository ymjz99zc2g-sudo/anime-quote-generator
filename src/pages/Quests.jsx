import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Trophy,
  Check,
  Lock,
  Upload,
  Target,
  Crown,
  Zap,
  Layers,
  Gem,
  Medal,
  LibraryBig,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Progress, Avatar } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { currentStreak, leaderboard, ACHIEVEMENTS } from '../lib/gamification.js';
import { addDays, todayStr } from '../lib/utils.js';

const ACHV_ICONS = {
  Upload,
  Target,
  Crown,
  Flame,
  Zap,
  Layers,
  Gem,
  Trophy,
  Medal,
  Library: LibraryBig,
};

export default function Quests() {
  const { user, data } = useApp();
  const navigate = useNavigate();

  const streak = currentStreak(data?.activityDates || []);
  const quests = data?.quests?.items || [];
  const board = leaderboard(data || {}, user?.name || 'You');
  const myRank = board.findIndex((r) => r.you) + 1;
  const week = Array.from({ length: 7 }, (_, i) => addDays(todayStr(), i - 6));
  const activeDays = new Set(data?.activityDates || []);

  return (
    <Page>
      <TopBar title="Quests & leaderboard" backTo="/" />
      <div className="scroll">
        <Card className="card-glow">
          <div className="row spread">
            <div className="row" style={{ gap: 10 }}>
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 15,
                  background: 'rgba(255,194,75,0.12)',
                  border: '1px solid rgba(255,194,75,0.35)',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--amber)',
                }}
              >
                <Flame size={21} />
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20 }}>
                  {streak}-day streak
                </div>
                <div className="tiny faint">{streak >= 7 ? 'Fully locked in' : 'Keep it alive — study anything today'}</div>
              </div>
            </div>
          </div>
          <div className="row" style={{ gap: 6, marginTop: 14, justifyContent: 'space-between' }}>
            {week.map((d, i) => (
              <div key={d} className={`streak-dot ${activeDays.has(d) ? 'on' : ''}`}>
                {i === 6 ? 'T' : d.slice(8)}
              </div>
            ))}
          </div>
        </Card>

        <div className="section-title">
          <h2>Daily quests</h2>
          <span className="tiny faint">resets midnight</span>
        </div>
        {quests.map((q) => (
          <div key={q.id} className="check-row" style={{ cursor: 'default' }}>
            <span className="box" style={q.claimed ? undefined : { background: 'var(--card-2)' }}>
              {q.claimed && <Check size={13} />}
            </span>
            <div style={{ flex: 1 }}>
              <div className="small bold" style={{ opacity: q.claimed ? 0.6 : 1 }}>
                {q.text}
              </div>
              <Progress value={(q.progress / q.target) * 100} style={{ marginTop: 6, height: 5 }} tint={q.claimed ? 'violet' : ''} />
            </div>
            <Chip className={q.claimed ? 'lime' : 'violet'}>+{(q.xp)}</Chip>
          </div>
        ))}

        <div className="section-title">
          <h2>Leaderboard</h2>
          <span className="tiny faint">you are #{myRank}</span>
        </div>
        {board.map((r, i) => (
          <div key={r.name} className={`board-row ${r.you ? 'you' : ''}`}>
            <span className="tiny faint" style={{ width: 20, fontWeight: 700 }}>
              {i + 1}
            </span>
            <Avatar name={r.name} color={r.color} size={36} />
            <span className="small bold" style={{ flex: 1 }}>
              {r.you ? 'You' : r.name}
            </span>
            <span className="tiny" style={{ color: 'var(--lime)', fontWeight: 700 }}>
              {r.xp} XP
            </span>
          </div>
        ))}

        <div className="section-title">
          <h2>Achievements</h2>
          <span className="tiny faint">
            {(data?.achievements || []).length}/{ACHIEVEMENTS.length}
          </span>
        </div>
        {ACHIEVEMENTS.map((a) => {
          const unlocked = (data?.achievements || []).includes(a.id);
          const Icon = ACHV_ICONS[a.icon] || Medal;
          return (
            <div key={a.id} className={`achv ${unlocked ? 'on' : ''}`}>
              <span className="ic">{unlocked ? <Icon size={18} /> : <Lock size={16} color="var(--faint)" />}</span>
              <div style={{ flex: 1 }}>
                <div className="small bold">{a.name}</div>
                <div className="tiny faint">{a.desc}</div>
              </div>
              {a.xp > 0 && <Chip className={unlocked ? 'lime' : ''}>+{a.xp}</Chip>}
            </div>
          );
        })}

        <div style={{ marginTop: 16 }}>
          <button className="tiny" style={{ color: 'var(--lime)', fontWeight: 700 }} onClick={() => navigate('/')}>
            Keep grinding →
          </button>
        </div>
      </div>
    </Page>
  );
}

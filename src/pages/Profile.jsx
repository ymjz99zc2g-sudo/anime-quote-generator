import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  Trash2,
  ChevronRight,
  Zap,
  Target,
  BookOpen,
  Bell,
  Info,
  ShieldCheck,
  FolderInput,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button, Progress, Avatar } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { Sheet, SheetOption } from '../components/BottomSheet.jsx';
import { levelFor } from '../lib/gamification.js';
import { cx } from '../lib/utils.js';

export default function Profile() {
  const { user, data, logout, deleteAccount, updateData, deleteMaterial, toast } = useApp();
  const navigate = useNavigate();
  const [goalSheet, setGoalSheet] = useState(false);
  const [levelSheet, setLevelSheet] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);

  if (!user || !data) return null;

  const lvl = levelFor(data.xp);
  const settings = data.settings || {};
  const materials = Object.values(data.materials || {});

  const setSetting = (k, v) => updateData((d) => ({ ...d, settings: { ...d.settings, [k]: v } }));

  const wipeMaterials = async () => {
    for (const m of materials) {
      await deleteMaterial(m.id);
    }
    setWipeOpen(false);
    toast('All materials deleted', 'success');
  };

  const confirmDeleteAccount = async () => {
    setDeleteOpen(false);
    await deleteAccount();
    navigate('/', { replace: true });
  };

  return (
    <Page>
      <div className="topbar">
        <div className="title">Profile & settings</div>
      </div>
      <div className="scroll">
        <Card className="card-glow">
          <div className="row" style={{ gap: 14 }}>
            <Avatar name={user.name} color={user.avatarColor} size={56} />
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>{user.name}</div>
              <div className="tiny faint">{user.email}</div>
              <div className="row" style={{ gap: 8, marginTop: 8 }}>
                <Chip className="lime">
                  <Zap size={12} /> Level {lvl.level}
                </Chip>
                <Chip>{data.xp} XP</Chip>
              </div>
            </div>
          </div>
          <Progress value={lvl.pct * 100} style={{ marginTop: 14 }} />
          <div className="tiny faint" style={{ marginTop: 5 }}>
            {lvl.next - data.xp} XP to level {lvl.level + 1}
          </div>
        </Card>

        <div className="section-title">
          <h2>Preferences</h2>
        </div>
        <Card style={{ padding: 6 }}>
          <button className="row spread" style={{ width: '100%', padding: '12px 10px', cursor: 'pointer' }} onClick={() => setGoalSheet(true)}>
            <span className="row small bold" style={{ gap: 10 }}>
              <Target size={16} color="var(--lime)" /> Daily study goal
            </span>
            <span className="row" style={{ gap: 6 }}>
              <span className="small muted">{settings.dailyGoal || 30} min</span>
              <ChevronRight size={15} color="var(--faint)" />
            </span>
          </button>
          <button className="row spread" style={{ width: '100%', padding: '12px 10px', cursor: 'pointer' }} onClick={() => setLevelSheet(true)}>
            <span className="row small bold" style={{ gap: 10 }}>
              <BookOpen size={16} color="var(--violet)" /> Default explanation
            </span>
            <span className="row" style={{ gap: 6 }}>
              <span className="small muted" style={{ textTransform: 'capitalize' }}>{settings.explanationLevel || 'simple'}</span>
              <ChevronRight size={15} color="var(--faint)" />
            </span>
          </button>
          <button className="row spread" style={{ width: '100%', padding: '12px 10px', cursor: 'pointer' }} onClick={() => setSetting('sound', !settings.sound)}>
            <span className="row small bold" style={{ gap: 10 }}>
              <Bell size={16} color="var(--cyan)" /> Sounds
            </span>
            <span
              style={{
                width: 42,
                height: 24,
                borderRadius: 99,
                background: settings.sound === false ? 'var(--card-2)' : 'var(--lime)',
                position: 'relative',
                transition: 'background .2s ease',
                border: '1px solid var(--line-2)',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 2,
                  left: settings.sound === false ? 2 : 20,
                  width: 18,
                  height: 18,
                  borderRadius: 99,
                  background: '#0b0f16',
                  transition: 'left .2s ease',
                }}
              />
            </span>
          </button>
        </Card>

        <div className="section-title">
          <h2>Storage & privacy</h2>
        </div>
        <Card style={{ padding: 6 }}>
          <div className="row spread" style={{ padding: '12px 10px' }}>
            <span className="row small bold" style={{ gap: 10 }}>
              <FolderInput size={16} color="var(--amber)" /> Materials stored
            </span>
            <span className="small muted">{materials.length}/20</span>
          </div>
          <div className="row" style={{ gap: 9, padding: '4px 10px 12px' }}>
            <ShieldCheck size={15} color="var(--green)" style={{ flex: 'none', marginTop: 2 }} />
            <div className="tiny faint">
              Files and extracted content stay in your account storage. Deleting a material removes its extracted data too.
            </div>
          </div>
          <div style={{ padding: '0 10px 12px' }}>
            <Button variant="ghost" size="sm" onClick={() => setWipeOpen(true)}>
              Delete all materials
            </Button>
          </div>
        </Card>

        <div className="section-title">
          <h2>Account</h2>
        </div>
        <Card style={{ padding: 6 }}>
          <div style={{ padding: '4px 10px 12px' }}>
            <Button variant="dark" size="sm" onClick={() => setSignOutOpen(true)}>
              <LogOut size={15} /> Sign out
            </Button>
          </div>
          <div style={{ padding: '0 10px 12px' }}>
            <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={15} /> Delete account
            </Button>
          </div>
        </Card>

        <div className="tiny faint center" style={{ margin: '22px 0 6px' }}>
          <Info size={11} style={{ verticalAlign: -1 }} /> LOCKIN Learning Vault · v1.0 · Made for students who lock in.
        </div>
      </div>

      <Sheet open={goalSheet} onClose={() => setGoalSheet(false)} title="Daily study goal">
        {[10, 15, 20, 30, 45, 60].map((m) => (
          <SheetOption
            key={m}
            active={(settings.dailyGoal || 30) === m}
            onClick={() => {
              setSetting('dailyGoal', m);
              setGoalSheet(false);
            }}
          >
            {m} minutes / day
          </SheetOption>
        ))}
      </Sheet>

      <Sheet open={levelSheet} onClose={() => setLevelSheet(false)} title="Default explanation level">
        {[
          ['quick', 'Quick', 'A few sentences'],
          ['simple', 'Simple', 'Plain language, first-time learner'],
          ['detailed', 'Detailed', 'Full depth with examples'],
        ].map(([k, label, sub]) => (
          <SheetOption
            key={k}
            active={(settings.explanationLevel || 'simple') === k}
            onClick={() => {
              setSetting('explanationLevel', k);
              setLevelSheet(false);
            }}
          >
            <span style={{ flex: 1, textAlign: 'left' }}>
              <span className="bold">{label}</span>
              <span className="tiny faint" style={{ display: 'block' }}>
                {sub}
              </span>
            </span>
          </SheetOption>
        ))}
      </Sheet>

      <Sheet open={signOutOpen} onClose={() => setSignOutOpen(false)} title="Sign out?">
        <p className="small muted" style={{ marginBottom: 14 }}>
          Your progress is saved to this account. Log back in anytime.
        </p>
        <SheetOption
          onClick={() => {
            setSignOutOpen(false);
            logout();
            navigate('/', { replace: true });
          }}
        >
          <LogOut size={16} /> Sign out
        </SheetOption>
      </Sheet>

      <Sheet open={wipeOpen} onClose={() => setWipeOpen(false)} title="Delete all materials?">
        <p className="small muted" style={{ marginBottom: 14 }}>
          {materials.length} material(s) and their extracted content, quizzes and flashcards will be removed.
        </p>
        <SheetOption
          onClick={wipeMaterials}
        >
          <Trash2 size={16} color="var(--red)" /> Delete everything
        </SheetOption>
      </Sheet>

      <Sheet open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete account?">
        <p className="small muted" style={{ marginBottom: 14 }}>
          This sends a real deletion request for <strong>{user.email}</strong> — your profile, all materials, extracted
          content and learning history are erased, then you're signed out. This can't be undone.
        </p>
        <SheetOption onClick={confirmDeleteAccount}>
          <Trash2 size={16} color="var(--red)" /> Yes, delete my account
        </SheetOption>
      </Sheet>
    </Page>
  );
}

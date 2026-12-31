import { useState } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MoreVertical,
  Pencil,
  Trash2,
  MessageCircle,
  Target,
  Layers,
  CalendarDays,
  Play,
  ChevronRight,
  FlaskConical,
  AlertTriangle,
  Clock3,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button, Ring, Progress } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { Sheet, SheetOption } from '../components/BottomSheet.jsx';
import { overallMastery, topicStatuses, nextStudyTopic } from '../lib/mastery.js';
import { SUBJECT_EMOJI, formatMinutes, timeAgo } from '../lib/utils.js';

export default function MaterialDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateMaterial, deleteMaterial, toast } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [renameVal, setRenameVal] = useState('');

  const material = data?.materials?.[id];
  if (!material) return <Navigate to="/materials" replace />;

  const mastery = overallMastery(material);
  const statuses = topicStatuses(material);
  const next = nextStudyTopic(material);

  const openRename = () => {
    setRenameVal(material.name);
    setMenuOpen(false);
    setRenameOpen(true);
  };

  const saveRename = () => {
    if (renameVal.trim()) {
      updateMaterial(material.id, { name: renameVal.trim() });
      toast('Material renamed', 'success');
    }
    setRenameOpen(false);
  };

  const confirmDelete = async () => {
    await deleteMaterial(material.id);
    setDeleteOpen(false);
    toast('Material deleted', 'success');
    navigate('/materials');
  };

  const actions = [
    { icon: Play, label: next?.status === 'NOT STARTED' ? 'Start learning' : 'Continue', fn: () => next && navigate(`/materials/${material.id}/topic/${next.id}`), primary: true },
    { icon: MessageCircle, label: 'Ask LOCKIN', fn: () => navigate(`/materials/${material.id}/ask`) },
    { icon: Target, label: 'Quiz', fn: () => navigate(`/materials/${material.id}/quiz`) },
    { icon: Layers, label: 'Flashcards', fn: () => navigate(`/materials/${material.id}/flashcards`) },
    { icon: CalendarDays, label: 'Study plan', fn: () => navigate(`/materials/${material.id}/plan`) },
  ];

  return (
    <Page>
      <TopBar
        title={material.name}
        right={
          <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => setMenuOpen(true)} aria-label="Menu">
            <MoreVertical size={17} />
          </button>
        }
      />

      <div className="scroll">
        <Card className="card-glow" style={{ marginTop: 4 }}>
          <div className="row" style={{ gap: 14 }}>
            <Ring value={mastery / 100} size={76}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17 }}>{mastery}%</span>
            </Ring>
            <div style={{ flex: 1 }}>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 24 }}>{SUBJECT_EMOJI[material.subject] || '📚'}</span>
                <Chip className="lime">{material.subject}</Chip>
                <Chip>{material.kind.toUpperCase()}</Chip>
              </div>
              <div className="row" style={{ gap: 14, marginTop: 12, flexWrap: 'wrap' }}>
                <span className="tiny faint">
                  <strong style={{ color: 'var(--text)' }}>{material.chapters?.length || 0}</strong> chapters
                </span>
                <span className="tiny faint">
                  <strong style={{ color: 'var(--text)' }}>{material.concepts?.length || 0}</strong> concepts
                </span>
                <span className="tiny faint">
                  <strong style={{ color: 'var(--text)' }}>{material.estimates?.termCount || 0}</strong> terms
                </span>
                <span className="tiny faint">
                  <Clock3 size={11} style={{ verticalAlign: -1 }} /> {formatMinutes(material.estimates?.readingMinutes || 0)}
                </span>
              </div>
            </div>
          </div>
          {next && (
            <div style={{ marginTop: 16 }}>
              <Button onClick={() => navigate(`/materials/${material.id}/topic/${next.id}`)}>
                <Play size={16} /> {next.status === 'NOT STARTED' ? 'Start learning' : 'Continue'} · {next.title}
              </Button>
            </div>
          )}
        </Card>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 9, marginTop: 12 }}>
          {actions.slice(1).map((a) => {
            const Icon = a.icon;
            return (
              <button
                key={a.label}
                onClick={a.fn}
                className="card center"
                style={{ padding: '13px 6px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}
              >
                <Icon size={19} color="var(--lime)" />
                <span className="tiny bold">{a.label}</span>
              </button>
            );
          })}
        </div>

        <div className="section-title">
          <h2>Your learning path</h2>
          <span className="tiny faint">{statuses.length} topics</span>
        </div>

        <div className="stagger">
          {statuses.map((t, i) => (
            <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.3 }}>
              <Card
                style={{ marginBottom: 9, padding: 13, cursor: 'pointer', display: 'flex', gap: 12, alignItems: 'center' }}
                onClick={() => navigate(`/materials/${material.id}/topic/${t.id}`)}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    flex: 'none',
                    borderRadius: 12,
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 14,
                    background: t.mastery >= 0.85 ? 'rgba(200,240,75,0.16)' : 'var(--card-2)',
                    border: `1px solid ${t.mastery >= 0.85 ? 'rgba(200,240,75,0.5)' : 'var(--line-2)'}`,
                    color: t.mastery >= 0.85 ? 'var(--lime)' : 'var(--muted)',
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="bold" style={{ fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.title}
                  </div>
                  <div className="row" style={{ gap: 8, marginTop: 6 }}>
                    <Progress value={t.mastery * 100} style={{ flex: 1, height: 5 }} tint={t.mastery >= 0.65 ? '' : t.mastery >= 0.4 ? 'amber' : 'red'} />
                    <span className="tiny faint">{formatMinutes(t.estMinutes || 10)}</span>
                  </div>
                </div>
                <Chip
                  className={
                    t.status === 'MASTERED' ? 'lime' : t.status === 'STRONG' ? 'green' : t.status === 'DEVELOPING' ? 'amber' : t.status === 'LEARNING' ? 'cyan' : ''
                  }
                  style={{ flex: 'none', fontSize: 10 }}
                >
                  {t.status === 'MASTERED' ? 'Mastered' : t.status === 'STRONG' ? 'Strong' : t.status === 'DEVELOPING' ? 'Developing' : t.status === 'LEARNING' ? 'Learning' : 'Not started'}
                </Chip>
              </Card>
            </motion.div>
          ))}
        </div>

        {material.formulas?.length > 0 && (
          <>
            <div className="section-title">
              <h2>Key formulas</h2>
            </div>
            {material.formulas.slice(0, 8).map((f, i) => (
              <Card key={i} style={{ marginBottom: 9, padding: 13 }}>
                <div className="row" style={{ gap: 9 }}>
                  <FlaskConical size={15} color="var(--violet)" style={{ flex: 'none', marginTop: 2 }} />
                  <div>
                    <div className="small bold">{f.raw}</div>
                    {f.context && <div className="tiny faint">{f.context}{f.page ? ` · p. ${f.page}` : ''}</div>}
                  </div>
                </div>
              </Card>
            ))}
          </>
        )}

        {material.mistakes?.length > 0 && (
          <>
            <div className="section-title">
              <h2>Common mistakes</h2>
            </div>
            {material.mistakes.slice(0, 5).map((m, i) => (
              <Card key={i} style={{ marginBottom: 9, padding: 13, borderColor: 'rgba(255,194,75,0.3)' }}>
                <div className="row" style={{ gap: 9 }}>
                  <AlertTriangle size={15} color="var(--amber)" style={{ flex: 'none', marginTop: 2 }} />
                  <div className="small">{m.text}</div>
                </div>
              </Card>
            ))}
          </>
        )}

        <div className="tiny faint center" style={{ margin: '22px 0 6px' }}>
          Uploaded {timeAgo(material.uploadedAt)} · {material.pageCount} pages · {material.words?.toLocaleString()} words
        </div>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)}>
        <SheetOption
          onClick={openRename}
        >
          <Pencil size={17} /> Rename
        </SheetOption>
        <SheetOption onClick={() => { setMenuOpen(false); setDeleteOpen(true); }}>
          <Trash2 size={17} color="var(--red)" /> Delete
        </SheetOption>
      </Sheet>

      <Sheet open={renameOpen} onClose={() => setRenameOpen(false)} title="Rename material">
        <input className="input" value={renameVal} onChange={(e) => setRenameVal(e.target.value)} placeholder="Material name" />
        <Button onClick={saveRename}>Save</Button>
      </Sheet>

      <Sheet open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete material?">
        <p className="small muted" style={{ marginBottom: 14 }}>
          “{material.name}” and its extracted content, quizzes and flashcards will be removed. This can't be undone.
        </p>
        <Button variant="danger" onClick={confirmDelete}>
          <Trash2 size={16} /> Delete material
        </Button>
      </Sheet>
    </Page>
  );
}

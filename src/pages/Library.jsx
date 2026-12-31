import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, BookOpen, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Button, Empty, Progress } from '../components/ui.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';
import UploadModal from '../components/UploadModal.jsx';
import { Sheet } from '../components/BottomSheet.jsx';
import { overallMastery } from '../lib/mastery.js';
import { SUBJECT_EMOJI, timeAgo } from '../lib/utils.js';

const MAX_DOCS = 20;

export default function Library() {
  const { data, deleteMaterial, updateMaterial, toast } = useApp();
  const navigate = useNavigate();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameVal, setRenameVal] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const materials = Object.values(data?.materials || {}).sort((a, b) => b.uploadedAt - a.uploadedAt);

  const openUpload = () => {
    if (materials.length >= MAX_DOCS) {
      toast(`Document limit reached (${MAX_DOCS}). Delete one to upload more.`, 'error');
      return;
    }
    setUploadOpen(true);
  };

  const saveRename = () => {
    const name = renameVal.trim();
    if (renameTarget && name) {
      updateMaterial(renameTarget.id, { name });
      toast('Material renamed', 'success');
    }
    setRenameTarget(null);
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      await deleteMaterial(deleteTarget.id);
      toast('Material deleted', 'success');
    }
    setDeleteTarget(null);
  };

  return (
    <Page>
      <div className="topbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700 }}>My Materials</div>
          <div className="tiny faint">
            {materials.length}/{MAX_DOCS} documents
          </div>
        </div>
        <button className="icon-btn" onClick={openUpload} aria-label="Upload">
          <Plus size={19} />
        </button>
      </div>

      <PullToRefresh onRefresh={async () => {}}>
        <div style={{ padding: '14px 16px 90px' }}>
          {materials.length === 0 ? (
            <Empty
              icon={<BookOpen size={30} />}
              title="Nothing here yet"
              sub="Your uploaded notes, textbooks and slides will live here, organized into learning paths."
              action={
                <Button onClick={openUpload}>
                  <Upload size={16} /> Upload material
                </Button>
              }
            />
          ) : (
            materials.map((m) => {
              const mastery = overallMastery(m);
              const last = m.topics?.reduce((acc, t) => {
                const p = m.progress?.[t.id];
                return p?.lastStudied && p.lastStudied > acc ? p.lastStudied : acc;
              }, 0);
              return (
                <Card key={m.id} style={{ marginBottom: 11, padding: 14 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <div style={{ fontSize: 27 }}>{SUBJECT_EMOJI[m.subject] || '📚'}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        className="bold"
                        style={{ fontSize: 15, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                        onClick={() => navigate(`/materials/${m.id}`)}
                      >
                        {m.name}
                      </div>
                      <div className="tiny faint" style={{ marginTop: 2 }}>
                        {m.subject} · {m.topics?.length || 0} topics · {m.estimates?.termCount || 0} terms
                      </div>
                      <div className="row" style={{ gap: 8, marginTop: 9 }}>
                        <Progress value={mastery} style={{ flex: 1, height: 6 }} />
                        <span className="tiny" style={{ color: mastery >= 65 ? 'var(--lime)' : mastery >= 40 ? 'var(--amber)' : 'var(--muted)', fontWeight: 700 }}>
                          {mastery}%
                        </span>
                      </div>
                      <div className="tiny faint" style={{ marginTop: 7 }}>
                        {last ? `Last studied ${timeAgo(last)}` : 'Not studied yet'}
                      </div>
                    </div>
                    <div className="col" style={{ gap: 8, flex: 'none' }}>
                      <button
                        className="icon-btn"
                        style={{ width: 32, height: 32 }}
                        onClick={() => {
                          setRenameTarget(m);
                          setRenameVal(m.name);
                        }}
                        aria-label="Rename"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        className="icon-btn"
                        style={{ width: 32, height: 32, color: 'var(--red)' }}
                        onClick={() => setDeleteTarget(m)}
                        aria-label="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <Button size="sm" variant="dark" onClick={() => navigate(`/materials/${m.id}`)}>
                      Open
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </PullToRefresh>

      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={(m) => navigate(`/materials/${m.id}`)} />

      <Sheet open={!!renameTarget} onClose={() => setRenameTarget(null)} title="Rename material">
        <input className="input" value={renameVal} onChange={(e) => setRenameVal(e.target.value)} placeholder="Material name" />
        <Button onClick={saveRename}>Save</Button>
      </Sheet>

      <Sheet open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete material?">
        <p className="small muted" style={{ marginBottom: 14 }}>
          “{deleteTarget?.name}” and its extracted content, quizzes and flashcards will be removed from this account.
          This can't be undone.
        </p>
        <Button variant="danger" onClick={confirmDelete}>
          <Trash2 size={16} /> Delete material
        </Button>
      </Sheet>
    </Page>
  );
}

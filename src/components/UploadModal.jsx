import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, X, Check, AlertCircle, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { processFile, ProcessingError } from '../lib/engine.js';
import { Button } from './ui.jsx';

const STEPS = [
  { key: 'validate', label: 'Validating file' },
  { key: 'extract', label: 'Extracting readable text' },
  { key: 'analyze', label: 'Detecting chapters, topics & concepts' },
  { key: 'path', label: 'Building your learning path' },
];

export default function UploadModal({ open, onClose, onUploaded }) {
  const { user, addMaterial, toast, logQuest, touchActivity, runAchCheck } = useApp();
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState(null); // {key,current,total}
  const [error, setError] = useState(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const reset = () => {
    setBusy(false);
    setPhase(null);
    setError(null);
    setDrag(false);
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose?.();
  };

  const handle = async (file) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const minDelay = new Promise((r) => setTimeout(r, 1700));
      const res = await processFile({
        file,
        userId: user.id,
        name: file.name.replace(/\.[^.]+$/, ''),
        onPhase: (p) => setPhase({ key: p.phase, current: p.current || 0, total: p.total || 0 }),
      });
      await minDelay;
      if (res.status === 'scanned') {
        setPhase(null);
        setError('This document appears to be scanned or image-based. Text extraction/OCR may be required.');
        return;
      }
      addMaterial(res.material);
      logQuest('upload');
      touchActivity(2);
      runAchCheck();
      toast('Material analyzed — your learning path is ready', 'success');
      reset();
      onUploaded?.(res.material);
    } catch (e) {
      setPhase(null);
      const msg =
        e instanceof ProcessingError ? e.message : "LOCKIN couldn't process that right now. Please try again.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.key === phase?.key);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(3,6,10,0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            style={{
              width: '100%',
              maxWidth: 420,
              background: 'var(--bg-2)',
              border: '1px solid var(--line-2)',
              borderRadius: 26,
              padding: 22,
              maxHeight: '88vh',
              overflowY: 'auto',
            }}
            initial={{ y: 40, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.97, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row spread" style={{ marginBottom: 14 }}>
              <h3 style={{ fontSize: 18 }}>Upload material</h3>
              <button className="icon-btn" onClick={close} disabled={busy} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {!busy && !error && (
              <>
                <div
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    handle(e.dataTransfer.files?.[0]);
                  }}
                  style={{
                    border: `1.5px dashed ${drag ? 'var(--lime)' : 'var(--line-2)'}`,
                    borderRadius: 20,
                    padding: '34px 20px',
                    textAlign: 'center',
                    background: drag ? 'rgba(200,240,75,0.06)' : 'var(--card)',
                    cursor: 'pointer',
                    transition: 'border .2s ease, background .2s ease',
                  }}
                >
                  <div
                    style={{
                      width: 58,
                      height: 58,
                      margin: '0 auto 12px',
                      borderRadius: 18,
                      background: 'rgba(200,240,75,0.12)',
                      display: 'grid',
                      placeItems: 'center',
                      color: 'var(--lime)',
                    }}
                  >
                    <Upload size={26} />
                  </div>
                    <div className="bold" style={{ fontSize: 15 }}>
                      Drop it here, or tap to browse
                    </div>
                    <div className="small faint" style={{ marginTop: 4 }}>
                      PDF, Word (.docx), TXT or Markdown · max 25 MB
                    </div>
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md,.markdown"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      handle(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="card" style={{ marginTop: 14, background: 'var(--card-2)' }}>
                  <div className="row" style={{ gap: 10 }}>
                    <FileText size={16} color="var(--violet)" />
                    <div className="small muted">
                      LOCKIN reads your document <strong style={{ color: 'var(--text)' }}>once</strong>, then chops it
                      into topics, concepts, quizzes and flashcards — your file stays private to your account.
                    </div>
                  </div>
                </div>
              </>
            )}

            {busy && (
              <div style={{ padding: '10px 4px' }}>
                {STEPS.map((s, i) => {
                  const done = stepIndex > i;
                  const activeNow = stepIndex === i;
                  return (
                    <div key={s.key} className="row" style={{ gap: 12, padding: '9px 2px', opacity: done || activeNow ? 1 : 0.4 }}>
                      <div
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 9,
                          display: 'grid',
                          placeItems: 'center',
                          background: done ? 'rgba(200,240,75,0.15)' : 'var(--card-2)',
                          border: '1px solid var(--line-2)',
                          color: 'var(--lime)',
                          flex: 'none',
                        }}
                      >
                        {done ? <Check size={14} /> : activeNow ? <Loader2 size={14} className="spin" style={{ animation: 'spin .8s linear infinite' }} /> : <span style={{ width: 5, height: 5, borderRadius: 99, background: 'var(--faint)' }} />}
                      </div>
                      <div className="small" style={{ fontWeight: 600 }}>
                        {s.label}
                      </div>
                    </div>
                  );
                })}
                {phase?.key === 'extract' && phase.total > 0 && (
                  <div className="bar" style={{ marginTop: 12 }}>
                    <i style={{ width: `${Math.round((phase.current / phase.total) * 100)}%` }} />
                  </div>
                )}
              </div>
            )}

            {error && (
              <div>
                <div
                  className="card"
                  style={{ borderColor: 'rgba(255,107,107,0.4)', background: 'rgba(255,107,107,0.08)', display: 'flex', gap: 10, alignItems: 'flex-start' }}
                >
                  <AlertCircle size={18} color="var(--red)" style={{ flex: 'none', marginTop: 2 }} />
                  <div className="small">{error}</div>
                </div>
                <div style={{ marginTop: 14 }}>
                  <Button variant="dark" onClick={reset}>
                    Try another file
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

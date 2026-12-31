import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Navigate, useLocation } from 'react-router-dom';
import { Send } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Md } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { loadContent } from '../lib/engine.js';
import { buildChunks, buildIndex } from '../lib/retrieval.js';
import { answerQuestion } from '../lib/tutor.js';
import { cx } from '../lib/utils.js';

export default function Ask() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, data, updateData } = useApp();
  const material = data?.materials?.[id];

  const [ctx, setCtx] = useState(null);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState('');
  const [lastTopicId, setLastTopicId] = useState(null);
  const bottomRef = useRef(null);
  const prefillHandled = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const content = await loadContent(user.id, id);
        if (!alive || !content) return;
        const chunks = buildChunks(content.blocks || []);
        setCtx({ chunks, index: buildIndex(chunks) });
      } catch {
        /* retrieval unavailable — tutor falls back to metadata */
      }
    })();
    return () => {
      alive = false;
    };
  }, [id, user.id]);

  const messages = material?.chat || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typing]);

  useEffect(() => {
    const pre = location.state?.prefill;
    if (pre && !prefillHandled.current) {
      prefillHandled.current = true;
      send(pre);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  if (!material) return <Navigate to="/materials" replace />;

  const send = (text) => {
    const q = (text || '').trim();
    if (!q || typing) return;
    setInput('');
    setTyping(true);
    updateData((d) => {
      const m = d.materials[id];
      if (!m) return d;
      return {
        ...d,
        materials: { ...d.materials, [id]: { ...m, chat: [...(m.chat || []), { role: 'user', text: q, ts: Date.now() }] } },
      };
    });
    setTimeout(
      () => {
        const ans = answerQuestion({
          material,
          chunks: ctx?.chunks || [],
          index: ctx?.index,
          question: q,
          lastTopicId,
        });
        updateData((d) => {
          const m = d.materials[id];
          if (!m) return d;
          return {
            ...d,
            materials: {
              ...d.materials,
              [id]: {
                ...m,
                chat: [...(m.chat || []), { role: 'ai', text: ans.text, ts: Date.now(), action: ans.action || null }],
              },
            },
          };
        });
        if (ans.topicId) setLastTopicId(ans.topicId);
        setTyping(false);
      },
      650 + Math.random() * 450
    );
  };

  const quick = [
    material.chapters?.length ? `Explain chapter ${Math.min(2, material.chapters.length)}` : 'Give me the overview',
    'What should I memorize?',
    'Test me',
    'What am I weakest at?',
  ];

  return (
    <Page>
      <TopBar
        title="Ask LOCKIN"
        backTo={`/materials/${id}`}
        right={<span className="pulse-dot" title="locked on" />}
      />
      <div
        className="scroll"
        style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 12 }}
      >
        {messages.length === 0 && (
          <div className="chat-bubble chat-ai">
            <Md
              text={`I'm locked onto **${material.name}**. Ask me anything about this material — "explain chapter 4", "what should I memorize?", "test me", or "what am I weakest at?".`}
            />
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={cx('chat-bubble', m.role === 'user' ? 'chat-user' : 'chat-ai')}>
            {m.role === 'ai' ? <Md text={m.text} /> : m.text}
            {m.action && (
              <button
                className="chip lime"
                style={{ marginTop: 10, cursor: 'pointer' }}
                onClick={() => {
                  navigate(m.action.to);
                }}
              >
                {m.action.label} →
              </button>
            )}
          </div>
        ))}

        {typing && (
          <div className="chat-bubble chat-ai row" style={{ gap: 5 }}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="pulse-dot"
                style={{ animationDelay: `${i * 0.2}s`, width: 7, height: 7 }}
              />
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div
        style={{
          padding: '10px 14px calc(12px + env(safe-area-inset-bottom))',
          borderTop: '1px solid var(--line)',
          background: 'rgba(9,13,21,0.92)',
        }}
      >
        <div className="row" style={{ gap: 7, marginBottom: 9, overflowX: 'auto', paddingBottom: 2 }}>
          {quick.map((q) => (
            <button key={q} className="chip" style={{ flex: 'none', cursor: 'pointer' }} onClick={() => send(q)} disabled={typing}>
              {q}
            </button>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <input
            className="input"
            style={{ flex: 1 }}
            placeholder="Ask anything about this material…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && send(input)}
          />
          <button
            className="icon-btn"
            style={{ background: 'var(--lime)', color: 'var(--lime-ink)', border: 'none', width: 46 }}
            onClick={() => send(input)}
            aria-label="Send"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </Page>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, Navigate, useLocation } from 'react-router-dom';
import { BookOpen, FlaskConical, AlertTriangle, Lightbulb, ListChecks, Target, Layers, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Chip, Button, Md } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { topicMastery, labelOf } from '../lib/mastery.js';
import { formatMinutes, cx } from '../lib/utils.js';

function buildExplanation(topic, level) {
  if (!topic) return '';
  if (level === 'quick') return topic.summary || 'No summary available for this topic yet.';
  if (level === 'simple') {
    let md = `**In simple terms:** ${topic.summary || 'See the key points below.'}\n`;
    (topic.definitions || []).slice(0, 4).forEach((d) => {
      md += `\n**${d.term}:** ${d.def}`;
    });
    if (topic.examples?.length) md += `\n\n**Example:** ${topic.examples[0]}`;
    md += '\n\nNothing here is filler — every line comes from your material.';
    return md;
  }
  let md = `**Overview**\n${topic.summary || 'No summary available yet.'}\n`;
  if (topic.keyPoints?.length) {
    md += '\n**Key points**\n';
    topic.keyPoints.forEach((k) => (md += `- ${k}\n`));
  }
  if (topic.definitions?.length) {
    md += '\n**Definitions**\n';
    topic.definitions.forEach((d) => (md += `- **${d.term}** — ${d.def}${d.page ? ` (p. ${d.page})` : ''}\n`));
  }
  if (topic.formulas?.length) {
    md += '\n**Formulas**\n';
    topic.formulas.forEach((f) => (md += `- ${f.raw}\n`));
  }
  if (topic.facts?.length) {
    md += '\n**Important facts**\n';
    topic.facts.slice(0, 4).forEach((f) => (md += `- ${f.text}\n`));
  }
  if (topic.examples?.length) md += `\n**Example**\n${topic.examples[0]}\n`;
  if (topic.mistakes?.length) md += `\n**Common mistake**\n${topic.mistakes[0]}\n`;
  md += '\n*All of this is drawn from your uploaded material.*';
  return md;
}

export default function TopicView() {
  const { id, topicId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, updateData, touchActivity } = useApp();
  const material = data?.materials?.[id];
  const topic = material?.topics?.find((t) => t.id === topicId);
  const [level, setLevel] = useState('simple');
  const timerRef = useRef(false);

  // log a study minute after 20s on the topic
  useEffect(() => {
    if (!material || !topic) return;
    const t = setTimeout(() => {
      if (timerRef.current) return;
      timerRef.current = true;
      updateData((d) => {
        const m = d.materials[id];
        if (!m) return d;
        const p = m.progress[topicId] || { studiedMinutes: 0, quizCorrect: 0, quizTotal: 0, cardsKnown: 0, cardsTotal: 0 };
        return {
          ...d,
          materials: {
            ...d.materials,
            [id]: { ...m, progress: { ...m.progress, [topicId]: { ...p, studiedMinutes: (p.studiedMinutes || 0) + 1, lastStudied: Date.now() } } },
          },
        };
      });
      touchActivity(1);
    }, 20000);
    return () => clearTimeout(t);
  }, [id, topicId, material?.id]);

  const explanation = useMemo(() => buildExplanation(topic, level), [topic, level]);

  if (!material || !topic) return <Navigate to="/materials" replace />;

  const mastery = topicMastery(material, topic.id);
  const p = material.progress?.[topic.id] || {};

  return (
    <Page>
      <TopBar title={topic.title} backTo={`/materials/${id}`} />

      <div className="scroll">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <Chip className={mastery >= 0.65 ? 'lime' : mastery >= 0.4 ? 'amber' : mastery > 0.02 ? 'cyan' : ''}>
            {labelOf(mastery)}
          </Chip>
          <Chip>
            <BookOpen size={12} /> {formatMinutes(topic.estMinutes || 10)}
          </Chip>
          {p.quizTotal > 0 && <Chip className="violet">Quiz {p.quizCorrect}/{p.quizTotal}</Chip>}
          {p.cardsTotal > 0 && <Chip className="cyan">Cards {p.cardsKnown}/{p.cardsTotal}</Chip>}
        </div>

        <Card className="card-glow">
          <div className="row spread" style={{ marginBottom: 10 }}>
            <span className="tiny faint" style={{ letterSpacing: '0.08em', fontWeight: 700 }}>
              EXPLAIN IT SIMPLY
            </span>
            <div className="seg" style={{ width: 210 }}>
              {[
                ['quick', 'Quick'],
                ['simple', 'Simple'],
                ['detailed', 'Detailed'],
              ].map(([k, label]) => (
                <button key={k} className={cx(level === k && 'active')} onClick={() => setLevel(k)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Md text={explanation} />
        </Card>

        {topic.concepts?.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="tiny faint bold" style={{ letterSpacing: '0.06em', marginBottom: 8 }}>
              KEY CONCEPTS
            </div>
            <div className="row" style={{ gap: 7, flexWrap: 'wrap' }}>
              {topic.concepts.slice(0, 8).map((c, i) => (
                <Chip key={i}>{c}</Chip>
              ))}
            </div>
          </div>
        )}

        {topic.definitions?.length > 0 && (
          <Section icon={BookOpen} title="Important definitions" tint="var(--lime)">
            {topic.definitions.slice(0, 8).map((d, i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div className="bold" style={{ fontSize: 14 }}>
                  {d.term}
                  {d.page && <span className="tiny faint"> · p. {d.page}</span>}
                </div>
                <div className="small muted" style={{ marginTop: 2 }}>
                  {d.def}
                </div>
              </div>
            ))}
          </Section>
        )}

        {topic.formulas?.length > 0 && (
          <Section icon={FlaskConical} title="Formulas" tint="var(--violet)">
            {topic.formulas.map((f, i) => (
              <div key={i} className="card" style={{ background: 'var(--card-2)', marginBottom: 8, padding: 12 }}>
                <div className="small bold">{f.raw}</div>
                {f.context && <div className="tiny faint">{f.context}</div>}
              </div>
            ))}
          </Section>
        )}

        {topic.examples?.length > 0 && (
          <Section icon={Lightbulb} title="Examples" tint="var(--cyan)">
            {topic.examples.map((e, i) => (
              <div key={i} className="small muted" style={{ marginBottom: 8 }}>
                {e}
              </div>
            ))}
          </Section>
        )}

        {topic.mistakes?.length > 0 && (
          <Section icon={AlertTriangle} title="Common mistakes" tint="var(--amber)">
            {topic.mistakes.map((m, i) => (
              <div key={i} className="card" style={{ borderColor: 'rgba(255,194,75,0.3)', marginBottom: 8, padding: 12 }}>
                <div className="small">{m.text}</div>
              </div>
            ))}
          </Section>
        )}

        {topic.keyPoints?.length > 0 && (
          <Section icon={ListChecks} title="Key points" tint="var(--green)">
            {topic.keyPoints.map((k, i) => (
              <div key={i} className="small muted" style={{ marginBottom: 7 }}>
                • {k}
              </div>
            ))}
          </Section>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 9, marginTop: 20 }}>
          <button
            className="card center"
            style={{ padding: '13px 6px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}
            onClick={() => navigate(`/materials/${id}/quiz?topic=${topic.id}`)}
          >
            <Target size={19} color="var(--lime)" />
            <span className="tiny bold">Quiz</span>
          </button>
          <button
            className="card center"
            style={{ padding: '13px 6px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}
            onClick={() => navigate(`/materials/${id}/flashcards`)}
          >
            <Layers size={19} color="var(--violet)" />
            <span className="tiny bold">Cards</span>
          </button>
          <button
            className="card center"
            style={{ padding: '13px 6px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}
            onClick={() =>
              navigate(`/materials/${id}/ask`, { state: { prefill: location.state?.prefill || `Explain ${topic.title}` } })
            }
          >
            <MessageCircle size={19} color="var(--cyan)" />
            <span className="tiny bold">Ask</span>
          </button>
        </div>
      </div>
    </Page>
  );
}

function Section({ icon: Icon, title, tint, children }) {
  return (
    <div style={{ marginTop: 20 }}>
      <div className="row" style={{ gap: 8, marginBottom: 10 }}>
        <Icon size={15} color={tint} />
        <span className="tiny faint bold" style={{ letterSpacing: '0.06em' }}>
          {title.toUpperCase()}
        </span>
      </div>
      {children}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layers, RotateCcw, Home, Brain } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Button, Md, Progress } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import { generateCards, rateCard, dueCards, knownCount } from '../lib/flashcards.js';
import { seededShuffle, cx } from '../lib/utils.js';

export default function DeckPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, updateMaterial, updateData, awardXp, logQuest, bumpStatEvent, touchActivity, toast } = useApp();
  const material = data?.materials?.[id];

  const [queue, setQueue] = useState(null);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [states, setStates] = useState({});
  const [ratings, setRatings] = useState({ again: 0, hard: 0, good: 0, easy: 0 });
  const [done, setDone] = useState(false);
  const [minutes, setMinutes] = useState(0);

  // generate cards the first time
  useEffect(() => {
    if (material && !material.cards) {
      updateMaterial(id, { cards: generateCards(material) });
    }
  }, [material?.id, material?.cards, id, updateMaterial]);

  // build session queue from due cards
  useEffect(() => {
    if (material?.cards) {
      setStates(material.cardStates || {});
      const due = dueCards(material, material.cards);
      setQueue(seededShuffle(due, Date.now() % 100000));
      setIdx(0);
      setFlipped(false);
      setDone(false);
    }
  }, [material?.cards]);

  // session timer
  useEffect(() => {
    const t = setInterval(() => setMinutes((m) => m + 1), 30000);
    return () => clearInterval(t);
  }, []);

  if (!material) return <Navigate to="/flashcards" replace />;
  if (!material.cards) {
    return (
      <Page>
        <TopBar title="Flashcards" backTo="/flashcards" />
        <div className="scroll center" style={{ paddingTop: 60 }}>
          <div className="spin-slow" style={{ margin: '0 auto 18px' }} />
          <div className="small muted">Building your deck…</div>
        </div>
      </Page>
    );
  }

  if (!queue) return null;

  const card = queue[idx];
  const total = queue.length;

  const rate = (r) => {
    if (!card) return;
    const prev = states[card.id];
    const nextState = rateCard(prev, r);
    const optimistic = { ...states, [card.id]: nextState };
    setStates(optimistic);
    try {
      updateMaterial(id, { cardStates: optimistic });
      updateData((d) => {
        const m = d.materials[id];
        if (!m || !m.cards) return d;
        const progress = { ...m.progress };
        m.cards.forEach((c) => {
          if (!c.topicId) return;
          const inTopic = m.cards.filter((x) => x.topicId === c.topicId);
          const known = inTopic.filter((x) => optimistic[x.id]?.known).length;
          const p = progress[c.topicId] || { studiedMinutes: 0, quizCorrect: 0, quizTotal: 0, cardsKnown: 0, cardsTotal: 0, lastStudied: null };
          progress[c.topicId] = { ...p, cardsKnown: known, cardsTotal: inTopic.length, lastStudied: Date.now() };
        });
        return { ...d, materials: { ...d.materials, [id]: { ...m, progress } } };
      });
    } catch {
      setStates(states);
      toast('Could not save progress', 'error');
      return;
    }
    logQuest('flashcard');
    bumpStatEvent('cardsReviewed');
    setRatings((prev2) => ({ ...prev2, [r]: prev2[r] + 1 }));

    if (idx + 1 >= total) {
      setDone(true);
      const knownNow = queue.filter((c) => optimistic[c.id]?.known).length;
      awardXp(Math.max(5, knownNow * 2 + Math.round(minutes)), 'Flashcards');
      touchActivity(Math.max(2, Math.round(total * 0.4)));
    } else {
      setIdx((i) => i + 1);
      setFlipped(false);
    }
  };

  const known = knownCount(material, material.cards);

  if (done) {
    const sessionKnown = queue.filter((c) => states[c.id]?.known).length;
    return (
      <Page>
        <TopBar title="Deck complete" backTo={`/materials/${id}`} />
        <div className="scroll center" style={{ paddingTop: 40 }}>
          <Card className="card-glow center">
            <Brain size={40} color="var(--lime)" style={{ margin: '0 auto 10px' }} />
            <h2 style={{ fontSize: 21 }}>Session done</h2>
            <p className="small muted" style={{ margin: '6px 0 16px' }}>
              You rated {total} cards this session — {sessionKnown} feel solid now.
            </p>
            <div className="row" style={{ gap: 10, justifyContent: 'center', marginBottom: 18 }}>
              <Chip className="red">Again {ratings.again}</Chip>
              <Chip className="amber">Hard {ratings.hard}</Chip>
              <Chip className="cyan">Good {ratings.good}</Chip>
              <Chip className="lime">Easy {ratings.easy}</Chip>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <Button variant="dark" onClick={() => navigate(`/materials/${id}/flashcards`)}>
                <RotateCcw size={15} /> Again
              </Button>
              <Button onClick={() => navigate(`/materials/${id}`)}>
                <Home size={15} /> Material
              </Button>
            </div>
          </Card>
        </div>
      </Page>
    );
  }

  if (total === 0) {
    return (
      <Page>
        <TopBar title="Flashcards" backTo={`/materials/${id}`} />
        <div className="scroll center" style={{ paddingTop: 40 }}>
          <Card className="card-glow center">
            <Layers size={38} color="var(--lime)" style={{ margin: '0 auto 10px' }} />
            <h2 style={{ fontSize: 20 }}>All caught up</h2>
            <p className="small muted" style={{ margin: '6px 0 16px' }}>
              {known}/{material.cards.length} cards known. Come back when more are due.
            </p>
            <Button onClick={() => navigate(`/materials/${id}`)}>Back to material</Button>
          </Card>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar title={`Deck · ${idx + 1}/${total}`} backTo={`/materials/${id}`} />
      <div className="scroll" style={{ display: 'flex', flexDirection: 'column' }}>
        <Progress value={(idx / total) * 100} style={{ height: 5, marginBottom: 12 }} />

        <div className="flashcard" onClick={() => setFlipped((f) => !f)} style={{ cursor: 'pointer' }}>
          <motion.div
            className="inner"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <div className="face front">
              <span className="chip violet" style={{ marginBottom: 12 }}>
                {card.kind}
              </span>
              <div style={{ fontSize: 19, fontFamily: 'var(--font-display)', fontWeight: 600 }}>
                <Md text={card.front} />
              </div>
              {card.sub && <div className="tiny faint" style={{ marginTop: 10 }}>{card.sub}</div>}
              <div className="tiny faint" style={{ marginTop: 18, opacity: 0.7 }}>
                Tap to reveal
              </div>
            </div>
            <div className="face back">
              <div style={{ fontSize: 15.5, lineHeight: 1.6 }}>
                <Md text={card.back} />
              </div>
              {card.sub && <div className="tiny faint" style={{ marginTop: 12 }}>{card.sub}</div>}
            </div>
          </motion.div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, marginTop: 16 }}>
          {[
            ['again', 'Again', 'var(--red)'],
            ['hard', 'Hard', 'var(--amber)'],
            ['good', 'Good', 'var(--cyan)'],
            ['easy', 'Easy', 'var(--lime)'],
          ].map(([k, label, color]) => (
            <button
              key={k}
              className="rate-btn"
              style={{ color, opacity: flipped ? 1 : 0.45, pointerEvents: flipped ? 'auto' : 'none' }}
              onClick={() => rate(k)}
            >
              {label}
            </button>
          ))}
        </div>
        {!flipped && <div className="tiny faint center" style={{ marginTop: 10 }}>Flip the card to rate it</div>}
      </div>
    </Page>
  );
}

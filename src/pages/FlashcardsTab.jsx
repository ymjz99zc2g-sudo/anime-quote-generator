import { useNavigate } from 'react-router-dom';
import { Layers, Play, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { Page, Card, Button, Empty, Chip } from '../components/ui.jsx';
import TopBar from '../components/TopBar.jsx';
import PullToRefresh from '../components/PullToRefresh.jsx';
import { generateCards, dueCards, knownCount } from '../lib/flashcards.js';
import { SUBJECT_EMOJI } from '../lib/utils.js';

export default function FlashcardsTab() {
  const { data, updateMaterial } = useApp();
  const navigate = useNavigate();
  const materials = Object.values(data?.materials || {}).sort((a, b) => b.uploadedAt - a.uploadedAt);

  return (
    <Page>
      <div className="topbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 700 }}>Flashcards</div>
          <div className="tiny faint">Spaced repetition from your materials</div>
        </div>
      </div>

      <PullToRefresh onRefresh={async () => {}}>
        <div style={{ padding: '14px 16px 90px' }}>
          {materials.length === 0 ? (
            <Empty
              icon={<Layers size={30} />}
              title="No decks yet"
              sub="Upload a material and LOCKIN will turn its key ideas into flashcards."
            />
          ) : (
            materials.map((m) => {
              const cards = m.cards || [];
              const due = cards.length ? dueCards(m, cards).length : 0;
              const known = cards.length ? knownCount(m, cards) : 0;
              return (
                <Card key={m.id} style={{ marginBottom: 10 }}>
                  <div className="row" style={{ gap: 12 }}>
                    <div style={{ fontSize: 24 }}>{SUBJECT_EMOJI[m.subject] || '📚'}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="bold" style={{ fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.name}
                      </div>
                      <div className="tiny faint" style={{ marginTop: 2 }}>
                        {cards.length ? `${cards.length} cards · ${due} due · ${known} known` : 'No deck yet'}
                      </div>
                    </div>
                    {cards.length ? (
                      <button
                        className="icon-btn"
                        style={{ background: 'var(--lime)', color: 'var(--lime-ink)', border: 'none' }}
                        onClick={() => navigate(`/materials/${m.id}/flashcards`)}
                        aria-label="Review deck"
                      >
                        <Play size={16} />
                      </button>
                    ) : (
                      <Button
                        size="sm"
                        variant="dark"
                        onClick={() => {
                          updateMaterial(m.id, { cards: generateCards(m) });
                        }}
                      >
                        <Sparkles size={14} /> Generate
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </PullToRefresh>
    </Page>
  );
}

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Brain, Layers, Target, Zap, ShieldCheck } from 'lucide-react';
import Carousel from '../components/Carousel.jsx';
import { Page, Button } from '../components/ui.jsx';

const IMAGES = ['/images/hero-girl.jpg', '/images/hero-boy.jpg'];

const FEATURES = [
  { icon: Brain, title: 'Upload once', text: 'LOCKIN reads your PDF, notes or slides and maps every chapter and concept.' },
  { icon: BookOpen, title: 'Learn your way', text: 'Quick, simple or detailed explanations — grounded in your material.' },
  { icon: Target, title: 'Quiz yourself', text: 'Auto-generated questions with instant feedback and weakness detection.' },
  { icon: Layers, title: 'Flashcards that stick', text: 'Spaced-repetition cards built from your key definitions and facts.' },
  { icon: Zap, title: 'Stay locked in', text: 'Daily quests, XP, streaks and a leaderboard keep you consistent.' },
  { icon: ShieldCheck, title: 'Private by design', text: 'Your uploads belong to you. No public sharing, no exposure.' },
];

export default function Landing() {
  return (
    <Page>
      <div style={{ position: 'relative', height: '42%', minHeight: 300, flex: 'none' }}>
        <Carousel images={IMAGES} style={{ width: '100%', height: '100%' }} />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(7,11,18,0.35), rgba(7,11,18,0.02) 40%, var(--bg-2) 97%)',
          }}
        />
        <div style={{ position: 'absolute', top: 20, left: 0, right: 0, textAlign: 'center' }}>
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="grad-text"
            style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, letterSpacing: '0.16em' }}
          >
            LOCKIN
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.6 }}
            className="tiny"
            style={{ color: 'var(--muted)', letterSpacing: '0.3em', marginTop: 3 }}
          >
            LEARNING VAULT
          </motion.div>
        </div>
      </div>

      <div className="scroll">
        <div className="center" style={{ marginTop: 4 }}>
          <h1 style={{ fontSize: 27, lineHeight: 1.15 }}>
            Got a PDF?
            <br />
            <span className="grad-text">Drop it here.</span>
          </h1>
          <p className="muted small" style={{ marginTop: 8, maxWidth: 280, marginInline: 'auto' }}>
            Turn your notes, textbooks and lecture slides into a personalized learning path.
          </p>
        </div>

        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link to="/signup" style={{ textDecoration: 'none' }}>
            <Button>
              Create free account <ArrowRight size={17} />
            </Button>
          </Link>
          <Link to="/login" style={{ textDecoration: 'none' }}>
            <Button variant="dark">Log in</Button>
          </Link>
        </div>

        <div className="stagger" style={{ marginTop: 26 }}>
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.06, duration: 0.4 }}
                className="row"
                style={{ gap: 13, padding: '10px 2px' }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    flex: 'none',
                    borderRadius: 14,
                    background: 'rgba(200,240,75,0.1)',
                    border: '1px solid rgba(200,240,75,0.25)',
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--lime)',
                  }}
                >
                  <Icon size={19} />
                </div>
                <div>
                  <div className="bold" style={{ fontSize: 14.5 }}>
                    {f.title}
                  </div>
                  <div className="small muted">{f.text}</div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="tiny faint center" style={{ margin: '26px 0 8px' }}>
          Your materials stay private. Study smarter, not longer.
        </div>
      </div>
    </Page>
  );
}

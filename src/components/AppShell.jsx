import { useEffect } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Home as HomeIcon, BookOpen, Target, CalendarDays, User } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { cx } from '../lib/utils.js';

import Home from '../pages/Home.jsx';
import Library from '../pages/Library.jsx';
import MaterialDetail from '../pages/MaterialDetail.jsx';
import TopicView from '../pages/TopicView.jsx';
import Ask from '../pages/Ask.jsx';
import QuizSetup from '../pages/QuizSetup.jsx';
import QuizPlay from '../pages/QuizPlay.jsx';
import QuizResult from '../pages/QuizResult.jsx';
import DeckPlayer from '../pages/DeckPlayer.jsx';
import MaterialPlan from '../pages/MaterialPlan.jsx';
import MaterialProgress from '../pages/MaterialProgress.jsx';
import QuizzesTab from '../pages/QuizzesTab.jsx';
import FlashcardsTab from '../pages/FlashcardsTab.jsx';
import PlanTab from '../pages/PlanTab.jsx';
import ProgressTab from '../pages/ProgressTab.jsx';
import Quests from '../pages/Quests.jsx';
import Profile from '../pages/Profile.jsx';
import NotFound from '../pages/NotFound.jsx';

const TABS = [
  { key: 'home', label: 'Home', icon: HomeIcon, base: '/' },
  { key: 'materials', label: 'Materials', icon: BookOpen, base: '/materials' },
  { key: 'quiz', label: 'Quizzes', icon: Target, base: '/quiz' },
  { key: 'plan', label: 'Plan', icon: CalendarDays, base: '/plan' },
  { key: 'profile', label: 'Profile', icon: User, base: '/profile' },
];

function tabFor(path) {
  if (path.startsWith('/materials')) return 'materials';
  if (path.startsWith('/quiz')) return 'quiz';
  if (path.startsWith('/plan')) return 'plan';
  if (path.startsWith('/profile')) return 'profile';
  return 'home';
}

const IMMERSIVE = /^\/materials\/[^/]+\/(topic\/|ask|quiz\/play|quiz\/result|flashcards)/;

export default function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tabPaths, setTabPath, user } = useApp();

  useEffect(() => {
    const key = tabFor(location.pathname);
    setTabPath(key, location.pathname);
  }, [location.pathname, setTabPath]);

  const showTabs = !IMMERSIVE.test(location.pathname);
  const activeTab = tabFor(location.pathname);

  return (
    <div className="phone">
      <div className="screen">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home />} />
            <Route path="/materials" element={<Library />} />
            <Route path="/materials/:id" element={<MaterialDetail />} />
            <Route path="/materials/:id/topic/:topicId" element={<TopicView />} />
            <Route path="/materials/:id/ask" element={<Ask />} />
            <Route path="/materials/:id/quiz" element={<QuizSetup />} />
            <Route path="/materials/:id/quiz/play" element={<QuizPlay />} />
            <Route path="/materials/:id/quiz/result" element={<QuizResult />} />
            <Route path="/materials/:id/flashcards" element={<DeckPlayer />} />
            <Route path="/materials/:id/plan" element={<MaterialPlan />} />
            <Route path="/materials/:id/progress" element={<MaterialProgress />} />
            <Route path="/quiz" element={<QuizzesTab />} />
            <Route path="/flashcards" element={<FlashcardsTab />} />
            <Route path="/plan" element={<PlanTab />} />
            <Route path="/progress" element={<ProgressTab />} />
            <Route path="/quests" element={<Quests />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AnimatePresence>
      </div>

      {showTabs && (
        <nav className="tabbar">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                className={cx('tab', active && 'active')}
                onClick={() => navigate(tabPaths[t.key] || t.base)}
              >
                <span className="tab-ic">
                  <Icon size={20} />
                </span>
                {t.label}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

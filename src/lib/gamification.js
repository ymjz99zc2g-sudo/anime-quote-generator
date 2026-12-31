import { todayStr, addDays, mulberry32, clamp, AVATAR_COLORS, uid, hashStr } from './utils.js';

export const QUEST_POOL = [
  { id: 'quiz5', type: 'quiz_question', text: 'Answer 5 quiz questions', target: 5, xp: 60 },
  { id: 'quiz15', type: 'quiz_question', text: 'Answer 15 quiz questions', target: 15, xp: 120 },
  { id: 'cards10', type: 'flashcard', text: 'Review 10 flashcards', target: 10, xp: 50 },
  { id: 'cards25', type: 'flashcard', text: 'Review 25 flashcards', target: 25, xp: 110 },
  { id: 'study15', type: 'study_min', text: 'Study for 15 minutes', target: 15, xp: 60 },
  { id: 'study30', type: 'study_min', text: 'Study for 30 minutes', target: 30, xp: 110 },
  { id: 'quiz_complete', type: 'quiz_complete', text: 'Complete a full quiz', target: 1, xp: 80 },
  { id: 'score80', type: 'score80', text: 'Score 80%+ on a quiz', target: 1, xp: 100 },
  { id: 'upload', type: 'upload', text: 'Upload a study material', target: 1, xp: 70 },
];

export function ensureQuests(data) {
  const today = todayStr();
  if (data.quests && data.quests.date === today) return data;
  const rng = mulberry32(parseInt(hashStr(today), 36) + 7);
  const pool = [...QUEST_POOL];
  const items = [];
  while (items.length < 3 && pool.length) {
    const i = Math.floor(rng() * pool.length);
    const p = pool.splice(i, 1)[0];
    items.push({ ...p, progress: 0, claimed: false });
  }
  return { ...data, quests: { date: today, items } };
}

// type: quiz_question | flashcard | study_min | quiz_complete | score80 | upload
export function applyQuestProgress(data, type, amount = 1) {
  let d = ensureQuests(data);
  const claimed = [];
  if (!d.quests) return { data: d, claimed };
  const items = d.quests.items.map((it) => {
    if (it.claimed || it.type !== type) return it;
    const progress = clamp(it.progress + amount, 0, it.target);
    const justDone = progress >= it.target && !it.claimed;
    if (justDone) {
      claimed.push(it);
      d = { ...d, xp: d.xp + it.xp };
    }
    return { ...it, progress, claimed: it.claimed || justDone };
  });
  return { data: { ...d, quests: { ...d.quests, items } }, claimed };
}

export const ACHIEVEMENTS = [
  { id: 'first_upload', name: 'Fresh Material', desc: 'Upload your first study material', xp: 50 },
  { id: 'first_quiz', name: 'First Blood', desc: 'Complete your first quiz', xp: 50 },
  { id: 'perfect', name: 'Flawless', desc: 'Score 100% on a quiz', xp: 120 },
  { id: 'streak3', name: 'Warming Up', desc: 'Reach a 3-day study streak', xp: 80 },
  { id: 'streak7', name: 'Locked In', desc: 'Reach a 7-day study streak', xp: 200 },
  { id: 'cards50', name: 'Card Shark', desc: 'Review 50 flashcards', xp: 100 },
  { id: 'quiz100', name: 'Century Club', desc: 'Answer 100 quiz questions', xp: 150 },
  { id: 'minutes300', name: 'Deep Work', desc: 'Study for 300 total minutes', xp: 120 },
  { id: 'materials5', name: 'Collector', desc: 'Upload 5 materials', xp: 100 },
  { id: 'level5', name: 'High Roller', desc: 'Reach level 5', xp: 0 },
  { id: 'xp2500', name: 'Knowledge Investor', desc: 'Earn 2,500 XP', xp: 0 },
];

export function levelFor(xp) {
  const level = Math.floor(Math.sqrt(xp / 60)) + 1;
  const cur = 60 * (level - 1) ** 2;
  const next = 60 * level ** 2;
  return { level, cur, next, pct: clamp((xp - cur) / (next - cur), 0, 1) };
}

export function currentStreak(dates = []) {
  const set = new Set(dates);
  let streak = 0;
  let d = todayStr();
  if (!set.has(d)) d = addDays(d, -1);
  while (set.has(d)) {
    streak += 1;
    d = addDays(d, -1);
  }
  return streak;
}

export function checkAchievements(data) {
  const unlocked = [];
  const has = (id) => data.achievements?.includes(id);
  const grant = (id) => {
    if (has(id)) return;
    data = { ...data, achievements: [...(data.achievements || []), id] };
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (a && a.xp) data = { ...data, xp: data.xp + a.xp };
    if (a) unlocked.push(a);
  };
  const stats = data.stats || {};
  if ((stats.uploads || 0) >= 1) grant('first_upload');
  if ((stats.quizzesCompleted || 0) >= 1) grant('first_quiz');
  if ((stats.perfectQuizzes || 0) >= 1) grant('perfect');
  if (currentStreak(data.activityDates) >= 3) grant('streak3');
  if (currentStreak(data.activityDates) >= 7) grant('streak7');
  if ((stats.cardsReviewed || 0) >= 50) grant('cards50');
  if ((stats.quizAnswered || 0) >= 100) grant('quiz100');
  if ((stats.minutesStudied || 0) >= 300) grant('minutes300');
  if ((stats.uploads || 0) >= 5) grant('materials5');
  if (levelFor(data.xp).level >= 5) grant('level5');
  if (data.xp >= 2500) grant('xp2500');
  return { data, unlocked };
}

const RIVAL_NAMES = ['Zara', 'Kai', 'Priya', 'Musa', 'Lena', 'Tunde', 'Ava', 'Noah', 'Ivy', 'Rex'];

export function ensureRivals(data) {
  if (data.rivals?.length) return data;
  const rng = mulberry32(1337);
  const rivals = RIVAL_NAMES.map((name, i) => ({
    id: uid('rival'),
    name,
    xp: 250 + Math.floor(rng() * 2400),
    color: AVATAR_COLORS[i % AVATAR_COLORS.length],
  }));
  return { ...data, rivals };
}

export function driftRivals(data) {
  const today = todayStr();
  if (data.rivalsDrift === today || !data.rivals) return data;
  const rng = mulberry32(parseInt(hashStr(today), 36) + 99);
  return {
    ...data,
    rivalsDrift: today,
    rivals: data.rivals.map((r) => ({ ...r, xp: r.xp + Math.floor(rng() * 45) })),
  };
}

export function leaderboard(data, userName) {
  const rows = [
    ...(data.rivals || []).map((r) => ({ name: r.name, xp: r.xp, color: r.color, you: false })),
    { name: userName, xp: data.xp, color: '#c8f04b', you: true },
  ];
  return rows.sort((a, b) => b.xp - a.xp);
}

// ensure stats object exists and bump a counter
export function bumpStat(data, key, by = 1) {
  return { ...data, stats: { ...(data.stats || {}), [key]: (data.stats?.[key] || 0) + by } };
}

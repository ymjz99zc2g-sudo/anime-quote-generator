import { uid, clamp, todayStr, niceDate, addDays } from './utils.js';

const ACTIVITY_META = {
  Study: { icon: 'BookOpen', tint: 'lime' },
  Review: { icon: 'RotateCcw', tint: 'amber' },
  'Review + Quiz': { icon: 'Target', tint: 'violet' },
  'Mock Quiz': { icon: 'Zap', tint: 'pink' },
};

export function generatePlan(material, { examDate, dailyMinutes, weakTopicIds = [] }) {
  const topics = [...material.topics];
  const weak = new Set(weakTopicIds);
  const ordered = [...topics.filter((t) => weak.has(t.id)), ...topics.filter((t) => !weak.has(t.id))];

  const sessions = ordered.map((t) => {
    const defs = (material.definitions || []).filter((d) => d.topicId === t.id).length;
    return {
      id: uid('item'),
      topicId: t.id,
      title: t.title,
      activity: weak.has(t.id) ? 'Review' : 'Study',
      minutes: clamp(Math.round((t.estMinutes || 10) + 5 + defs * 0.5), 8, 90),
      priority: weak.has(t.id) ? 'high' : 'normal',
      done: false,
    };
  });

  const totalMin = sessions.reduce((a, s) => a + s.minutes, 0);
  const start = todayStr();
  const totalDays = Math.max(
    1,
    Math.round((new Date(`${examDate}T12:00:00`) - new Date(`${start}T12:00:00`)) / 86400000)
  );
  const capacity = Math.max(dailyMinutes, Math.ceil(totalMin / totalDays));

  const days = [];
  let cur = null;
  const pushDay = (offset) => {
    const date = addDays(start, offset);
    cur = { date, label: niceDate(date), items: [], minutes: 0 };
    days.push(cur);
    return cur;
  };
  pushDay(0);

  sessions.forEach((s, idx) => {
    if (!cur || cur.minutes + s.minutes > capacity) pushDay(days.length);
    cur.items.push(s);
    cur.minutes += s.minutes;
    // periodic review day
    if ((idx + 1) % 3 === 0 && idx < sessions.length - 1) {
      const rd = pushDay(days.length);
      rd.items.push({
        id: uid('item'),
        topicId: null,
        title: 'Spaced review + 5-question quiz',
        activity: 'Review + Quiz',
        minutes: Math.min(dailyMinutes, 20),
        priority: 'review',
        done: false,
      });
      rd.minutes = rd.items.reduce((a, x) => a + x.minutes, 0);
    }
  });

  // cap at exam day; merge overflow into earlier days
  while (days.length > totalDays) {
    const extra = days.pop();
    const target = days[days.length - 1];
    extra.items.forEach((it) => target.items.push(it));
    target.minutes += extra.minutes;
  }

  // final day: mock quiz
  if (days.length) {
    const last = days[days.length - 1];
    last.items.push({
      id: uid('item'),
      topicId: null,
      title: 'Full mock quiz + weak spots',
      activity: 'Mock Quiz',
      minutes: Math.min(dailyMinutes, 25),
      priority: 'high',
      done: false,
    });
    last.minutes = last.items.reduce((a, x) => a + x.minutes, 0);
  }

  // preserve done state from previous plan
  const prev = material.plan?.days || [];
  const prevDone = new Map();
  prev.forEach((d) => d.items.forEach((it) => it.topicId && prevDone.set(it.topicId, it.done)));
  days.forEach((d) => d.items.forEach((it) => { if (it.topicId && prevDone.has(it.topicId)) it.done = prevDone.get(it.topicId); }));

  return { examDate, dailyMinutes, days, createdAt: Date.now(), weakTopicIds };
}

export function planProgress(plan) {
  if (!plan) return { done: 0, total: 0, pct: 0 };
  let done = 0;
  let total = 0;
  plan.days.forEach((d) => d.items.forEach((it) => { total += 1; if (it.done) done += 1; }));
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

export { ACTIVITY_META };

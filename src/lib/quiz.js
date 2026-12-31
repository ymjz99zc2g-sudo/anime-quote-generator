import { uid, seededShuffle, termsOf } from './utils.js';

const shorten = (s, n = 120) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function uniqOptions(opts) {
  const seen = new Set();
  return opts.filter((o) => {
    const k = o.toLowerCase().trim();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function buildPool(material, topicId, seed) {
  const inScope = (tid) => !topicId || topicId === 'all' || tid === topicId;
  const defs = material.definitions.filter((d) => inScope(d.topicId));
  const facts = material.facts.filter((f) => inScope(f.topicId));
  const formulas = material.formulas.filter((f) => inScope(f.topicId));
  const mistakes = material.mistakes.filter((m) => inScope(m.topicId));
  const topics = material.topics.filter((t) => inScope(t.id));
  const pool = [];
  let s = seed;

  const nextSeed = () => (s += 1013904223) % 2147483647;

  // --- definition MCQ ---
  defs.forEach((d) => {
    const others = defs.filter((x) => x.term.toLowerCase() !== d.term.toLowerCase());
    if (!others.length) return;
    const picks = seededShuffle(others, nextSeed()).slice(0, 3);
    const opts = uniqOptions([shorten(d.def, 110), ...picks.map((p) => shorten(p.def, 110))]);
    if (opts.length < 2) return;
    pool.push({
      type: 'MCQ',
      question: `Which of the following best describes **${d.term}**?`,
      options: opts,
      correct: opts[0],
      explanation: `According to your material${d.page ? ` (p. ${d.page})` : ''}, **${d.term}** is ${d.def}`,
      difficulty: 'easy',
      topicId: d.topicId,
    });
  });

  // --- term matching MCQ ---
  defs.forEach((d) => {
    const others = defs.filter((x) => x.term.toLowerCase() !== d.term.toLowerCase());
    if (others.length < 1) return;
    const picks = seededShuffle(others, nextSeed()).slice(0, 3);
    const opts = uniqOptions([d.term, ...picks.map((p) => p.term)]);
    if (opts.length < 2) return;
    pool.push({
      type: 'MCQ',
      question: `Which term matches this description? “${shorten(d.def, 130)}”`,
      options: opts,
      correct: d.term,
      explanation: `Your material${d.page ? ` (p. ${d.page})` : ''} defines **${d.term}** as: ${d.def}`,
      difficulty: 'easy',
      topicId: d.topicId,
    });
  });

  // --- true / false ---
  defs.forEach((d) => {
    const others = defs.filter((x) => x.term.toLowerCase() !== d.term.toLowerCase());
    const swap = others.length && nextSeed() % 2 === 0;
    const other = swap ? seededShuffle(others, nextSeed())[0] : null;
    const isTrue = !swap;
    pool.push({
      type: 'True-False',
      question: `True or false: **${d.term}** — ${shorten(other ? other.def : d.def, 130)}`,
      options: ['True', 'False'],
      correct: isTrue ? 'True' : 'False',
      explanation: isTrue
        ? `Correct — your material${d.page ? ` (p. ${d.page})` : ''} states: ${d.def}`
        : `Not quite. **${d.term}** is actually: ${d.def} (p. ${d.page}). The statement mixes it up with **${other.term}**.`,
      difficulty: 'easy',
      topicId: d.topicId,
    });
  });

  // --- numeric fact MCQ ---
  const numFacts = facts.filter((f) => /\d/.test(f.text));
  numFacts.forEach((f) => {
    const m = f.text.match(/(\d+(?:[.,]\d+)?\s*(?:%|percent|million|billion|thousand|years?|days?|hours?|minutes?|metres?|meters?|kilograms?|kg|km|cm|mm|°[CF])?)/i);
    if (!m) return;
    const num = m[1].trim();
    const distract = numFacts
      .filter((x) => x !== f && /\d/.test(x.text))
      .map((x) => (x.text.match(/\d+(?:[.,]\d+)?\s*(?:%|percent|million|billion|thousand|years?|days?|hours?|minutes?|metres?|meters?|kilograms?|kg|km|cm|mm|°[CF])?/i) || [])[0])
      .filter(Boolean);
    if (!distract.length) return;
    const picks = seededShuffle(distract, nextSeed()).slice(0, 3);
    const opts = uniqOptions([num, ...picks]);
    if (opts.length < 2) return;
    const blanked = f.text.replace(m[0], '____');
    pool.push({
      type: 'MCQ',
      question: `Fill in the blank from your material: “${shorten(blanked, 160)}”`,
      options: opts,
      correct: num,
      explanation: `Your material${f.page ? ` (p. ${f.page})` : ''} states: ${f.text}`,
      difficulty: 'medium',
      topicId: f.topicId,
    });
  });

  // --- formula MCQ ---
  formulas.forEach((f) => {
    const others = formulas.filter((x) => x !== f);
    if (!others.length) return;
    const picks = seededShuffle(others, nextSeed()).slice(0, 3);
    const opts = uniqOptions([shorten(f.raw, 90), ...picks.map((p) => shorten(p.raw, 90))]);
    if (opts.length < 2) return;
    pool.push({
      type: 'MCQ',
      question: `Which formula is tied to **${f.context || 'this topic'}** in your material?`,
      options: opts,
      correct: opts[0],
      explanation: `Found in your material${f.page ? ` (p. ${f.page})` : ''}: ${f.raw}`,
      difficulty: 'medium',
      topicId: f.topicId,
    });
  });

  // --- common-confusion MCQ ---
  mistakes.forEach((mm) => {
    const others = mistakes.filter((x) => x !== mm);
    if (!others.length) return;
    const picks = seededShuffle(others, nextSeed()).slice(0, 3);
    const opts = uniqOptions([shorten(mm.text, 120), ...picks.map((p) => shorten(p.text, 120))]);
    if (opts.length < 2) return;
    pool.push({
      type: 'MCQ',
      question: `Which of the following does your material flag as a point of confusion?`,
      options: opts,
      correct: opts[0],
      explanation: `Your material${mm.page ? ` (p. ${mm.page})` : ''} notes: ${mm.text}`,
      difficulty: 'hard',
      topicId: mm.topicId,
    });
  });

  // --- short answer ---
  defs.slice(0, 10).forEach((d) => {
    pool.push({
      type: 'Short Answer',
      question: `Define **${d.term}** in your own words.`,
      options: [],
      correct: d.def,
      explanation: `From your material${d.page ? ` (p. ${d.page})` : ''}: ${d.def}`,
      difficulty: 'easy',
      topicId: d.topicId,
    });
  });
  facts.slice(0, 6).forEach((f) => {
    const t = topics.find((x) => x.id === f.topicId);
    pool.push({
      type: 'Short Answer',
      question: `State one key fact about **${t ? t.title : 'this topic'}**.`,
      options: [],
      correct: f.text,
      explanation: `Your material${f.page ? ` (p. ${f.page})` : ''} says: ${f.text}`,
      difficulty: 'medium',
      topicId: f.topicId,
    });
  });

  return pool;
}

export function generateQuiz(material, { count = 10, difficulty = 'mixed', topicId = 'all', seed = Date.now() % 2147483647 } = {}) {
  const pool = buildPool(material, topicId, seed);
  let qs;
  if (difficulty === 'mixed') {
    qs = seededShuffle(pool, seed);
  } else {
    const exact = pool.filter((q) => q.difficulty === difficulty);
    const rest = seededShuffle(pool.filter((q) => q.difficulty !== difficulty), seed);
    qs = [...exact, ...rest];
  }
  return qs.slice(0, count).map((q, i) => {
    let options = q.options;
    if (q.type === 'MCQ') options = seededShuffle(q.options, seed + i * 7919);
    return {
      ...q,
      id: uid('q'),
      options,
      correctAnswer: q.correct,
      answered: null,
      wasCorrect: null,
    };
  });
}

export function gradeAnswer(q, response) {
  if (q.type === 'Short Answer') {
    const a = new Set(termsOf(q.correctAnswer));
    const b = termsOf(response);
    if (!b.length || !a.size) return false;
    const hit = b.filter((t) => a.has(t)).length;
    const overlap = hit / Math.min(a.size, b.length);
    return overlap >= 0.6 || (hit >= 2 && hit / a.size >= 0.5);
  }
  return String(response).trim() === String(q.correctAnswer).trim();
}

export const XP_BY_DIFFICULTY = { easy: 10, medium: 15, hard: 20 };

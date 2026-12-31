import {
  tokenize,
  termsOf,
  wordCount,
  splitSentences,
  guessSubject,
  clamp,
  uid,
} from './utils.js';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const cleanTitle = (t) => String(t).replace(/\s+/g, ' ').trim().replace(/[.:;\s]+$/, '');

const stripNum = (t) => {
  const s = cleanTitle(t)
    .replace(/^(?:chapter|unit|module|part|book|section|lesson)\s+[a-z0-9]+[.:]?\s*/i, '')
    .replace(/^\s*\d+(?:\.\d+)*[.):]?\s*/, '')
    .trim();
  return s || cleanTitle(t);
};

function medianSize(blocks) {
  const sizes = blocks.map((b) => b.size).filter((s) => s > 0).sort((a, b) => a - b);
  if (!sizes.length) return 12;
  return sizes[Math.floor(sizes.length / 2)];
}

function detectLevel(b, body) {
  if (b.levelHint) return clamp(b.levelHint, 1, 3);
  const t = b.text.trim();
  if (!t || t.length > 110) return 0;
  if (/^(chapter|unit|module|part|book|section|lesson)\b[\s:.\-]*[a-z0-9]+/i.test(t)) return 1;
  const num = t.match(/^(\d+(?:\.\d+)*)[.):]?\s+\S/);
  if (num) return clamp(num[1].split('.').length, 1, 3);
  const letters = t.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 4 && t === t.toUpperCase() && /[A-Z]/.test(t) && t.length < 70) return 2;
  const size = b.size || body;
  if (size >= body * 1.35 && t.length < 90) return 1;
  if (size >= body * 1.14 && t.length < 90) return 2;
  if (b.bold && size >= body * 1.01 && t.length < 80) return 2;
  // title-case heading: every word capitalized, no ending punctuation
  const words = t.split(/\s+/);
  if (
    words.length <= 8 &&
    t.length < 70 &&
    !/[.!?,;:]$/.test(t) &&
    words.filter((w) => /^[A-Z]/.test(w)).length >= Math.ceil(words.length * 0.7)
  ) {
    return size >= body * 1.05 ? 2 : 3;
  }
  return 0;
}

/* ---------------- extraction helpers ---------------- */

function collectCandidates(blocks, topics) {
  const cand = new Map(); // lowercase -> {term, count}
  const add = (term, n = 1) => {
    const t = String(term).trim();
    if (t.length < 3 || t.length > 60) return;
    if (!/^[A-Za-z][\w\- ]*$/.test(t)) return;
    const words = t.split(/\s+/);
    if (words.length > 6) return;
    if (['chapter', 'unit', 'module', 'section', 'part', 'figure', 'table', 'page', 'summary'].includes(t.toLowerCase())) return;
    const key = t.toLowerCase();
    const cur = cand.get(key);
    if (cur) cur.count += n;
    else cand.set(key, { term: t, count: n });
  };

  // headings
  topics.forEach((t) => add(t.title, 8));
  // capitalized phrases in text
  const allText = blocks.map((b) => b.text).join(' ');
  const caps = allText.match(/\b([A-Z][a-z]+(?:\s+(?:of|the|and|in|for|to|[A-Z][a-z]+)){0,4})\b/g) || [];
  caps.forEach((c) => add(c, 1));
  // frequent terms
  const freq = new Map();
  tokenize(allText).forEach((t) => freq.set(t, (freq.get(t) || 0) + 1));
  [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80).forEach(([t, n]) => {
    // try to recover original casing, tolerating the stripped suffix
    const re = new RegExp(`\\b${escapeRe(t)}(?:s|es|ing|ed)?\\b`, 'i');
    const m = allText.match(re);
    add(m ? m[0] : t, n);
  });
  return [...cand.values()].sort((a, b) => b.count - a.count || b.term.length - a.term.length);
}

const DEF_VERBS =
  '(?:is|are|was|were|refers to|is defined as|can be defined as|means|describes|occurs when|consists of|is called|is known as)';

function extractDefinitions(sentences, candidates) {
  const defs = [];
  const seen = new Set();
  const sorted = [...candidates].sort((a, b) => b.term.length - a.term.length);
  for (const s of sentences) {
    if (s.length < 20 || s.length > 320) continue;
    for (const c of sorted.slice(0, 120)) {
      const re = new RegExp(
        `^(?:a|an|the)?\\s*${escapeRe(c.term)}\\s+${DEF_VERBS}\\s+(.{5,280})$`,
        'i'
      );
      const m = s.match(re);
      if (m) {
        const key = c.term.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          defs.push({
            term: cleanTitle(c.term).replace(/^(?:the|a|an)\s+/i, ''),
            def: m[1].replace(/\s+[.]+$/, '.').trim(),
            page: null,
          });
        }
        break;
      }
    }
    if (defs.length >= 14) break;
  }
  return defs;
}

const MATH_RE = /[=≈≤≥<>∑∫√∞±×÷πΔθαβγμλ]/;

function extractFormulas(sentences, topicTitle) {
  const out = [];
  const seen = new Set();
  for (const s of sentences) {
    if (s.length < 4 || s.length > 200) continue;
    if (!MATH_RE.test(s)) continue;
    if (!/[a-zA-Z]/.test(s)) continue;
    const key = s.toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ raw: s.replace(/\s+/g, ' ').trim(), context: topicTitle });
    if (out.length >= 8) break;
  }
  return out;
}

const FACT_CUE =
  /^(important|note|key point|remember|keep in mind|in summary|it is essential|critical|significantly)\b|(^|\b)\d{1,4}([.,]\d+)?\s*(%|percent|million|billion|years?|days?|hours?|minutes?|metres?|meters?|kilograms?|kg|km|°[cf])\b|\b(19|20)\d{2}\b/i;

function extractFacts(sentences) {
  const out = [];
  for (const s of sentences) {
    if (s.length < 25 || s.length > 240) continue;
    if (!FACT_CUE.test(s)) continue;
    out.push(s);
    if (out.length >= 10) break;
  }
  return out;
}

const MISTAKE_RE =
  /(common (mistake|error|misconception)|misconception|often confused|confused with|not to be confused|do not confuse|incorrect(ly)?|unlike|whereas|in contrast|on the other hand|vs\.?|versus|differs from|mistaken|not the same as)/i;

function extractMistakes(sentences) {
  const out = [];
  for (const s of sentences) {
    if (s.length < 25 || s.length > 260) continue;
    if (MISTAKE_RE.test(s)) out.push(s);
    if (out.length >= 6) break;
  }
  return out;
}

const EXAMPLE_RE = /\b(for example|for instance|such as|e\.g\.|consider the case)\b/i;

function scoreSentence(s, freq, pos) {
  const toks = tokenize(s);
  if (!toks.length) return 0;
  let sc = 0;
  toks.forEach((t) => (sc += freq.get(t) || 0));
  sc = sc / Math.sqrt(toks.length);
  if (pos < 3) sc *= 1.4;
  if (s.length > 220) sc *= 0.5;
  return sc;
}

/* ---------------- main ---------------- */

export function analyzeDocument({ name, pages, blocks }) {
  const fullText = pages.map((p) => p.text).join('\n');
  const words = wordCount(fullText);
  const subject = guessSubject(fullText);
  const body = medianSize(blocks);

  const leveled = blocks.map((b) => ({ ...b, level: detectLevel(b, body) }));

  // ---- hierarchy ----
  const chapters = [];
  const topics = [];
  let curChapter = null;
  let curTopic = null;

  const ensureTopic = (page) => {
    if (!curChapter) {
      curChapter = { id: uid('ch'), title: 'Overview', page, topics: [] };
      chapters.push(curChapter);
    }
    if (!curTopic) {
      curTopic = { id: uid('tp'), chapterId: curChapter.id, title: 'Overview', page, order: topics.length, blockIdxs: [] };
      topics.push(curTopic);
      curChapter.topics.push(curTopic.id);
    }
    return curTopic;
  };

  leveled.forEach((b, i) => {
    if (b.level === 1) {
      curChapter = { id: uid('ch'), title: stripNum(b.text), page: b.page, topics: [] };
      chapters.push(curChapter);
      curTopic = null;
      b.topicId = null;
    } else if (b.level === 2) {
      if (!curChapter) {
        curChapter = { id: uid('ch'), title: 'Overview', page: b.page, topics: [] };
        chapters.push(curChapter);
      }
      curTopic = { id: uid('tp'), chapterId: curChapter.id, title: stripNum(b.text), page: b.page, order: topics.length, blockIdxs: [] };
      topics.push(curTopic);
      curChapter.topics.push(curTopic.id);
      b.topicId = curTopic.id;
      b.topicTitle = curTopic.title;
    } else {
      const t = ensureTopic(b.page);
      t.blockIdxs.push(i);
      b.topicId = t.id;
    }
  });

  // ---- auto-segment when structure is thin ----
  if (topics.length < 2 && words > 400) {
    const contentIdx = leveled.map((b, i) => (b.level === 0 ? i : -1)).filter((i) => i >= 0);
    const per = Math.ceil(contentIdx.length / Math.min(10, Math.max(2, Math.round(words / 650))));
    const freq = new Map();
    tokenize(fullText).forEach((t) => freq.set(t, (freq.get(t) || 0) + 1));
    chapters.length = 0;
    topics.length = 0;
    curChapter = { id: uid('ch'), title: 'Overview', page: 1, topics: [] };
    chapters.push(curChapter);
    const groups = [];
    for (let i = 0; i < contentIdx.length; i += per) groups.push(contentIdx.slice(i, i + per));
    groups.forEach((g, gi) => {
      const text = g.map((i) => leveled[i].text).join(' ');
      const tf = new Map();
      tokenize(text).forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
      const top = [...tf.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
      const title = top.length
        ? top.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
        : `Section ${gi + 1}`;
      const t = {
        id: uid('tp'),
        chapterId: curChapter.id,
        title: title.length > 48 ? `Section ${gi + 1}` : title,
        page: leveled[g[0]].page,
        order: topics.length,
        blockIdxs: g,
      };
      topics.push(t);
      curChapter.topics.push(t.id);
      g.forEach((i) => (leveled[i].topicId = t.id));
    });
    // clear topicId for heading blocks
    leveled.forEach((b) => {
      if (b.level > 0) b.topicId = null;
    });
  }

  // ---- per-topic enrichment ----
  topics.forEach((t) => {
    t.blockIdxs.forEach((i) => {
      leveled[i].topicTitle = t.title;
    });
  });

  const candidates = collectCandidates(leveled, topics);
  const freq = new Map();
  tokenize(fullText).forEach((t) => freq.set(t, (freq.get(t) || 0) + 1));

  const allDefs = [];
  const allFormulas = [];
  const allFacts = [];
  const allMistakes = [];

  topics.forEach((t) => {
    const text = t.blockIdxs.map((i) => leveled[i].text).join('\n');
    const sents = splitSentences(text);
    t.wordCount = wordCount(text);
    t.summary = '';
    t.keyPoints = [];
    t.examples = [];
    t.concepts = [];
    t.estMinutes = Math.max(4, Math.round(t.wordCount / 250) + 2);

    const scored = sents
      .map((s, i) => ({ s, i, sc: scoreSentence(s, freq, i) }))
      .sort((a, b) => b.sc - a.sc);
    t.summary = scored
      .slice(0, 2)
      .sort((a, b) => a.i - b.i)
      .map((x) => x.s)
      .join(' ');
    t.keyPoints = scored
      .slice(0, 5)
      .sort((a, b) => a.i - b.i)
      .map((x) => x.s);
    t.examples = sents.filter((s) => EXAMPLE_RE.test(s)).slice(0, 3);
    t.concepts = [...new Set(tokenize(text).filter((x) => x.length > 4))].slice(0, 8);

    const defs = extractDefinitions(sents, candidates).map((d) => ({ ...d, page: t.page, topicId: t.id }));
    const formulas = extractFormulas(sents, t.title).map((f) => ({ ...f, page: t.page, topicId: t.id }));
    const facts = extractFacts(sents).map((f) => ({ text: f, page: t.page, topicId: t.id }));
    const mistakes = extractMistakes(sents).map((m) => ({ text: m, page: t.page, topicId: t.id }));

    t.definitions = defs;
    t.formulas = formulas;
    t.facts = facts;
    t.mistakes = mistakes;
    allDefs.push(...defs);
    allFormulas.push(...formulas);
    allFacts.push(...facts);
    allMistakes.push(...mistakes);
  });

  // ---- global collections ----
  const defByTerm = new Map();
  allDefs.forEach((d) => {
    const k = d.term.toLowerCase();
    if (!defByTerm.has(k)) defByTerm.set(k, d);
  });

  const meaningful = candidates.filter((c) => c.count >= 2);
  const conceptPool = meaningful.length ? meaningful : candidates;
  const concepts = conceptPool.slice(0, 42).map((c) => ({
    term: c.term,
    def: defByTerm.get(c.term.toLowerCase())?.def || '',
    page: defByTerm.get(c.term.toLowerCase())?.page || null,
  }));

  const docSents = splitSentences(fullText);
  const docScored = docSents
    .map((s, i) => ({ s, i, sc: scoreSentence(s, freq, i) }))
    .sort((a, b) => b.sc - a.sc);
  const overview =
    docScored.slice(0, 2).sort((a, b) => a.i - b.i).map((x) => x.s).join(' ') ||
    `${name} — ${subject} material with ${topics.length} topics.`;

  const summary = {
    overview,
    mustKnow: allDefs.slice(0, 12).map((d) => ({ label: d.term, detail: d.def, page: d.page })),
    shouldKnow: [
      ...allFormulas.slice(0, 8).map((f) => ({ label: f.context || 'Formula', detail: f.raw, page: f.page })),
      ...allFacts.slice(0, 8).map((f) => ({ label: 'Key fact', detail: f.text, page: f.page })),
    ],
    goodToKnow: concepts.filter((c) => !c.def).slice(0, 10).map((c) => ({ label: c.term, detail: '' })),
  };

  const estimates = {
    readingMinutes: Math.max(1, Math.round(words / 250)),
    conceptCount: concepts.length,
    termCount: allDefs.length,
    quizQuestions: clamp(allDefs.length * 2 + allFacts.length + allFormulas.length, 5, 60),
    flashcards: clamp(allDefs.length + allFormulas.length + Math.round(allFacts.length / 2), 5, 120),
  };

  return {
    blocks: leveled,
    chapters,
    topics,
    concepts,
    definitions: allDefs.slice(0, 80),
    formulas: allFormulas.slice(0, 60),
    facts: allFacts.slice(0, 100),
    mistakes: allMistakes.slice(0, 40),
    summary,
    estimates,
    subject,
    words,
    name,
  };
}

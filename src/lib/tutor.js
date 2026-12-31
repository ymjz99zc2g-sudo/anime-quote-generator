import { tokenize, splitSentences } from './utils.js';
import { searchChunks } from './retrieval.js';

const CANNOT =
  '**Based on your uploaded material, I cannot answer this. Additional resources may be needed.**';

const cite = (page) => (page ? ` (p. ${page})` : '');

function topicOf(material, id) {
  return material.topics.find((t) => t.id === id);
}

function weakestTopics(material) {
  return material.topics
    .map((t) => {
      const p = material.progress?.[t.id] || {};
      const acc = p.quizTotal >= 2 ? p.quizCorrect / p.quizTotal : null;
      const cards = p.cardsTotal >= 3 ? p.cardsKnown / p.cardsTotal : null;
      let score = 1;
      let why = 'Not studied yet';
      if (acc !== null && cards !== null) {
        score = acc * 0.6 + cards * 0.4;
        why = `Quiz accuracy ${Math.round(acc * 100)}% · cards ${Math.round(cards * 100)}%`;
      } else if (acc !== null) {
        score = acc;
        why = `Quiz accuracy ${Math.round(acc * 100)}%`;
      } else if (cards !== null) {
        score = cards;
        why = `Cards known ${Math.round(cards * 100)}%`;
      } else if (p.studiedMinutes > 0) {
        score = 0.85;
        why = 'Started, but no practice data yet';
      }
      return { id: t.id, title: t.title, score, why };
    })
    .sort((a, b) => a.score - b.score);
}

function findTerm(material, q) {
  const qToks = new Set(tokenize(q));
  if (!qToks.size) return null;
  let best = null;
  let bestScore = 0;
  const candidates = [
    ...material.definitions.map((d) => d.term),
    ...material.topics.map((t) => t.title),
    ...material.concepts.map((c) => c.term),
  ];
  candidates.forEach((term) => {
    const tt = new Set(tokenize(term));
    if (!tt.size) return;
    let sc = 0;
    tt.forEach((t) => qToks.has(t) && (sc += 1));
    sc = sc / tt.size;
    if (sc > bestScore) {
      bestScore = sc;
      best = term;
    }
  });
  return bestScore >= 0.5 ? best : null;
}

function definitionAnswer(material, term) {
  const d = material.definitions.find((x) => x.term.toLowerCase() === term.toLowerCase());
  if (!d) return null;
  let md = `**${d.term}** — ${d.def}\n\n**Source:** your uploaded material${cite(d.page)}.`;
  const t = material.topics.find((x) => x.title.toLowerCase() === d.term.toLowerCase());
  if (t && t.summary) md += `\n\n**In context:** ${t.summary}`;
  md += `\n\nWant to check it stuck? Ask "test me on ${d.term}".`;
  return { text: md, topicId: d.topicId };
}

function topicAnswer(material, t, isFollowUp = false) {
  let md = `### ${t.title}\n\n${t.summary || 'No summary available for this topic yet.'}`;
  if (isFollowUp) md = `Here it is again, cleanly:\n\n${md}`;
  if (t.keyPoints?.length) {
    md += '\n\n**Key points**\n';
    t.keyPoints.slice(0, 3).forEach((k) => (md += `- ${k}\n`));
  }
  if (t.examples?.length) {
    md += `\n\n**Example**\n${t.examples[0]}`;
  }
  if (t.mistakes?.length) {
    md += `\n\n**Common mistake**\n${t.mistakes[0]}`;
  }
  md += '\n\n**Quick check:** can you explain it back in your own words? Or say "test me" and I\'ll quiz you.';
  return { text: md, topicId: t.id };
}

function chapterAnswer(material, ch) {
  const topics = material.topics.filter((t) => t.chapterId === ch.id);
  let md = `### ${ch.title}\n\nThis chapter covers **${topics.length} topic${topics.length === 1 ? '' : 's'}**:\n\n`;
  topics.forEach((t, i) => {
    md += `${i + 1}. **${t.title}** — ${t.summary || 'key topic'}\n`;
  });
  md += '\nAsk me about any single topic (e.g. "explain the second one") or say "teach me this chapter".';
  return { text: md, topicId: topics[0]?.id || null };
}

function compareAnswer(material, q) {
  const qToks = new Set(tokenize(q));
  const seenStems = new Set();
  const scored = material.concepts
    .map((c) => {
      const tt = new Set(tokenize(c.term));
      let sc = 0;
      tt.forEach((t) => qToks.has(t) && (sc += 1));
      return { c, sc: tt.size ? sc / tt.size : 0 };
    })
    .filter((x) => {
      if (x.sc <= 0.34) return false;
      const key = [...new Set(tokenize(x.c.term))].sort().join(' ');
      if (seenStems.has(key)) return false;
      seenStems.add(key);
      return true;
    })
    .sort((a, b) => b.sc - a.sc);
  const [a, b] = scored;
  if (!a || !b) {
    return {
      text: `${CANNOT}\n\nI couldn't find two clearly distinct concepts in your question. Try "compare ${material.concepts[0]?.term || 'concept A'} and ${material.concepts[1]?.term || 'concept B'}".`,
    };
  }
  const da = material.definitions.find((d) => d.term.toLowerCase() === a.c.term.toLowerCase());
  const db = material.definitions.find((d) => d.term.toLowerCase() === b.c.term.toLowerCase());
  let md = `Here's the distinction from **${material.name}**:\n\n| | ${a.c.term} | ${b.c.term} |\n|---|---|---|\n| Meaning | ${da ? da.def : a.c.def || '—'} | ${db ? db.def : b.c.def || '—'} |`;
  const rel = material.mistakes.find(
    (m) =>
      m.text.toLowerCase().includes(a.c.term.toLowerCase()) &&
      m.text.toLowerCase().includes(b.c.term.toLowerCase())
  );
  if (rel) md += `\n\n**Watch out:** ${rel.text}`;
  md += '\n\nFrom your uploaded material. Want a quick check on these two?';
  return { text: md };
}

function retrievalAnswer(material, hits, q) {
  const top = hits[0];
  if (!top || top.score < 0.02) return null;
  const sents = splitSentences(top.chunk.text);
  const qToks = new Set(tokenize(q));
  const best = sents
    .map((s) => {
      const st = new Set(tokenize(s));
      let sc = 0;
      st.forEach((t) => qToks.has(t) && (sc += 1));
      return { s, sc };
    })
    .sort((a, b) => b.sc - a.sc)[0];
  let md = `**From your uploaded material**${top.chunk.page ? ` (p. ${top.chunk.page})` : ''}${top.chunk.title ? ` — ${top.chunk.title}` : ''}:\n\n${best ? best.s : top.chunk.text.slice(0, 320)}`;
  if (hits[1] && hits[1].score > top.score * 0.6) {
    md += `\n\n**Also relevant:** ${splitSentences(hits[1].chunk.text)[0] || hits[1].chunk.text.slice(0, 200)}`;
  }
  return { text: md, topicId: top.chunk.topicId };
}

function teachAnswer(material, topic) {
  const t = topic || material.topics[0];
  if (!t) return { text: CANNOT };
  let md = `Let's learn **${t.title}** properly.\n\n### 1. What you need to know\n`;
  (t.concepts || []).slice(0, 5).forEach((c) => (md += `- ${c}\n`));
  md += `\n### 2. The core idea\n${t.summary || 'See your material summary.'}\n`;
  if (t.keyPoints?.length) {
    md += `\n### 3. How it works\n`;
    t.keyPoints.slice(0, 3).forEach((k, i) => (md += `${i + 1}. ${k}\n`));
  }
  if (t.examples?.length) md += `\n### 4. Example\n${t.examples[0]}\n`;
  md += `\n### 5. Check your understanding\nTry answering this: **what is the main idea of ${t.title} in one sentence?**\n\nThen say "test me" and I'll quiz you on it.`;
  return { text: md, topicId: t.id };
}

export function answerQuestion({ material, chunks, index, question, lastTopicId }) {
  const q = question.trim();
  const lq = q.toLowerCase();

  if (/^(hi|hello|hey|yo|sup|good (morning|afternoon|evening))\b/.test(lq) && lq.length < 30) {
    return {
      text: `Hey! I'm **LOCKIN**, locked onto *${material.name}*. Ask me anything about this material — "explain chapter 4", "what should I memorize?", "test me".`,
    };
  }

  if (/\b(test me|quiz me|practice questions?|give me questions?|exam me)\b/.test(lq)) {
    return {
      text: `Let's check your understanding. I'll build a quiz straight from **${material.name}**.\n\nPick 5, 10 or 20 questions.`,
      action: { label: 'Start quiz', to: `/materials/${material.id}/quiz` },
    };
  }

  if (/(memorize|memorise|most important|what should i (study|revise|review)|key points?|main points?|what.*supposed to know)/.test(lq)) {
    const must = material.summary?.mustKnow || [];
    const should = material.summary?.shouldKnow || [];
    if (!must.length && !should.length) {
      return { text: `${CANNOT}\n\nTry asking about a specific chapter or term instead.` };
    }
    let md = `Here's what actually matters in **${material.name}**:\n\n**MUST KNOW**\n`;
    must.slice(0, 6).forEach((m) => (md += `- **${m.label}** — ${m.detail}\n`));
    if (should.length) {
      md += '\n**SHOULD KNOW**\n';
      should.slice(0, 5).forEach((s) => (md += `- ${s.detail}\n`));
    }
    md += '\nEverything else is good to know — but start here.';
    return { text: md };
  }

  if (/(weak|struggle|worst|hardest|bad at|improve|what.*miss)/.test(lq)) {
    const weak = weakestTopics(material);
    if (!weak.length || weak[0].score >= 0.99) {
      return {
        text: "I don't have enough quiz or flashcard data yet to spot weaknesses. Take a quiz or review some cards first, and I'll track it here.",
      };
    }
    let md = `Based on your performance in **${material.name}**, these need the most work:\n\n`;
    weak.slice(0, 3).forEach((t) => (md += `- **${t.title}** — ${t.why}\n`));
    md += '\nWant a targeted review session?';
    return {
      text: md,
      topicId: weak[0].id,
      action: { label: 'Start a quiz', to: `/materials/${material.id}/quiz` },
    };
  }

  // chapter / unit references
  const chapMatch = lq.match(/(?:chapter|unit|module|section|part)\s*(\d+|[a-z]+)/);
  if (chapMatch) {
    const raw = chapMatch[1];
    let ch = null;
    if (/^\d+$/.test(raw)) {
      const n = parseInt(raw, 10);
      ch = material.chapters.find((c) => c.title.toLowerCase().includes(raw)) || material.chapters[n - 1];
    } else {
      ch = material.chapters.find((c) => c.title.toLowerCase().includes(raw));
    }
    if (ch) return chapterAnswer(material, ch);
    const t = material.topics.find((x) => x.title.toLowerCase().includes(raw));
    if (t) return topicAnswer(material, t);
  }

  if (/(compare|difference between|differ|vs\.?|versus|distinguish|contrast)/.test(lq)) {
    return compareAnswer(material, q);
  }

  if (/(formula|equation|calculate|solve|compute)/.test(lq)) {
    const fs = (material.formulas || []).filter((f) => !lastTopicId || f.topicId === lastTopicId);
    if (!fs.length) return { text: `${CANNOT}\n\nI couldn't find formulas in this material.` };
    let md = `Formulas in **${material.name}**:\n\n`;
    fs.slice(0, 6).forEach((f) => (md += `- ${f.raw}${f.context ? ` — *${f.context}*` : ''}\n`));
    md += '\nFrom your uploaded material.';
    return { text: md };
  }

  if (/\b(example|instance|such as|for instance)\b/.test(lq)) {
    const all = material.topics.flatMap((t) => (t.examples || []).map((e) => ({ e, t })));
    const facts = material.facts.filter((f) => /for example|such as|e\.g\./i.test(f.text));
    if (!all.length && !facts.length) {
      return { text: `${CANNOT}\n\nI couldn't find a worked example in this material. Try asking about a specific concept.` };
    }
    const pick = all[0] || { e: facts[0].text, t: topicOf(material, facts[0].topicId) };
    return {
      text: `**Example**${pick.t ? ` — ${pick.t.title}` : ''}:\n\n${pick.e}\n\nFrom your uploaded material. Want another? Ask "give me another example".`,
      topicId: pick.t?.id,
    };
  }

  if (/teach me|walk me through|lesson|learn this/.test(lq)) {
    const chapMatch2 = lq.match(/(?:chapter|unit|module|section)\s*(\d+)/);
    let topic = lastTopicId ? topicOf(material, lastTopicId) : null;
    if (chapMatch2) {
      const ch = material.chapters[parseInt(chapMatch2[1], 10) - 1];
      if (ch) topic = topicOf(material, ch.topics[0]);
    }
    return teachAnswer(material, topic);
  }

  // direct term / definition lookup
  const term = findTerm(material, q);
  if (term) {
    const def = definitionAnswer(material, term);
    if (def) return def;
    const t = material.topics.find((x) => x.title.toLowerCase() === term.toLowerCase());
    if (t) return topicAnswer(material, t);
  }

  // follow-up references
  if (lastTopicId && /^(explain )?(this|that|it|again|the (first|second|third|last) one)/.test(lq)) {
    const t = topicOf(material, lastTopicId);
    if (t) return topicAnswer(material, t, true);
  }

  // grounded retrieval
  const hits = searchChunks(index, chunks, q, 3);
  const ra = retrievalAnswer(material, hits, q);
  if (ra) return ra;

  return {
    text: `${CANNOT}\n\nTry rephrasing, or ask about a specific chapter or term from your material.`,
  };
}

import { uid } from './utils.js';

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function bestSentence(material, term) {
  const re = new RegExp(escapeRe(term), 'i');
  for (const t of material.topics) {
    if (t.summary && re.test(t.summary)) return t.summary;
  }
  for (const t of material.topics) {
    const kp = (t.keyPoints || []).find((s) => re.test(s));
    if (kp) return kp;
  }
  return material.summary?.overview || '';
}

export function generateCards(material) {
  const cards = [];
  material.definitions.forEach((d) => {
    cards.push({
      id: uid('card'),
      kind: 'definition',
      front: `What is **${d.term}**?`,
      back: d.def,
      sub: d.page ? `p. ${d.page}` : null,
      topicId: d.topicId,
    });
  });
  material.formulas.forEach((f) => {
    cards.push({
      id: uid('card'),
      kind: 'formula',
      front: `Recall the relationship behind **${f.context || 'this topic'}**.`,
      back: f.raw,
      sub: f.page ? `p. ${f.page}` : null,
      topicId: f.topicId,
    });
  });
  material.facts.slice(0, 40).forEach((f) => {
    cards.push({
      id: uid('card'),
      kind: 'fact',
      front: `Remember: “${f.text.split(/\s+/).slice(0, 7).join(' ')}…”`,
      back: f.text,
      sub: f.page ? `p. ${f.page}` : null,
      topicId: f.topicId,
    });
  });
  material.concepts
    .filter((c) => !c.def)
    .slice(0, 20)
    .forEach((c) => {
      const s = bestSentence(material, c.term);
      if (s) {
        cards.push({
          id: uid('card'),
          kind: 'concept',
          front: `Explain: **${c.term}**`,
          back: s,
          sub: null,
          topicId: null,
        });
      }
    });
  return cards.slice(0, 120);
}

export function rateCard(prev, rating) {
  const s = prev || { ease: 2.5, interval: 0, reps: 0, known: false };
  let { ease, interval, reps } = s;
  reps += 1;
  if (rating === 'again') {
    ease = Math.max(1.3, ease - 0.2);
    interval = 0;
  } else if (rating === 'hard') {
    ease = Math.max(1.3, ease - 0.15);
    interval = Math.max(1, Math.round(interval * 1.2));
  } else if (rating === 'good') {
    interval = interval === 0 ? 1 : Math.round(interval * ease);
  } else {
    ease = ease + 0.15;
    interval = interval === 0 ? 3 : Math.round(interval * ease * 1.3);
  }
  const known = (rating === 'good' || rating === 'easy') && interval >= 1;
  return {
    ease,
    interval,
    reps,
    due: Date.now() + interval * 86400000,
    known,
    lastRating: rating,
  };
}

export function dueCards(material, cards) {
  const now = Date.now();
  return cards.filter((c) => {
    const st = material.cardStates?.[c.id];
    return !st || !st.known || st.due <= now;
  });
}

export function knownCount(material, cards) {
  return cards.filter((c) => material.cardStates?.[c.id]?.known).length;
}

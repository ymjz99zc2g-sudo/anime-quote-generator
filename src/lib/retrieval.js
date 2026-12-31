import { tokenize, wordCount, splitSentences } from './utils.js';

// Split leveled blocks into retrieval chunks (grouped per topic, ~350 words).
export function buildChunks(blocks) {
  const chunks = [];
  let cur = null;
  const flush = () => {
    if (cur && cur.texts.join(' ').trim()) {
      chunks.push({
        id: `ch${chunks.length}`,
        topicId: cur.topicId,
        title: cur.title || '',
        page: cur.page,
        text: cur.texts.join(' '),
      });
    }
  };
  for (const b of blocks) {
    if (!cur || cur.topicId !== b.topicId) {
      flush();
      cur = { topicId: b.topicId, title: b.topicTitle || '', page: b.page, texts: [] };
    }
    cur.texts.push(b.text);
  }
  flush();

  const out = [];
  for (const c of chunks) {
    if (wordCount(c.text) <= 420) {
      out.push({ ...c, id: `ch${out.length}` });
      continue;
    }
    const sents = splitSentences(c.text);
    let group = [];
    let w = 0;
    for (const s of sents) {
      group.push(s);
      w += wordCount(s);
      if (w >= 340) {
        out.push({ id: `ch${out.length}`, topicId: c.topicId, title: c.title, page: c.page, text: group.join(' ') });
        group = [];
        w = 0;
      }
    }
    if (group.length) {
      out.push({ id: `ch${out.length}`, topicId: c.topicId, title: c.title, page: c.page, text: group.join(' ') });
    }
  }
  return out;
}

// term -> Map(chunkId -> tf)
export function buildIndex(chunks) {
  const idx = new Map();
  chunks.forEach((c) => {
    const tf = new Map();
    tokenize(c.text).forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
    tf.forEach((v, t) => {
      if (!idx.has(t)) idx.set(t, new Map());
      idx.get(t).set(c.id, v);
    });
  });
  return idx;
}

export function searchChunks(index, chunks, query, limit = 3) {
  const qToks = tokenize(query);
  if (!qToks.length) return [];
  const byId = new Map(chunks.map((c) => [c.id, c]));
  const scores = new Map();
  qToks.forEach((t) => {
    const post = index.get(t);
    if (post) post.forEach((tf, cid) => scores.set(cid, (scores.get(cid) || 0) + tf));
  });
  return [...scores.entries()]
    .map(([cid, sc]) => {
      const c = byId.get(cid);
      if (!c) return null;
      const len = Math.sqrt(tokenize(c.text).length || 1);
      return { chunk: c, score: sc / len };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

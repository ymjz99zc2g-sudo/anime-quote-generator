import { detectKind, extractFile, MAX_FILE_SIZE } from './extract.js';
import { analyzeDocument } from './analyze.js';
import { buildChunks } from './retrieval.js';
import { idbPut, idbGet } from './db.js';
import { uid, wordCount } from './utils.js';

export class ProcessingError extends Error {}

export async function processFile({ file, userId, name, onPhase }) {
  if (!file) throw new ProcessingError('No file selected.');
  if (file.size > MAX_FILE_SIZE) {
    throw new ProcessingError('That file is too large. Try uploading a smaller document (max 25 MB).');
  }
  const kind = detectKind(file.name, file.type);
  if (!kind) {
    throw new ProcessingError('Unsupported file type. Upload a PDF, Word (.docx), TXT or Markdown file.');
  }
  const materialId = uid('mat');

  onPhase?.({ phase: 'extract', label: 'Extracting readable text', current: 0, total: 0 });
  const { pages, blocks } = await extractFile(file, kind, (p) =>
    onPhase?.({ phase: 'extract', label: 'Extracting readable text', current: p.current || 0, total: p.total || 0 })
  );

  const words = pages.reduce((a, p) => a + wordCount(p.text), 0);
  if (words < 20) {
    return { status: 'scanned', materialId };
  }

  onPhase?.({ phase: 'analyze', label: 'Detecting chapters and topics', current: 0, total: 0 });
  const a = analyzeDocument({ name, pages, blocks });

  onPhase?.({ phase: 'path', label: 'Building your learning path', current: 0, total: 0 });

  const content = {
    pages: pages.map((p) => ({ page: p.page, text: p.text })),
    blocks: a.blocks,
  };
  await idbPut(`${userId}:${materialId}`, content);

  const progress = {};
  a.topics.forEach((t) => {
    progress[t.id] = {
      studiedMinutes: 0,
      quizCorrect: 0,
      quizTotal: 0,
      cardsKnown: 0,
      cardsTotal: 0,
      lastStudied: null,
    };
  });

  const material = {
    id: materialId,
    userId,
    name,
    kind,
    size: file.size,
    pageCount: pages.length,
    uploadedAt: Date.now(),
    status: 'ready',
    subject: a.subject,
    words: a.words,
    chapters: a.chapters,
    topics: a.topics,
    concepts: a.concepts,
    definitions: a.definitions,
    formulas: a.formulas,
    facts: a.facts,
    mistakes: a.mistakes,
    summary: a.summary,
    estimates: a.estimates,
    progress,
    cards: null,
    cardStates: {},
    chat: [],
    quizHistory: [],
    plan: null,
    examDate: null,
    dailyMinutes: 30,
  };

  return { status: 'ready', material, chunks: buildChunks(a.blocks) };
}

export async function loadContent(userId, materialId) {
  return idbGet(`${userId}:${materialId}`);
}

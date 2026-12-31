import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import * as MammothNS from 'mammoth/mammoth.browser.js';
import { wordCount } from './utils.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
const Mammoth = MammothNS.default || MammothNS;

export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

const EXT_MAP = {
  '.pdf': 'pdf',
  '.docx': 'docx',
  '.txt': 'txt',
  '.md': 'md',
  '.markdown': 'md',
};

const MIME_MAP = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
  'text/markdown': 'md',
};

export function detectKind(filename, mime) {
  const ext = `.${(filename.split('.').pop() || '').toLowerCase()}`;
  return EXT_MAP[ext] || MIME_MAP[mime] || null;
}

export async function extractFile(file, kind, onProgress) {
  if (kind === 'pdf') return extractPdf(file, onProgress);
  if (kind === 'docx') return extractDocx(file);
  return extractText(file);
}

/* ---------------- PDF ---------------- */

function groupLines(items) {
  const rows = new Map();
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    const y = Math.round(it.transform[5] / 3) * 3;
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push(it);
  }
  const ys = [...rows.keys()].sort((a, b) => b - a);
  return ys
    .map((y) => {
      const its = rows.get(y).sort((a, b) => a.transform[4] - b.transform[4]);
      let text = its
        .map((i) => i.str)
        .join(' ')
        .replace(/\s+([,.;:!?%)])/g, '$1')
        .replace(/([([])\s+/g, '$1')
        .replace(/\s{2,}/g, ' ')
        .trim();
      let size = 0;
      let bold = false;
      for (const it of its) {
        const s = Math.abs(it.transform[3]) || Math.hypot(it.transform[2] || 0, it.transform[3] || 0);
        if (s > size) size = s;
        if (/bold|black|semibold|medium|heavy|demi/i.test(it.fontName || '')) bold = true;
      }
      return { text, size, bold };
    })
    .filter((l) => l.text.length > 0);
}

async function extractPdf(file, onProgress) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages = [];
  const blocks = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const lines = groupLines(tc.items);
    pages.push({ page: p, text: lines.map((l) => l.text).join('\n') });
    for (const l of lines) blocks.push({ text: l.text, page: p, size: l.size, bold: l.bold, levelHint: 0 });
    onProgress?.({ current: p, total: pdf.numPages });
  }
  return { pages, blocks };
}

/* ---------------- DOCX ---------------- */

async function extractDocx(file) {
  const arrayBuffer = await file.arrayBuffer();
  const { value: html } = await Mammoth.convertToHtml({ arrayBuffer });
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const raw = [];
  doc.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,td').forEach((el) => {
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    if (el.tagName.toLowerCase() === 'td') return; // avoid table noise duplication
    const tag = el.tagName.toLowerCase();
    const level = tag[0] === 'h' ? parseInt(tag[1], 10) : 0;
    raw.push({
      text,
      size: level === 1 ? 18 : level === 2 ? 15 : level === 3 ? 13 : 12,
      bold: level > 0 && level <= 2,
      levelHint: level,
    });
  });
  return paginate(raw);
}

/* ---------------- TXT / MD ---------------- */

async function extractText(file) {
  const text = await file.text();
  const lines = text.split(/\r?\n/);
  const raw = [];
  let buf = [];
  const flush = () => {
    const t = buf.join(' ').trim();
    if (t) raw.push({ text: t, size: 12, bold: false, levelHint: 0 });
    buf = [];
  };
  for (const line of lines) {
    const t = line.trim();
    const md = t.match(/^(#{1,6})\s+(.*)/);
    if (md) {
      flush();
      raw.push({ text: md[2].trim(), size: 20 - md[1].length * 1.5, bold: true, levelHint: md[1].length });
    } else if (!t) {
      flush();
    } else {
      buf.push(t);
    }
  }
  flush();
  return paginate(raw);
}

/* ---------------- shared ---------------- */

function paginate(raw) {
  const pages = [];
  const blocks = [];
  let pageNo = 1;
  let pageWords = 0;
  let pageTexts = [];
  for (const b of raw) {
    const w = wordCount(b.text);
    if (pageWords > 0 && pageWords + w > 480) {
      pages.push({ page: pageNo, text: pageTexts.join('\n') });
      pageNo += 1;
      pageTexts = [];
      pageWords = 0;
    }
    pageTexts.push(b.text);
    pageWords += w;
    blocks.push({ ...b, page: pageNo });
  }
  if (pageTexts.length) pages.push({ page: pageNo, text: pageTexts.join('\n') });
  return { pages, blocks };
}

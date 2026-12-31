export const cx = (...parts) => parts.filter(Boolean).join(' ');

export const uid = (prefix = 'id') =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function hashStr(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36);
}

export async function sha256(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return hashStr(text);
  }
}

export const wordCount = (t) => (t.trim().match(/\S+/g) || []).length;

export function splitSentences(text) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  const m = clean.match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g);
  return (m || []).map((s) => s.trim()).filter((s) => s.length > 1);
}

export function formatMinutes(min) {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + n);
  return todayStr(d);
}

export function niceDate(dateStr) {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'yesterday' : `${d}d ago`;
}

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle(arr, seed = 1) {
  const rng = mulberry32(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const AVATAR_COLORS = ['#c8f04b', '#9a8cff', '#5fd4d0', '#f678c6', '#ffc24b', '#4ade80', '#ff9a6b'];

export const STOPWORDS = new Set(
  (
    'a,an,the,and,or,but,if,then,else,when,while,of,at,by,for,with,about,against,between,into,through,during,before,after,above,below,to,from,up,down,in,out,on,off,over,under,again,further,once,here,there,all,any,both,each,few,more,most,other,some,such,no,nor,not,only,own,same,so,than,too,very,can,will,just,should,now,is,are,was,were,be,been,being,have,has,had,having,do,does,did,doing,would,could,shall,may,might,must,it,its,this,that,these,those,i,you,he,she,we,they,them,his,her,their,our,your,my,me,him,us,what,which,who,whom,as,also,however,thus,therefore,hence,since,upon,within,without,among,per,via,etc,ie,eg,one,two,three,first,second,third,many,much,often,generally,usually,known,used,use,using,based,various,certain,particular,following,include,includes,included,definition,define,defined,term,means,example,examples'
  ).split(',')
);

export function tokenize(text) {
  return (String(text).toLowerCase().match(/[a-z][a-z0-9-]+/g) || [])
    .map((t) => t.replace(/(ing|ed|es|s)$/, ''))
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

export function termsOf(text) {
  const m = String(text).toLowerCase().match(/[a-z][a-z0-9-]+/g) || [];
  return m.filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

export const SUBJECT_KEYWORDS = [
  ['Biology', ['cell', 'dna', 'protein', 'organism', 'evolution', 'photosynthesis', 'membrane', 'gene', 'enzyme', 'tissue', 'species', 'virus', 'bacteria', 'ecosystem', 'mitosis', 'chromosome', 'osmosis', 'nucleus']],
  ['Chemistry', ['atom', 'molecule', 'reaction', 'acid', 'bond', 'element', 'compound', 'electron', 'mole', 'solvent', 'oxidation', 'ion', 'chemical', 'ph', 'titration']],
  ['Mathematics', ['equation', 'function', 'integral', 'derivative', 'matrix', 'theorem', 'probability', 'geometry', 'algebra', 'vector', 'logarithm', 'polynomial', 'triangle', 'quadratic']],
  ['Physics', ['force', 'energy', 'velocity', 'quantum', 'momentum', 'gravity', 'wave', 'electric', 'magnetic', 'thermodynamic', 'newton', 'relativity', 'circuit']],
  ['History', ['war', 'empire', 'revolution', 'century', 'dynasty', 'civilization', 'treaty', 'colonial', 'ancient', 'medieval', 'independence']],
  ['Economics', ['market', 'demand', 'supply', 'inflation', 'gdp', 'fiscal', 'monetary', 'trade', 'elasticity', 'revenue', 'cost']],
  ['Computer Science', ['algorithm', 'program', 'data', 'software', 'computer', 'network', 'database', 'code', 'memory', 'processor', 'binary', 'python', 'java', 'api', 'recursion']],
  ['Medicine', ['patient', 'diagnosis', 'clinical', 'disease', 'treatment', 'symptom', 'blood', 'surgery', 'therapy', 'medical', 'anatomy', 'physiology']],
  ['Law', ['court', 'contract', 'statute', 'legal', 'liability', 'plaintiff', 'defendant', 'tort', 'constitutional', 'jurisdiction']],
  ['English', ['literature', 'poem', 'novel', 'grammar', 'essay', 'fiction', 'author', 'prose', 'rhetoric', 'shakespeare']],
  ['Business', ['management', 'marketing', 'strategy', 'finance', 'accounting', 'investment', 'brand', 'customer', 'entrepreneur']],
  ['Psychology', ['behavior', 'behavioral', 'cognitive', 'memory', 'perception', 'personality', 'stimulus', 'learning', 'motivation', 'brain']],
];

export function guessSubject(text) {
  const toks = tokenize(text.slice(0, 30000));
  const freq = new Map();
  toks.forEach((t) => freq.set(t, (freq.get(t) || 0) + 1));
  let best = 'General';
  let bestScore = 0;
  for (const [name, kws] of SUBJECT_KEYWORDS) {
    let score = 0;
    for (const k of kws) {
      const stem = k.replace(/(ing|ed|es|s)$/, '');
      score += freq.get(stem) || 0;
    }
    if (score > bestScore) {
      bestScore = score;
      best = name;
    }
  }
  return best;
}

export const SUBJECT_EMOJI = {
  Biology: '📘',
  Chemistry: '📗',
  Mathematics: '📕',
  Physics: '📙',
  History: '📜',
  Economics: '📈',
  'Computer Science': '💻',
  Medicine: '🩺',
  Law: '⚖️',
  English: '📖',
  Business: '💼',
  Psychology: '🧠',
  General: '📚',
};

export function firstName(name = '') {
  return name.trim().split(/\s+/)[0] || 'there';
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

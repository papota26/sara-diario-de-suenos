export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const pad = (n) => String(n).padStart(2, '0');
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Fecha local de hoy (nunca toISOString, que usa UTC). */
export const todayISO = () => toISODate(new Date());
/** 'YYYY-MM-DD' → Date local (evita el desfase UTC). */
export const parseISO = (s) => {
  const [y, m, d] = String(s || todayISO()).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const formatDate = (s, opts = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  parseISO(s).toLocaleDateString('es', opts);
export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  const t = new Date(y, m - 1, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export const normalize = (s) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const searchable = (e) =>
  e.type === 'dream'
    ? [e.title, e.description, e.interpretation, ...(e.tags || [])]
    : [e.reference, e.text, e.reflection, ...(e.tags || [])];

export function matches(entry, query) {
  const q = normalize(query).trim();
  if (!q) return true;
  const hay = normalize(searchable(entry).join(' \n '));
  return q.split(/\s+/).every((word) => hay.includes(word));
}

export function inRange(dateStr, range) {
  if (range === 'any') return true;
  const d = parseISO(dateStr);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysAgo = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
  switch (range) {
    case '7d': return d >= daysAgo(6);
    case '30d': return d >= daysAgo(29);
    case 'month': return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth();
    case 'year': return d.getFullYear() === today.getFullYear();
    default: return true;
  }
}

export const byDateDesc = (a, b) =>
  (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '');

export function groupByMonth(list) {
  const groups = [];
  for (const e of list) {
    const key = (e.date || todayISO()).slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(e);
    else groups.push({ key, label: monthLabel(key), items: [e] });
  }
  return groups;
}

export const hashString = (s) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Pista de memorización: primera letra de cada palabra. */
export const firstLetters = (text) =>
  text.replace(/([A-Za-zÁÉÍÓÚÜÑáéíóúüñ])([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*)/g, (_, a, rest) => a + rest.replace(/./g, '_'));

export const entryToText = (e) =>
  e.type === 'verse'
    ? `«${e.text}»\n— ${e.reference}${e.reflection ? `\n\n${e.reflection}` : ''}`
    : `${e.title}\n${formatDate(e.date)}\n\n${e.description}${e.interpretation ? `\n\nSentir espiritual: ${e.interpretation}` : ''}${e.tags?.length ? `\n\n${e.tags.map((t) => '#' + t).join(' ')}` : ''}`;

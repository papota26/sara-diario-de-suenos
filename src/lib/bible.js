import { normalize, todayISO, parseISO, toISODate } from './utils';
import LIBRARY from '../data/rv1909-diario.json';

/* Libros de la Biblia (orden canónico) para reconocer citas y agrupar por libro/testamento. */
export const BOOKS = [
  'Génesis', 'Éxodo', 'Levítico', 'Números', 'Deuteronomio', 'Josué', 'Jueces', 'Rut', '1 Samuel', '2 Samuel',
  '1 Reyes', '2 Reyes', '1 Crónicas', '2 Crónicas', 'Esdras', 'Nehemías', 'Ester', 'Job', 'Salmos', 'Proverbios',
  'Eclesiastés', 'Cantares', 'Isaías', 'Jeremías', 'Lamentaciones', 'Ezequiel', 'Daniel', 'Oseas', 'Joel', 'Amós',
  'Abdías', 'Jonás', 'Miqueas', 'Nahúm', 'Habacuc', 'Sofonías', 'Hageo', 'Zacarías', 'Malaquías',
  'Mateo', 'Marcos', 'Lucas', 'Juan', 'Hechos', 'Romanos', '1 Corintios', '2 Corintios', 'Gálatas', 'Efesios',
  'Filipenses', 'Colosenses', '1 Tesalonicenses', '2 Tesalonicenses', '1 Timoteo', '2 Timoteo', 'Tito', 'Filemón',
  'Hebreos', 'Santiago', '1 Pedro', '2 Pedro', '1 Juan', '2 Juan', '3 Juan', 'Judas', 'Apocalipsis',
];
const OT_COUNT = 39;
const ALIASES = { salmo: 'Salmos', cantar: 'Cantares', 'cantar de los cantares': 'Cantares', apocalipsis: 'Apocalipsis', revelacion: 'Apocalipsis' };
const keyed = BOOKS.map((b, i) => [normalize(b), b, i]).sort((a, b) => b[0].length - a[0].length);

/** 'Salmos 23:1-2' → { book:'Salmos', testament:'AT' }  ·  libro desconocido → null */
export function parseBook(reference) {
  const r = normalize(reference).replace(/\s+/g, ' ').replace(/^(i{1,3})\s/, (m, x) => `${x.length} `).trim();
  for (const [k, name, i] of keyed) if (r === k || r.startsWith(k + ' ')) return { book: name, testament: i < OT_COUNT ? 'AT' : 'NT' };
  for (const [k, name] of Object.entries(ALIASES)) if (r.startsWith(k + ' ')) return parseBook(name + r.slice(k.length));
  return null;
}

/* ---------- Palabra del día ---------- */
export const loadLibrary = async () => LIBRARY;

const mulberry = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const perms = new Map();
const permutation = (year, n) => {
  if (!perms.has(year)) {
    const rnd = mulberry(year * 7919);
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    perms.set(year, a);
  }
  return perms.get(year);
};
export const dayOfYear = (d) => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 1)) / 864e5);

/** Un versículo distinto cada día del año (el orden cambia cada año; sin repetir dentro del año). */
export async function verseForDate(iso = todayISO()) {
  const list = await loadLibrary();
  const d = parseISO(iso);
  const idx = permutation(d.getFullYear(), list.length)[dayOfYear(d) % list.length];
  return { reference: list[idx].r, text: list[idx].t, date: iso, version: 'RV 1909' };
}
export const shiftDay = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISODate(d); };

export async function findInLibrary(reference) {
  const list = await loadLibrary();
  const k = normalize(reference).replace(/\s+/g, ' ').trim();
  return list.find((v) => normalize(v.r) === k) ?? null;
}

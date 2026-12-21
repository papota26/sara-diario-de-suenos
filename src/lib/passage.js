import { BOOKS } from './bible';
import { normalize } from './utils';

/*
 * Busca un pasaje en la Reina-Valera 1909 completa (dominio público).
 * Los textos están en public/biblia/rv1909/NN.json (un archivo por libro: capítulos → versículos)
 * y solo se descarga el libro que se necesita.
 */
export const CHAPTERS = [50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22];
export const VERSION = 'RV1909';

const ABBR = {
  'Génesis': 'gn gen', 'Éxodo': 'ex exo exod', 'Levítico': 'lv lev', 'Números': 'nm num', 'Deuteronomio': 'dt deut',
  'Josué': 'jos', 'Jueces': 'jue jc', 'Rut': 'rt', '1 Samuel': '1s 1sa 1sam', '2 Samuel': '2s 2sa 2sam',
  '1 Reyes': '1r 1re 1rey', '2 Reyes': '2r 2re 2rey', '1 Crónicas': '1cr 1cro 1cron', '2 Crónicas': '2cr 2cro 2cron',
  'Esdras': 'esd', 'Nehemías': 'neh', 'Ester': 'est', 'Job': 'jb', 'Salmos': 'sal salmo sl ps', 'Proverbios': 'pr pro prov',
  'Eclesiastés': 'ec ecl', 'Cantares': 'cnt cant cantar cantardeloscantares cantaresdesalomon', 'Isaías': 'is isa',
  'Jeremías': 'jer jr', 'Lamentaciones': 'lm lam', 'Ezequiel': 'ez eze', 'Daniel': 'dn dan', 'Oseas': 'os', 'Joel': 'jl',
  'Amós': 'am', 'Abdías': 'abd', 'Jonás': 'jon', 'Miqueas': 'mi miq', 'Nahúm': 'nah', 'Habacuc': 'hab', 'Sofonías': 'sof',
  'Hageo': 'hag', 'Zacarías': 'zac', 'Malaquías': 'mal', 'Mateo': 'mt mat', 'Marcos': 'mr mc mar', 'Lucas': 'lc luc',
  'Juan': 'jn jua', 'Hechos': 'hch hech hechosdelosapostoles', 'Romanos': 'ro rom', '1 Corintios': '1co 1cor',
  '2 Corintios': '2co 2cor', 'Gálatas': 'ga gal', 'Efesios': 'ef efe', 'Filipenses': 'fil flp', 'Colosenses': 'col',
  '1 Tesalonicenses': '1ts 1tes', '2 Tesalonicenses': '2ts 2tes', '1 Timoteo': '1ti 1tim', '2 Timoteo': '2ti 2tim',
  'Tito': 'tit', 'Filemón': 'flm filem', 'Hebreos': 'he heb', 'Santiago': 'stg sant', '1 Pedro': '1p 1pe 1ped',
  '2 Pedro': '2p 2pe 2ped', '1 Juan': '1jn 1jua', '2 Juan': '2jn 2jua', '3 Juan': '3jn 3jua', 'Judas': 'jud',
  'Apocalipsis': 'ap apoc revelacion',
};
const key = (s) => normalize(s).replace(/[^a-z0-9ñ]/g, '');
const LOOKUP = new Map();
BOOKS.forEach((b, i) => {
  LOOKUP.set(key(b), i);
  for (const a of (ABBR[b] || '').split(' ')) if (a) LOOKUP.set(a, i);
});

function findBook(raw) {
  let s = normalize(raw).replace(/\./g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:(?:primera|primero|primer|1ra|1era|1er|1a|1o)\s*|i\s+)(?:de\s+|a\s+)?(?=[a-z])/, '1 ')
    .replace(/^(?:(?:segunda|segundo|2da|2a|2o)\s*|ii\s+)(?:de\s+|a\s+)?(?=[a-z])/, '2 ')
    .replace(/^(?:(?:tercera|tercero|3ra|3era|3a|3o)\s*|iii\s+)(?:de\s+|a\s+)?(?=[a-z])/, '3 ')
    .replace(/^(el|la|los)\s+/, '').replace(/^(san|evangelio de|libro de)\s+/, '');
  const k = key(s);
  if (!k) return { error: 'empty' };
  if (LOOKUP.has(k)) return { index: LOOKUP.get(k) };
  const hits = BOOKS.map((b, i) => [key(b), i]).filter(([b]) => b.startsWith(k));
  if (hits.length === 1) return { index: hits[0][1] };
  if (hits.length > 1) return { error: 'ambiguous', options: hits.slice(0, 4).map(([, i]) => BOOKS[i]) };
  return { error: 'book', text: raw.trim() };
}

/** «Jn 3:16», «Salmo 23», «1 co 13:4-7», «Judas 24» → { index, book, chapter, from, to } o { error } */
export function parseReference(input) {
  const s = String(input || '').trim();
  const m = s.match(/^(.*?[A-Za-zÁÉÍÓÚÜÑáéíóúüñ.])\s*(\d{1,3})(?:\s*[:.,\s]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?)?\s*$/);
  if (!m) return { error: /\d/.test(s) ? 'format' : 'incomplete' };
  const b = findBook(m[1]);
  if (b.error) return b;
  const book = BOOKS[b.index];
  let chapter = +m[2], from = m[3] ? +m[3] : null, to = m[4] ? +m[4] : from;
  if (CHAPTERS[b.index] === 1 && from == null && chapter > 1) { from = to = chapter; chapter = 1; } // «Judas 24»
  if (chapter < 1 || chapter > CHAPTERS[b.index]) return { error: 'chapter', book, max: CHAPTERS[b.index] };
  if (from != null && to < from) [from, to] = [to, from];
  return { index: b.index, book, chapter, from, to };
}

const cache = new Map();
const loadBook = (i) => {
  if (!cache.has(i)) {
    const p = fetch(`./biblia/rv1909/${String(i + 1).padStart(2, '0')}.json`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch((e) => { cache.delete(i); throw e; });
    cache.set(i, p);
  }
  return cache.get(i);
};

/** Devuelve { reference, text, verses } listo para guardar, o { error }. */
export async function lookupPassage(input) {
  const p = parseReference(input);
  if (p.error) return p;
  let chapters;
  try { chapters = await loadBook(p.index); } catch { return { error: 'network' }; }
  const verses = chapters[p.chapter - 1] || [];
  const from = p.from ?? 1, to = Math.min(p.to ?? verses.length, verses.length);
  if (from > verses.length) return { error: 'verse', book: p.book, chapter: p.chapter, max: verses.length };
  const text = verses.slice(from - 1, to).join(' ').replace(/[,;:]$/, '.');
  const reference = `${p.book} ${p.chapter}${p.from == null ? '' : `:${from}${to > from ? `-${to}` : ''}`}`;
  return { reference, text, verses: to - from + 1, wholeChapter: p.from == null };
}

export function lookupError(r) {
  switch (r.error) {
    case 'book': return `No reconozco el libro «${r.text}». Prueba con el nombre completo, por ejemplo Juan 3:16.`;
    case 'ambiguous': return `¿Cuál libro? ${r.options.join(', ')}…`;
    case 'chapter': return `${r.book} tiene ${r.max} ${r.max === 1 ? 'capítulo' : 'capítulos'}.`;
    case 'verse': return `${r.book} ${r.chapter} tiene ${r.max} versículos.`;
    case 'format': return 'Escribe la cita así: Libro capítulo:versículo (ej. Salmos 23:1-3).';
    case 'network': return 'No se pudo abrir la Biblia ahora. Revisa tu conexión o escribe el texto a mano.';
    default: return '';
  }
}

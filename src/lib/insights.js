import { normalize, hashString } from './utils';
import { parseBook } from './bible';

/* Palabras vacías (incluye formas antiguas de la Reina-Valera). */
const STOP = new Set(`a al algo algun alguna algunas alguno algunos ante antes aqui asi aun aunque cada como con contra cual cuales cuando de del desde donde dos el ella ellas ello ellos en entre era eran es esa esas ese eso esos esta estaba estan estar este esto estos fue fueron ha habia han hasta hay la las le les lo los mas me mi mis mucho muy nada ni no nos nosotros o os otra otro para pero poco por porque pues que quien se sea segun ser si sin sino sobre son su sus tal tambien tan tanto te ti todo todos tu tus un una unas uno unos vosotros vuestra vuestras vuestro vuestros ya yo cosa cosas aquel aquella aquellos asimismo cuyo empero hacia he mismo nuestra nuestro nuestros nuestras sera seran sois somos tiene tienen todas toda vez dice dijo hace hizo haga hara ser seras soy estas estoy fuere fuereis hubiere pues digo os dara dare dio ademas oh he aqui estad sed seais`.split(/\s+/));

const PROPER = { dios: 'Dios', jehova: 'Jehová', senor: 'Señor', cristo: 'Cristo', jesus: 'Jesús', jesucristo: 'Jesucristo', espiritu: 'Espíritu', padre: 'Padre', israel: 'Israel' };
const words = (text) => normalize(text).replace(/[^a-zñ\s]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w));

/** Estadísticas locales e instantáneas de los versículos guardados. */
export function localStats(verses) {
  const books = new Map(), tags = new Map(), wordCount = new Map(), display = new Map();
  let at = 0, nt = 0;
  for (const v of verses) {
    const b = parseBook(v.reference);
    if (b) { books.set(b.book, (books.get(b.book) || 0) + 1); b.testament === 'AT' ? at++ : nt++; }
    for (const t of v.tags || []) tags.set(t, (tags.get(t) || 0) + 1);
    const seen = new Set();
    const rawWords = String(v.text).split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/);
    for (const raw of rawWords) {
      const [w] = words(raw);
      if (!w || seen.has(w)) continue; // cuenta en cuántos versículos aparece
      seen.add(w);
      wordCount.set(w, (wordCount.get(w) || 0) + 1);
      if (!display.has(w)) display.set(w, raw.toLowerCase());
    }
  }
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
  return {
    total: verses.length,
    memorized: verses.filter((v) => v.status === 'memorized').length,
    books: top(books, 5),
    testament: { at, nt },
    tags: top(tags, 5),
    words: top(wordCount, 10).filter(([, c]) => c > 1 || verses.length < 4).map(([w, c]) => [PROPER[w] ?? display.get(w), c]),
  };
}

export const signature = (verses) =>
  String(hashString(verses.map((v) => `${v.id}|${v.reference}|${v.text}|${v.reflection || ''}`).sort().join('\n')));

export function buildInsightPrompt(verses) {
  const list = verses.slice(0, 60).map((v, i) =>
    `${i + 1}. ${v.reference}: «${String(v.text).slice(0, 500)}»${v.reflection ? `\n   Reflexión de la persona: ${String(v.reflection).slice(0, 300)}` : ''}${v.tags?.length ? `\n   Etiquetas: ${v.tags.join(', ')}` : ''}`).join('\n');
  return `Una persona cristiana guarda estos versículos bíblicos en su diario para memorizarlos, con sus reflexiones:

${list}

Analiza con cariño y con criterio bíblico qué tienen en común estos versículos y qué tema predomina. Escribe en español, hablándole de tú, con calidez y sin exagerar. No inventes citas textuales de la Biblia y usa solo referencias reales.

Responde solo con JSON, así:
{"comun":"2 o 3 frases sobre el hilo que une estos versículos","predomina":{"tema":"de 1 a 3 palabras","explicacion":"1 frase de por qué predomina"},"temas":[{"nombre":"tema breve","porcentaje":45,"versiculos":["Salmos 23:1"]}],"atributos":["rasgo de Dios que más aparece"],"invitacion":"1 frase de ánimo para seguir memorizando","sugerencia":{"referencia":"Libro capítulo:versículo","porque":"1 frase de por qué encaja con lo que ya guarda"}}

"temas": de 2 a 5 temas, con porcentajes enteros que sumen 100 y las referencias de la lista que pertenecen a cada uno. "atributos": de 2 a 4 rasgos de Dios (por ejemplo "fidelidad", "cuidado de pastor"). "sugerencia": un versículo que NO esté en la lista.`;
}

const str = (v, n = 400) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
export function normalizeInsight(raw) {
  if (!raw || typeof raw !== 'object') throw { code: 'invalid_json' };
  const temas = (Array.isArray(raw.temas) ? raw.temas : [])
    .map((t) => ({ nombre: str(t?.nombre, 40), porcentaje: Math.max(0, Math.min(100, Math.round(Number(t?.porcentaje) || 0))), versiculos: (Array.isArray(t?.versiculos) ? t.versiculos : []).map((x) => str(x, 40)).filter(Boolean).slice(0, 12) }))
    .filter((t) => t.nombre)
    .sort((a, b) => b.porcentaje - a.porcentaje)
    .slice(0, 5);
  const out = {
    comun: str(raw.comun, 700),
    predomina: { tema: str(raw.predomina?.tema, 40), explicacion: str(raw.predomina?.explicacion, 300) },
    temas,
    atributos: (Array.isArray(raw.atributos) ? raw.atributos : []).map((x) => str(x, 40)).filter(Boolean).slice(0, 4),
    invitacion: str(raw.invitacion, 300),
    sugerencia: raw.sugerencia?.referencia ? { referencia: str(raw.sugerencia.referencia, 40), porque: str(raw.sugerencia.porque, 300) } : null,
  };
  if (!out.comun && !out.predomina.tema) throw { code: 'invalid_json' };
  return out;
}

const KEY = 'rocio.insights.v1';
export const loadInsight = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const saveInsight = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

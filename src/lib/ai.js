import { TAG_PRESETS } from '../components/ui';
import { todayISO, formatDate } from './utils';

/*
 * Lectura de sueños desde fotos con IA.
 *
 * Dentro de Claude (artefacto) se usa la capacidad `sample` con imágenes,
 * con el permiso y el uso de la propia persona.
 *
 * Si alojas Sara por tu cuenta, define VITE_AI_ENDPOINT con la URL de una función
 * de servidor tuya que reciba POST {prompt, images:[dataURL]} y responda el JSON
 * descrito en buildPrompt (la clave de la API debe vivir en el servidor, nunca aquí).
 */

const toDataUrl = (blob) =>
  new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });

/**
 * Devuelve { scanner, ask }:
 *   scanner.scan(images, prompt, signal) → JSON   (null si no se pueden enviar fotos)
 *   ask(prompt, signal) → JSON                    (null si no hay IA)
 */
export async function getAI() {
  try {
    const sample = await window.claude?.use?.('sample');
    if (sample) {
      const lim = await sample.limits().catch(() => null);
      return {
        scanner: lim?.images ? {
          kind: 'claude',
          maxCount: Math.min(lim.images.maxCount || 4, 6),
          scan: (images, prompt, signal) => sample.json(prompt, { images, signal, modelTier: 'default', cache: false }),
        } : null,
        ask: (prompt, signal) => sample.json(prompt, { signal, modelTier: 'default', cache: false }),
      };
    }
  } catch { /* sin capacidad */ }
  const endpoint = import.meta.env.VITE_AI_ENDPOINT;
  if (endpoint) {
    const call = async (images, prompt, signal) => {
      const r = await fetch(endpoint, {
        method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, images: await Promise.all(images.map(toDataUrl)) }),
      });
      if (!r.ok) throw { code: 'upstream_error' };
      return r.json();
    };
    return { scanner: { kind: 'endpoint', maxCount: 4, scan: call }, ask: (prompt, signal) => call([], prompt, signal) };
  }
  return { scanner: null, ask: null };
}

export function buildPrompt({ pages, suggest, knownTags }) {
  const tags = [...new Set([...TAG_PRESETS, ...knownTags])].join(', ');
  return `Eres un asistente que transcribe diarios de sueños. Las ${pages > 1 ? `${pages} imágenes son fotos de páginas consecutivas (en orden)` : 'imagen es la foto de una página'} de un diario, escrito a mano o impreso, donde una persona cristiana anota los sueños que siente que Dios le da.
Hoy es ${formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} (${todayISO()}).

Lee con cuidado todo el texto y separa cada sueño distinto (normalmente un sueño por fecha o por título). Para cada sueño devuelve:
- "title": el título que escribió la persona, tal cual. Si no escribió ninguno, propone uno breve y evocador (máximo 60 caracteres) sacado del propio sueño.
- "titleSuggested": true si propusiste tú el título, false si estaba escrito.
- "date": "YYYY-MM-DD" si en la página aparece la fecha del sueño. Si falta el año, usa el más reciente que no sea posterior a hoy. Si no hay fecha, null.
- "description": transcripción fiel del relato, con las palabras de la persona y en su misma persona gramatical. Corrige solo la ortografía evidente y conserva los párrafos con saltos de línea (\\n). No resumas ni añadas nada. Donde no puedas leer, escribe [ilegible].
- "interpretation": lo que la persona escribió como interpretación, sentir espiritual, oración o versículo relacionado. ${suggest ? 'Si no escribió nada de eso, escribe una reflexión breve (1 o 2 frases), humilde y basada en la Biblia, que empiece exactamente con "Sugerencia: ". No afirmes que algo es un mensaje seguro de Dios.' : 'Si no escribió nada de eso, deja una cadena vacía.'}
- "tags": de 1 a 3 etiquetas de esta lista: ${tags}. Usa otra palabra corta solo si ninguna encaja.
- "confidence": "alta", "media" o "baja", según lo legible que fue.
- "unreadable": lista corta de las partes que no pudiste leer o de las que dudas (vacía si ninguna).

Si las imágenes no contienen ningún sueño escrito, devuelve "dreams": [] y explica en "note" qué ves, en una frase.

Responde solo con JSON, así:
{"dreams":[{"title":"…","titleSuggested":false,"date":"2026-12-20","description":"…","interpretation":"","tags":["Paz"],"confidence":"alta","unreadable":[]}],"note":""}`;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Valida y limpia la respuesta de la IA (nunca se confía en su forma). */
export function normalizeScan(raw) {
  const list = Array.isArray(raw?.dreams) ? raw.dreams : Array.isArray(raw) ? raw : [];
  const today = todayISO();
  const dreams = list
    .filter((d) => d && typeof d === 'object')
    .map((d) => {
      const date = typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.date <= today ? d.date : today;
      return {
        draft: {
          type: 'dream',
          title: String(d.title ?? '').trim().slice(0, 120) || 'Sueño sin título',
          date,
          description: String(d.description ?? '').trim(),
          interpretation: String(d.interpretation ?? '').trim(),
          tags: [...new Set((Array.isArray(d.tags) ? d.tags : []).map((t) => cap(String(t).trim().replace(/^#/, '')).slice(0, 24)).filter(Boolean))].slice(0, 3),
        },
        meta: {
          confidence: ['alta', 'media', 'baja'].includes(d.confidence) ? d.confidence : 'media',
          unreadable: (Array.isArray(d.unreadable) ? d.unreadable : []).map(String).filter(Boolean).slice(0, 6),
          titleSuggested: !!d.titleSuggested,
          dateFound: date === d.date,
          suggestedInterpretation: /^sugerencia:/i.test(String(d.interpretation ?? '').trim()),
        },
      };
    })
    .filter((d) => d.draft.description);
  return { dreams, note: typeof raw?.note === 'string' ? raw.note : '' };
}

export const scanErrorText = (code) => ({
  not_granted: 'No se dio permiso para usar la IA. Puedes escribir el sueño a mano.',
  sampling_disabled: 'La IA no está disponible para esta cuenta.',
  images_unavailable: 'Aquí no se pueden enviar fotos a la IA.',
  image_rejected: 'No se pudo leer esa imagen. Prueba con otra foto (JPG o PNG).',
  rate_limited: 'Has usado mucho la IA en poco tiempo. Inténtalo de nuevo en un rato.',
  session_expired: 'Tu sesión caducó. Vuelve a iniciar sesión e inténtalo otra vez.',
  refused: 'La IA no pudo procesar esta foto. Prueba con otra.',
  invalid_json: 'La IA respondió de forma inesperada. Inténtalo otra vez.',
  empty_completion: 'La IA no devolvió nada. Prueba con una foto más clara.',
}[code] ?? 'Algo falló al leer la foto. Inténtalo otra vez.');

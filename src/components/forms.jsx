import { useState } from 'react';
import { useEffect, useRef } from 'react';
import { lookupPassage, lookupError, VERSION } from '../lib/passage';
import { BOOKS } from '../lib/bible';
import { Plus, X, MoonStar, BookOpen, Sprout, CircleCheck, Sparkles, Image as ImageIcon, TriangleAlert, LoaderCircle, RotateCcw } from 'lucide-react';
import { Modal, Button, TagChip, TAG_PRESETS } from './ui';
import { todayISO } from '../lib/utils';

export const blankDraft = (kind) =>
  kind === 'dream'
    ? { type: 'dream', title: '', date: todayISO(), description: '', interpretation: '', tags: [] }
    : { type: 'verse', reference: '', text: '', reflection: '', status: 'learning', date: todayISO(), tags: [] };

const field = 'w-full rounded-2xl border border-line bg-cream/60 px-4 py-3 text-[16px] text-ink placeholder:text-muted/70 transition focus:border-sage focus:bg-paper focus:outline-none focus:ring-4 focus:ring-sage/15';
const Label = ({ htmlFor, children, hint }) => (
  <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-ink">
    <span>{children}</span>{hint && <span className="text-[13px] font-normal text-muted">{hint}</span>}
  </label>
);
const Err = ({ show, children }) => (show ? <p className="mt-1.5 text-[13px] text-rose-deep">{children}</p> : null);

function TagPicker({ id, value, onChange, extra = [] }) {
  const [text, setText] = useState('');
  const options = [...new Set([...TAG_PRESETS, ...extra, ...value])];
  const toggle = (t) => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t]);
  const add = () => {
    const t = text.trim().replace(/^#/, '');
    if (!t) return;
    const label = t.charAt(0).toUpperCase() + t.slice(1);
    if (!value.includes(label)) onChange([...value, label]);
    setText('');
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((t) => <TagChip key={t} tag={t} active={value.includes(t)} onClick={() => toggle(t)} />)}
      </div>
      <div className="mt-3 flex gap-2">
        <input id={id} className={`${field} py-2.5`} placeholder="Otra etiqueta…" value={text} maxLength={24}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <Button variant="soft" onClick={add} aria-label="Añadir etiqueta" className="shrink-0 px-4"><Plus size={18} /></Button>
      </div>
    </div>
  );
}

function ScanBanner({ scan }) {
  const [show, setShow] = useState(false);
  const [urls, setUrls] = useState([]);
  useEffect(() => {
    const u = scan.blobs.map((b) => URL.createObjectURL(b));
    setUrls(u);
    return () => u.forEach(URL.revokeObjectURL);
  }, [scan.blobs]);
  const { meta } = scan;
  const tone = { alta: 'bg-sage-soft text-sage-deep', media: 'bg-gold-soft text-gold-deep', baja: 'bg-rose-soft text-rose-deep' }[meta.confidence];
  const notes = [
    meta.titleSuggested && 'El título lo propuso la IA.',
    !meta.dateFound && 'No vi una fecha en la página: puse la de hoy.',
    meta.suggestedInterpretation && 'La interpretación es solo una sugerencia de la IA.',
  ].filter(Boolean);
  return (
    <div className="rounded-3xl border border-sage/30 bg-sage-soft/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles size={18} className="text-sage-deep" />
        <p className="flex-1 text-[15px] font-medium text-ink">
          La IA llenó este sueño desde tu foto{scan.total > 1 ? ` (${scan.index + 1} de ${scan.total})` : ''}. Revisa y corrige lo que haga falta.
        </p>
        <span className={`rounded-full px-2.5 py-0.5 text-[12.5px] font-medium ${tone}`}>Lectura {meta.confidence}</span>
      </div>
      {(notes.length > 0 || meta.unreadable.length > 0) && (
        <ul className="mt-2 space-y-1 pl-7 text-[13.5px] text-muted">
          {notes.map((n) => <li key={n}>{n}</li>)}
          {meta.unreadable.length > 0 && (
            <li className="flex gap-1.5 text-rose-deep"><TriangleAlert size={14} className="mt-0.5 shrink-0" />Revisa: {meta.unreadable.join(' · ')}</li>
          )}
        </ul>
      )}
      {urls.length > 0 && (
        <>
          <button type="button" onClick={() => setShow((s) => !s)} aria-expanded={show}
            className="ml-5 mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2 text-[13.5px] font-medium text-sage-deep hover:bg-paper/70">
            <ImageIcon size={15} /> {show ? 'Ocultar la foto' : 'Comparar con la foto'}
          </button>
          {show && (
            <div className="mt-2 grid gap-2">
              {urls.map((u, i) => <img key={u} src={u} alt={`Página ${i + 1} de la foto`} className="max-h-[60vh] w-full rounded-2xl border border-line object-contain bg-paper" />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Escribe la cita y el texto de la Reina-Valera 1909 se llena solo (y se puede editar). */
function useAutoVerse(draft, onChange, enabled) {
  const [state, setState] = useState({ status: 'idle' }); // idle | loading | found | error
  const latest = useRef(draft);
  latest.current = draft;
  const ref = enabled ? draft.reference : '';
  useEffect(() => {
    if (!enabled) return;
    const q = ref.trim();
    if (!/\d/.test(q)) { setState({ status: 'idle' }); return; }
    let alive = true;
    setState((s) => ({ ...s, status: 'loading' }));
    const t = setTimeout(async () => {
      const r = await lookupPassage(q);
      if (!alive) return;
      if (r.error) { setState({ status: 'error', message: lookupError(r) }); return; }
      setState({ status: 'found', ...r });
      const d = latest.current;
      if (!d.text.trim() || d.text === d.autoText) onChange({ ...d, text: r.text, autoText: r.text, version: VERSION });
    }, 380);
    return () => { alive = false; clearTimeout(t); };
  }, [ref, enabled]); // eslint-disable-line
  const useFound = () => state.status === 'found' && onChange({ ...latest.current, text: state.text, autoText: state.text, version: VERSION });
  const tidyReference = () => state.status === 'found' && latest.current.reference !== state.reference && onChange({ ...latest.current, reference: state.reference });
  return { ...state, useFound, tidyReference };
}

export function EntryForm({ editor, onChange, onSubmit, onClose, knownTags, scan, onSkip }) {
  const [tried, setTried] = useState(false);
  const auto = useAutoVerse(editor?.draft ?? {}, onChange, editor?.kind === 'verse');
  if (!editor) return null;
  const { kind, draft, id } = editor;
  const set = (k) => (e) => onChange({ ...draft, [k]: e?.target ? e.target.value : e });
  const dream = kind === 'dream';
  const missing = dream ? !draft.title.trim() || !draft.description.trim() : !draft.reference.trim() || !draft.text.trim();

  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    if (!missing) onSubmit();
  };

  return (
    <Modal open onClose={onClose} labelledBy="form-title" size="lg"
      title={<span className="flex items-center gap-2.5">{dream ? <MoonStar className="text-sage-deep" size={22} /> : <BookOpen className="text-gold-deep" size={22} />}{id ? (dream ? 'Editar sueño' : 'Editar versículo') : dream ? 'Nuevo sueño' : 'Nuevo versículo'}</span>}
      footer={<>
        <Button variant="ghost" onClick={onClose}>{scan?.total > 1 ? 'Cancelar todo' : 'Cancelar'}</Button>
        {scan && scan.index + 1 < scan.total && <Button variant="soft" onClick={onSkip}>Omitir este</Button>}
        <Button type="submit" form="entry-form">{id ? 'Guardar cambios' : dream ? 'Guardar sueño' : 'Guardar versículo'}</Button>
      </>}>
      <form id="entry-form" onSubmit={submit} className="space-y-5 pt-2" noValidate>
        {scan && <ScanBanner scan={scan} />}
        {dream ? (
          <>
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_190px]">
              <div>
                <Label htmlFor="f-title">Título del sueño</Label>
                <input id="f-title" data-autofocus className={field} value={draft.title} onChange={set('title')} placeholder="Ej. El río entre los olivos" maxLength={120} />
                <Err show={tried && !draft.title.trim()}>Ponle un título para encontrarlo después.</Err>
              </div>
              <div>
                <Label htmlFor="f-date">Fecha</Label>
                <input id="f-date" type="date" className={field} value={draft.date} onChange={set('date')} max={todayISO()} />
              </div>
            </div>
            <div>
              <Label htmlFor="f-desc">Descripción del sueño</Label>
              <textarea id="f-desc" rows={6} className={`${field} resize-y font-serif leading-relaxed`} value={draft.description} onChange={set('description')}
                placeholder="Escribe con detalle lo que viste, escuchaste y sentiste…" />
              <Err show={tried && !draft.description.trim()}>Describe el sueño antes de guardarlo.</Err>
            </div>
            <div>
              <Label htmlFor="f-interp" hint="Opcional">Interpretación o sentir espiritual</Label>
              <textarea id="f-interp" rows={3} className={`${field} resize-y font-serif italic leading-relaxed`} value={draft.interpretation} onChange={set('interpretation')}
                placeholder="¿Qué crees que el Señor te quiere decir?" />
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_190px]">
              <div>
                <Label htmlFor="f-ref" hint="El texto se llena solo">Cita bíblica</Label>
                <input id="f-ref" data-autofocus className={field} value={draft.reference} onChange={set('reference')} onBlur={auto.tidyReference}
                  placeholder="Ej. Juan 3:16 · Sal 23:1-3" maxLength={80} list="books-list" autoComplete="off" autoCapitalize="words" enterKeyHint="next" />
                <datalist id="books-list">{BOOKS.map((b) => <option key={b} value={`${b} `} />)}</datalist>
                <Err show={tried && !draft.reference.trim()}>Indica la cita, por ejemplo Juan 3:16.</Err>
                <div className="mt-1.5 min-h-[20px] text-[13.5px]" aria-live="polite">
                  {auto.status === 'loading' && <span className="flex items-center gap-1.5 text-muted"><LoaderCircle size={14} className="animate-spin" /> Buscando en la Reina-Valera…</span>}
                  {auto.status === 'found' && <span className="flex items-center gap-1.5 text-sage-deep"><CircleCheck size={14} /> {auto.reference} · Reina-Valera 1909{auto.wholeChapter ? ` · capítulo completo (${auto.verses} versículos)` : ''}</span>}
                  {auto.status === 'error' && <span className="text-rose-deep">{auto.message}</span>}
                </div>
              </div>
              <div>
                <Label htmlFor="f-vdate">Fecha</Label>
                <input id="f-vdate" type="date" className={field} value={draft.date} onChange={set('date')} max={todayISO()} />
              </div>
            </div>
            <div>
              <Label htmlFor="f-text" hint={draft.version && draft.text === draft.autoText ? 'Reina-Valera 1909 · puedes editarlo' : 'Puedes editarlo'}>Texto del versículo</Label>
              <textarea id="f-text" rows={4} className={`${field} resize-y font-serif text-[17px] italic leading-relaxed`} value={draft.text} onChange={set('text')}
                placeholder="Aparecerá aquí al escribir la cita, o escríbelo tal como quieres memorizarlo…" />
              <Err show={tried && !draft.text.trim()}>Escribe la cita arriba para llenarlo solo, o escribe el texto.</Err>
              {auto.status === 'found' && draft.text.trim() && draft.text !== auto.text && (
                <button type="button" onClick={auto.useFound} className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-2 text-[13.5px] font-medium text-sage-deep hover:bg-sage-soft">
                  <RotateCcw size={14} /> Usar el texto de la Reina-Valera 1909
                </button>
              )}
            </div>
            <div>
              <Label htmlFor="f-refl" hint="Opcional">Reflexión personal</Label>
              <textarea id="f-refl" rows={3} className={`${field} resize-y leading-relaxed`} value={draft.reflection} onChange={set('reflection')}
                placeholder="¿Qué te habla este versículo hoy?" />
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-medium">Estado de aprendizaje</span>
              <div className="grid grid-cols-2 gap-2 rounded-full bg-cream p-1">
                {[['learning', 'Aprendiendo', Sprout], ['memorized', 'Memorizado', CircleCheck]].map(([v, l, Icon]) => (
                  <button key={v} type="button" aria-pressed={draft.status === v} onClick={() => onChange({ ...draft, status: v })}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-full text-[15px] font-medium transition ${draft.status === v ? 'bg-paper text-ink shadow-soft' : 'text-muted'}`}>
                    <Icon size={17} className={draft.status === v ? (v === 'memorized' ? 'text-sage-deep' : 'text-rose-deep') : ''} />{l}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        <div>
          <Label htmlFor="f-tag" hint={dream ? 'Elige una o varias' : 'Opcional'}>Etiquetas</Label>
          <TagPicker id="f-tag" value={draft.tags} onChange={set('tags')} extra={knownTags} />
          {draft.tags.length > 0 && (
            <button type="button" onClick={() => onChange({ ...draft, tags: [] })} className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-[13px] text-muted hover:text-ink">
              <X size={14} /> Quitar etiquetas
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}

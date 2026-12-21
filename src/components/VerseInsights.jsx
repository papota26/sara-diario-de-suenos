import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, RefreshCw, Library, Type, Tag, BookmarkPlus, BookmarkCheck, Info, Crown } from 'lucide-react';
import { Floral, Button, TagChip } from './ui';
import { localStats, signature, buildInsightPrompt, normalizeInsight, loadInsight, saveInsight } from '../lib/insights';
import { findInLibrary } from '../lib/bible';
import { scanErrorText } from '../lib/ai';
import { normalize } from '../lib/utils';

const Bar = ({ label, value, max, tone = 'bg-sage', suffix }) => (
  <li className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-center gap-3 text-[14.5px]">
    <span className="truncate">{label}</span>
    <span className="h-2.5 overflow-hidden rounded-full bg-line/70"><span className={`block h-full rounded-full ${tone}`} style={{ width: `${Math.max(6, (value / max) * 100)}%` }} /></span>
    <span className="text-right text-[13px] tabular-nums text-muted">{suffix ?? value}</span>
  </li>
);

const Block = ({ icon: Icon, title, children }) => (
  <div className="rounded-3xl border border-line bg-paper/80 p-5">
    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink"><Icon size={16} className="text-sage-deep" /> {title}</h3>
    {children}
  </div>
);

/** «Lo que tienen en común»: estadísticas locales + lectura con IA de los versículos guardados. */
export function VerseInsights({ verses, ask, savedRefs, onSaveVerse, onTag }) {
  const stats = useMemo(() => localStats(verses), [verses]);
  const sig = useMemo(() => signature(verses), [verses]);
  const [stored, setStored] = useState(() => loadInsight());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [suggestText, setSuggestText] = useState(null);
  const ctl = useRef(null);
  const insight = stored?.data;
  const stale = insight && stored.sig !== sig;

  useEffect(() => () => ctl.current?.abort(), []);
  useEffect(() => {
    setSuggestText(null);
    if (insight?.sugerencia?.referencia) findInLibrary(insight.sugerencia.referencia).then(setSuggestText);
  }, [insight]);

  const analyze = async () => {
    if (!ask) return;
    ctl.current = new AbortController();
    setBusy(true); setError('');
    try {
      const data = normalizeInsight(await ask(buildInsightPrompt(verses), ctl.current.signal));
      const next = { sig, data, at: new Date().toISOString(), count: verses.length };
      saveInsight(next); setStored(next);
    } catch (e) {
      if (e?.code !== 'cancelled') setError(scanErrorText(e?.code));
    } finally { setBusy(false); }
  };

  if (!verses.length) return null;
  const { at, nt } = stats.testament;
  const sugSaved = insight?.sugerencia && savedRefs.has(normalize(insight.sugerencia.referencia));

  return (
    <section aria-labelledby="insights-title" className="anim-rise relative overflow-hidden rounded-[32px] border border-line bg-gradient-to-br from-sage-soft/80 via-paper to-cream p-6 shadow-soft sm:p-8">
      <Floral variant="corner" className="absolute -right-6 -top-6 h-36 w-36 -scale-x-100 opacity-70" />
      <div className="relative">
        <h2 id="insights-title" className="font-display text-[28px] font-semibold leading-tight sm:text-[32px]">Lo que tienen en común</h2>
        <p className="mt-1 text-[15px] text-muted">Lo que predomina en los {stats.total} {stats.total === 1 ? 'versículo' : 'versículos'} que guardas · {stats.memorized} memorizados</p>

        {/* Lectura con IA */}
        <div className="mt-6">
          {insight ? (
            <div className={`rounded-3xl bg-paper p-5 shadow-soft sm:p-6 ${busy ? 'animate-pulse' : ''}`}>
              {insight.predomina.tema && (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-gold-deep"><Crown size={16} /> Predomina</span>
                  <p className="font-display text-[30px] font-semibold leading-tight text-sage-deep sm:text-[36px]">{insight.predomina.tema}</p>
                </div>
              )}
              {insight.predomina.explicacion && <p className="mt-1 text-[15px] text-muted">{insight.predomina.explicacion}</p>}
              {insight.comun && <p className="mt-4 font-serif text-[18px] leading-relaxed text-ink">{insight.comun}</p>}

              {insight.temas.length > 0 && (
                <ul className="mt-5 space-y-2.5">
                  {insight.temas.map((t, i) => (
                    <li key={t.nombre}>
                      <div className="flex items-baseline justify-between gap-3 text-[14.5px]">
                        <span className={i === 0 ? 'font-semibold text-sage-deep' : ''}>{t.nombre}</span>
                        <span className="tabular-nums text-muted">{t.porcentaje}%</span>
                      </div>
                      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-line/70">
                        <div className={`h-full rounded-full ${i === 0 ? 'bg-sage-deep' : i === 1 ? 'bg-rose' : 'bg-gold'}`} style={{ width: `${Math.max(4, t.porcentaje)}%` }} />
                      </div>
                      {t.versiculos.length > 0 && <p className="mt-1 text-[13px] text-muted">{t.versiculos.join(' · ')}</p>}
                    </li>
                  ))}
                </ul>
              )}

              {insight.atributos.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm font-medium">Cómo se revela Dios en ellos</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{insight.atributos.map((a) => <span key={a} className="rounded-full border border-gold/30 bg-gold-soft px-3 py-1 text-[13.5px] text-gold-deep">{a}</span>)}</div>
                </div>
              )}
              {insight.invitacion && <p className="mt-5 border-l-2 border-rose pl-3 font-serif italic text-rose-deep">{insight.invitacion}</p>}

              {insight.sugerencia && (
                <div className="mt-5 rounded-2xl bg-cream p-4">
                  <p className="text-sm font-medium">Para seguir creciendo: <span className="font-display text-base font-semibold text-gold-deep">{insight.sugerencia.referencia}</span></p>
                  {suggestText && <p className="mt-1 font-serif italic leading-relaxed">«{suggestText.t}»</p>}
                  {insight.sugerencia.porque && <p className="mt-1 text-[14px] text-muted">{insight.sugerencia.porque}</p>}
                  {suggestText && (
                    <Button variant="soft" className="mt-3" disabled={sugSaved} onClick={() => onSaveVerse({ reference: suggestText.r, text: suggestText.t })}>
                      {sugSaved ? <><BookmarkCheck size={17} className="text-sage-deep" /> Guardado</> : <><BookmarkPlus size={17} /> Guardar para memorizar</>}
                    </Button>
                  )}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-[13px] text-muted">
                <Sparkles size={14} className="text-sage-deep" />
                <span className="flex-1">Lectura hecha por IA sobre {stored.count} versículos · {new Date(stored.at).toLocaleDateString('es', { day: 'numeric', month: 'long' })}. Tómala como ayuda, no como revelación.</span>
                {ask && (
                  <Button variant={stale ? 'primary' : 'ghost'} onClick={busy ? () => ctl.current?.abort() : analyze} className="min-h-[40px] px-4 text-sm">
                    <RefreshCw size={15} className={busy ? 'animate-spin' : ''} /> {busy ? 'Detener' : stale ? 'Actualizar con los nuevos' : 'Volver a analizar'}
                  </Button>
                )}
              </div>
            </div>
          ) : ask ? (
            <div className="flex flex-col items-start gap-3 rounded-3xl border border-dashed border-sage/50 bg-paper/70 p-5 sm:flex-row sm:items-center">
              <p className="flex-1 text-[15px] leading-relaxed">
                {verses.length < 2 ? 'Guarda al menos dos versículos y la IA te mostrará el hilo que los une y qué tema predomina.' : 'Descubre con IA el hilo que une tus versículos, qué tema predomina y cómo se revela Dios en ellos.'}
              </p>
              <Button onClick={busy ? () => ctl.current?.abort() : analyze} disabled={verses.length < 2}>
                <Sparkles size={18} className={busy ? 'animate-pulse' : ''} /> {busy ? 'Leyendo… (detener)' : 'Descubrir con IA'}
              </Button>
            </div>
          ) : null}
          {error && <p className="mt-3 flex gap-2 rounded-2xl bg-rose-soft p-3.5 text-[14.5px] text-rose-deep" role="alert"><Info size={17} className="mt-0.5 shrink-0" />{error}</p>}
        </div>

        {/* Estadísticas locales */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Block icon={Library} title="Libros que más guardas">
            {stats.books.length ? (
              <ul className="space-y-2">{stats.books.map(([b, c]) => <Bar key={b} label={b} value={c} max={stats.books[0][1]} />)}</ul>
            ) : <p className="text-sm text-muted">Escribe la cita con el nombre del libro (ej. Salmos 23:1) para verlo aquí.</p>}
            {at + nt > 0 && (
              <div className="mt-4">
                <div className="flex h-3 overflow-hidden rounded-full">
                  {at > 0 && <span className="bg-gold" style={{ width: `${(at / (at + nt)) * 100}%` }} />}
                  {nt > 0 && <span className="bg-rose" style={{ width: `${(nt / (at + nt)) * 100}%` }} />}
                </div>
                <div className="mt-1.5 flex justify-between text-[13px] text-muted">
                  <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-gold" />Antiguo Testamento · {at}</span>
                  <span>Nuevo Testamento · {nt}<span className="ml-1 inline-block h-2 w-2 rounded-full bg-rose" /></span>
                </div>
              </div>
            )}
          </Block>
          <Block icon={Type} title="Palabras que más se repiten">
            {stats.words.length ? (
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {stats.words.map(([w, c], i) => (
                  <span key={w} className={`font-serif ${i === 0 ? 'text-[26px] font-medium text-sage-deep' : i < 3 ? 'text-[21px] text-ink' : 'text-[17px] text-muted'}`}>
                    {w}<sup className="ml-0.5 font-sans text-[11px] text-muted">{c}</sup>
                  </span>
                ))}
              </div>
            ) : <p className="text-sm text-muted">Aún no hay palabras que se repitan entre tus versículos.</p>}
            {stats.tags.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 flex items-center gap-1.5 text-[13px] text-muted"><Tag size={13} /> Tus etiquetas</p>
                <div className="flex flex-wrap gap-1.5">{stats.tags.map(([t, c]) => <TagChip key={t} tag={t} count={c} onClick={() => onTag(t)} />)}</div>
              </div>
            )}
          </Block>
        </div>
      </div>
    </section>
  );
}

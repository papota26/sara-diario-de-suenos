import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Lightbulb, RotateCcw, X, Sprout, CircleCheck, GraduationCap } from 'lucide-react';
import { Floral, Button, IconButton } from './ui';
import { firstLetters, shuffle } from '../lib/utils';

/** Modo repaso: tarjetas de memoria con pista de primeras letras. */
export function ReviewMode({ open, verses, onClose, onReviewed, onToggleStatus }) {
  const [scope, setScope] = useState('learning');
  const [order, setOrder] = useState([]);
  const [i, setI] = useState(0);
  const [stage, setStage] = useState('hidden'); // hidden | hint | shown

  const learning = verses.filter((v) => v.status !== 'memorized');
  const effectiveScope = learning.length ? scope : 'all';
  const poolIds = useMemo(
    () => (effectiveScope === 'learning' ? learning : verses).map((v) => v.id).join(','),
    [effectiveScope, verses] // eslint-disable-line
  );

  useEffect(() => {
    if (!open) return;
    setOrder(shuffle(poolIds ? poolIds.split(',') : []));
    setI(0); setStage('hidden');
  }, [open, poolIds]);

  const verse = verses.find((v) => v.id === order[i]);
  const go = (d) => { setI((x) => (order.length ? (x + d + order.length) % order.length : 0)); setStage('hidden'); };
  const reveal = () => { if (stage !== 'shown' && verse) onReviewed(verse); setStage('shown'); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.target.closest?.('input,textarea')) return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stage === 'shown' ? go(1) : reveal(); }
      else if (e.key.toLowerCase() === 'p') setStage((s) => (s === 'hidden' ? 'hint' : s));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = prev; };
  }, [open]);

  if (!open) return null;
  return (
    <div className="anim-fade fixed inset-0 z-50 flex flex-col overflow-y-auto bg-cream pt-safe" role="dialog" aria-modal="true" aria-label="Modo repaso">
      <Floral variant="corner" className="pointer-events-none fixed -left-6 -top-6 h-48 w-48 opacity-80 sm:h-72 sm:w-72" />
      <Floral variant="corner" className="pointer-events-none fixed -bottom-8 -right-8 h-48 w-48 rotate-180 opacity-70 sm:h-72 sm:w-72" />

      <header className="relative mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2 font-display text-xl font-semibold"><GraduationCap className="text-sage-deep" size={22} /> Modo repaso</div>
        <IconButton label="Salir del repaso" onClick={onClose} className="bg-paper shadow-soft"><X size={20} /></IconButton>
      </header>

      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-8 sm:px-6">
        <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-1 rounded-full bg-paper p-1 shadow-soft">
          {[['learning', `Aprendiendo (${learning.length})`], ['all', `Todos (${verses.length})`]].map(([v, l]) => (
            <button key={v} type="button" aria-pressed={effectiveScope === v} disabled={v === 'learning' && !learning.length}
              onClick={() => setScope(v)}
              className={`min-h-[42px] rounded-full text-sm font-medium transition disabled:opacity-40 ${effectiveScope === v ? 'bg-sage-deep text-on' : 'text-muted'}`}>{l}</button>
          ))}
        </div>

        {!verse ? (
          <div className="my-auto py-16 text-center">
            <Floral variant="bouquet" className="mx-auto h-36 w-44" />
            <p className="mt-4 font-display text-2xl font-semibold">Guarda un versículo para repasar</p>
            <p className="mt-2 text-muted">El modo repaso te ayuda a memorizar la Palabra poco a poco.</p>
          </div>
        ) : (
          <>
            <p className="mt-6 text-center text-sm text-muted">{i + 1} de {order.length}</p>
            <div className="mx-auto mt-2 flex max-w-xs flex-wrap justify-center gap-1.5" aria-hidden="true">
              {order.map((id, k) => <span key={id} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-gold' : 'w-1.5 bg-line'}`} />)}
            </div>

            <section key={verse.id + stage} className="anim-rise relative mx-auto mt-6 w-full max-w-2xl overflow-hidden rounded-[32px] border border-line bg-paper p-7 text-center shadow-lift sm:p-12">
              <Floral variant="sprig" className="mx-auto h-6 w-40 opacity-80" />
              <h2 className="mt-4 font-display text-[34px] font-semibold leading-tight text-gold-deep sm:text-[44px]">{verse.reference}</h2>
              <div className="mt-6 min-h-[150px]">
                {stage === 'shown' && <p className="font-serif text-[21px] italic leading-relaxed sm:text-[25px]">«{verse.text}»</p>}
                {stage === 'hint' && <p className="break-words font-serif text-[20px] leading-relaxed tracking-wide text-muted sm:text-[23px]">{firstLetters(verse.text)}</p>}
                {stage === 'hidden' && <p className="mx-auto max-w-sm font-serif text-[18px] italic leading-relaxed text-muted">Cierra los ojos y recítalo en tu corazón. Cuando estés lista o listo, descúbrelo.</p>}
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {stage !== 'shown' ? (
                  <>
                    <Button onClick={reveal}><Eye size={18} /> Mostrar versículo</Button>
                    {stage === 'hidden' && <Button variant="soft" onClick={() => setStage('hint')}><Lightbulb size={17} /> Pista</Button>}
                  </>
                ) : (
                  <>
                    <Button variant={verse.status === 'memorized' ? 'soft' : 'primary'} onClick={() => onToggleStatus(verse)}>
                      {verse.status === 'memorized' ? <><Sprout size={17} /> Volver a aprendiendo</> : <><CircleCheck size={17} /> ¡Lo sé! Memorizado</>}
                    </Button>
                    <Button variant="soft" onClick={() => setStage('hidden')}><RotateCcw size={17} /> Otra vez</Button>
                  </>
                )}
              </div>
            </section>

            <div className="mx-auto mt-6 flex w-full max-w-2xl items-center justify-between gap-3">
              <Button variant="soft" onClick={() => go(-1)} disabled={order.length < 2}><ChevronLeft size={18} /> Anterior</Button>
              <p className="hidden text-[13px] text-muted sm:block">Espacio: mostrar · P: pista · ← →</p>
              <Button variant="soft" onClick={() => go(1)} disabled={order.length < 2}>Siguiente <ChevronRight size={18} /></Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

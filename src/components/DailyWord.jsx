import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, BookmarkPlus, BookmarkCheck, Share2, CalendarDays } from 'lucide-react';
import { Floral, Button, IconButton } from './ui';
import { verseForDate, shiftDay } from '../lib/bible';
import { todayISO, formatDate, normalize } from '../lib/utils';

/** Palabra del día: un versículo distinto cada día del año (Reina-Valera 1909). */
export function DailyWord({ savedRefs, onSave, onShare }) {
  const today = todayISO();
  const [day, setDay] = useState(today);
  const [verse, setVerse] = useState(null);
  useEffect(() => {
    let alive = true;
    verseForDate(day).then((v) => alive && setVerse(v)).catch(() => alive && setVerse(false));
    return () => { alive = false; };
  }, [day]);

  // Si la app queda abierta pasada la medianoche, pasa al nuevo día.
  useEffect(() => {
    const t = setInterval(() => { const now = todayISO(); setDay((d) => (d === today && now !== today ? now : d)); }, 60000);
    return () => clearInterval(t);
  }, [today]);

  const isToday = day === today;
  const saved = verse && savedRefs.has(normalize(verse.reference));
  const firstOfYear = day.slice(5) === '01-01';

  return (
    <section aria-label="Palabra del día"
      className="anim-rise relative overflow-hidden rounded-[32px] border border-gold/25 bg-gradient-to-br from-gold-soft via-paper to-rose-soft p-7 shadow-soft sm:p-10">
      <Floral variant="corner" className="absolute -left-4 -top-4 h-40 w-40 opacity-90 sm:h-56 sm:w-56" />
      <Floral variant="corner" className="absolute -bottom-6 -right-6 h-40 w-40 rotate-180 opacity-75 sm:h-52 sm:w-52" />
      <div className="relative mx-auto max-w-2xl text-center">
        <div className="flex items-center justify-center gap-1">
          <IconButton label="Día anterior" onClick={() => setDay((d) => shiftDay(d, -1))} className={firstOfYear ? 'invisible' : ''}><ChevronLeft size={19} /></IconButton>
          <p className="min-w-0 px-1 font-serif text-[15px] italic text-sage-deep">
            {isToday ? 'Palabra del día' : 'Palabra del'} · {formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <IconButton label="Día siguiente" onClick={() => setDay((d) => shiftDay(d, 1))} className={isToday ? 'invisible' : ''}><ChevronRight size={19} /></IconButton>
        </div>
        {verse === false ? (
          <p className="mt-6 font-serif italic text-muted">No se pudo abrir la Palabra del día. Vuelve a cargar la página.</p>
        ) : verse ? (
          <div key={day} className="anim-rise">
            <p className="mt-4 font-serif text-[22px] italic leading-relaxed text-ink sm:text-[28px]">«{verse.text}»</p>
            <p className="mt-4 font-display text-xl font-semibold text-gold-deep">{verse.reference} <span className="font-sans text-[13px] font-normal text-muted">· {verse.version}</span></p>
          </div>
        ) : (
          <p className="mt-6 h-32 animate-pulse font-serif italic text-muted">Abriendo la Palabra…</p>
        )}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={() => verse && !saved && onSave(verse)} disabled={!verse} variant={saved ? 'soft' : 'primary'} aria-pressed={!!saved}>
            {saved ? <><BookmarkCheck size={18} className="text-sage-deep" /> Ya está en tus versículos</> : <><BookmarkPlus size={18} /> Guardar para memorizar</>}
          </Button>
          <Button variant="soft" onClick={() => verse && onShare(verse)} disabled={!verse}><Share2 size={17} /> Compartir</Button>
          {!isToday && <Button variant="ghost" onClick={() => setDay(today)}><CalendarDays size={17} /> Hoy</Button>}
        </div>
      </div>
    </section>
  );
}

import { Heart, Share2, Pencil, Trash2, ScanText, MoonStar, BookOpen, Sparkles, Sprout, CircleCheck, Shuffle, GraduationCap, Plus } from 'lucide-react';
import { Floral, Highlight, IconButton, TagChip, Button } from './ui';
import { formatDate } from '../lib/utils';

function Actions({ entry, on }) {
  return (
    <div className="-mb-2 -mr-2 flex items-center justify-end">
      <IconButton label={entry.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'} tone="rose" active={entry.favorite} onClick={() => on.favorite(entry)}>
        <Heart size={19} className={entry.favorite ? 'anim-pop fill-current' : ''} />
      </IconButton>
      <IconButton label="Compartir tarjeta" onClick={() => on.share(entry)}><Share2 size={18} /></IconButton>
      <IconButton label="Editar" onClick={() => on.edit(entry)}><Pencil size={18} /></IconButton>
      <IconButton label="Eliminar" tone="danger" onClick={() => on.remove(entry)}><Trash2 size={18} /></IconButton>
    </div>
  );
}

const Shell = ({ children, onOpen, label, flip, delay }) => (
  <article
    tabIndex={0} role="button" aria-label={label}
    onClick={onOpen} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && (e.preventDefault(), onOpen())}
    style={{ animationDelay: `${delay}ms` }}
    className="anim-rise group relative flex cursor-pointer flex-col overflow-hidden rounded-[26px] border border-line bg-paper p-6 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift">
    <Floral variant="corner" className={`absolute -top-3 h-28 w-28 opacity-70 transition duration-500 group-hover:opacity-90 ${flip ? '-left-3' : '-right-3 -scale-x-100'}`} />
    {children}
  </article>
);

export function DreamCard({ entry, query, on, delay = 0 }) {
  return (
    <Shell onOpen={() => on.open(entry)} label={`Sueño: ${entry.title}`} delay={delay}>
      <div className="relative flex items-center gap-2 text-[13px] font-medium text-sage-deep">
        <MoonStar size={15} /> <span>Sueño · {formatDate(entry.date)}</span>
      </div>
      <h3 className="relative mt-2 pr-14 font-display text-[22px] font-semibold leading-tight">
        <Highlight text={entry.title} query={query} />
      </h3>
      <p className="relative mt-3 line-clamp-4 text-[15.5px] leading-relaxed text-ink/85">
        <Highlight text={entry.description} query={query} />
      </p>
      {entry.interpretation && (
        <div className="relative mt-4 flex gap-2.5 rounded-2xl bg-rose-soft/70 p-3.5 text-[14.5px] leading-relaxed">
          <Sparkles size={16} className="mt-0.5 shrink-0 text-rose-deep" />
          <p className="line-clamp-2 font-serif italic text-rose-deep"><Highlight text={entry.interpretation} query={query} /></p>
        </div>
      )}
      <div className="relative mt-auto flex flex-wrap items-end justify-between gap-2 pt-5">
        <div className="flex flex-wrap gap-1.5">{entry.tags?.map((t) => <TagChip key={t} tag={t} small />)}</div>
        <Actions entry={entry} on={on} />
      </div>
    </Shell>
  );
}

export function StatusToggle({ entry, onToggle, large }) {
  const done = entry.status === 'memorized';
  return (
    <button type="button" aria-pressed={done}
      onClick={(e) => { e.stopPropagation(); onToggle(entry); }}
      title={done ? 'Marcar como aprendiendo' : 'Marcar como memorizado'}
      className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition active:scale-95 ${large ? 'min-h-[46px] px-5 text-[15px]' : ''} ${
        done ? 'border-sage-deep bg-sage-deep text-on' : 'border-rose/50 bg-rose-soft text-rose-deep hover:border-rose-deep'}`}>
      {done ? <CircleCheck size={17} className="anim-pop" /> : <Sprout size={17} />}
      {done ? 'Memorizado' : 'Aprendiendo'}
    </button>
  );
}

export function VerseCard({ entry, query, on, delay = 0 }) {
  return (
    <Shell onOpen={() => on.open(entry)} label={`Versículo: ${entry.reference}`} delay={delay}>
      <div className="relative flex items-center gap-2 text-[13px] font-medium text-gold-deep">
        <BookOpen size={15} /> <span>Versículo</span>
      </div>
      <blockquote className="relative mt-5 pr-10 font-serif text-[19px] italic leading-relaxed text-ink">
        <span className="absolute -left-1 -top-4 font-display text-5xl not-italic leading-none text-gold/50">“</span>
        <p className="line-clamp-5 pl-4"><Highlight text={entry.text} query={query} /></p>
      </blockquote>
      <p className="relative mt-3 pl-4 font-display text-lg font-semibold text-gold-deep">
        <Highlight text={entry.reference} query={query} />
      </p>
      {entry.reflection && (
        <p className="relative mt-3 line-clamp-2 border-l-2 border-sage/40 pl-3 text-[14.5px] leading-relaxed text-muted">
          <Highlight text={entry.reflection} query={query} />
        </p>
      )}
      <div className="relative mt-auto flex flex-wrap items-end justify-between gap-2 pt-5">
        <StatusToggle entry={entry} onToggle={on.toggleStatus} />
        <Actions entry={entry} on={on} />
      </div>
    </Shell>
  );
}

export function FeaturedVerse({ verse, onShuffle, onReview, onOpen, total }) {
  return (
    <section aria-label="Versículo para hoy"
      className="anim-rise relative overflow-hidden rounded-[32px] border border-gold/25 bg-gradient-to-br from-gold-soft via-paper to-sage-soft p-7 shadow-soft sm:p-10">
      <Floral variant="corner" className="absolute -left-4 -top-4 h-40 w-40 opacity-90 sm:h-52 sm:w-52" />
      <Floral variant="corner" className="absolute -bottom-6 -right-6 h-40 w-40 rotate-180 opacity-75 sm:h-48 sm:w-48" />
      <div className="relative mx-auto max-w-2xl text-center">
        <p className="font-serif text-[15px] italic text-sage-deep">Versículo para hoy · {total} en tu jardín</p>
        <button type="button" onClick={onOpen} className="mt-4 block w-full rounded-2xl text-center">
          <p className="font-serif text-[22px] italic leading-relaxed text-ink sm:text-[27px]">«{verse.text}»</p>
          <p className="mt-4 font-display text-xl font-semibold text-gold-deep">{verse.reference}</p>
        </button>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={onReview}><GraduationCap size={18} /> Modo repaso</Button>
          <Button variant="soft" onClick={onShuffle} disabled={total < 2}><Shuffle size={17} /> Otro versículo</Button>
        </div>
      </div>
    </section>
  );
}

export function EmptyState({ filtered, view, onCreate, onClear }) {
  const verse = view === 'verses';
  return (
    <div className="anim-rise mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center">
      <Floral variant="bouquet" className="h-40 w-48" />
      <h3 className="mt-5 font-display text-2xl font-semibold">
        {filtered ? 'Nada florece con estos filtros' : verse ? 'Aún no hay versículos guardados' : view === 'favorites' ? 'Aún no tienes favoritos' : 'Tu jardín está esperando'}
      </h3>
      <p className="mt-2 text-muted">
        {filtered ? 'Prueba con otras palabras o quita algún filtro.'
          : view === 'favorites' ? 'Toca el corazón de un sueño o versículo para guardarlo aquí.'
          : verse ? 'Guarda la Palabra que quieres atesorar en tu corazón.'
          : 'Escribe el primer sueño que el Señor te dio, o un versículo para memorizar.'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {filtered ? <Button variant="soft" onClick={onClear}>Quitar filtros</Button> : (
          <>
            {!verse && <Button onClick={() => onCreate('dream')}><Plus size={18} /> Nuevo sueño</Button>}
            {!verse && <Button variant="soft" onClick={() => onCreate('scan')}><ScanText size={18} /> Desde una foto</Button>}
            <Button variant={verse ? 'primary' : 'soft'} onClick={() => onCreate('verse')}><Plus size={18} /> Nuevo versículo</Button>
          </>
        )}
      </div>
    </div>
  );
}

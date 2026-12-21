import { forwardRef } from 'react';
import { Search, X, Plus, ScanText, MoonStar, BookOpen, GraduationCap, LayoutGrid, Heart, Archive, CalendarDays, Sprout, CircleCheck } from 'lucide-react';
import { Floral, TagChip, Button } from './ui';

export const VIEWS = [
  { id: 'all', label: 'Todo', icon: LayoutGrid },
  { id: 'dreams', label: 'Sueños', icon: MoonStar },
  { id: 'verses', label: 'Versículos', icon: BookOpen },
  { id: 'favorites', label: 'Favoritos', icon: Heart },
];
export const RANGES = [
  ['any', 'Cualquier fecha'], ['7d', 'Últimos 7 días'], ['30d', 'Últimos 30 días'], ['month', 'Este mes'], ['year', 'Este año'],
];

export function Brand({ compact }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-soft"><Floral variant="mark" className="h-8 w-8" /></span>
      <div className="leading-tight">
        <p className="font-display text-[22px] font-semibold">Sara</p>
        {!compact && <p className="text-[13px] text-muted">Diario de Sueños y Palabra</p>}
      </div>
    </div>
  );
}

export function Sidebar({ stats, tags, tag, setTag, onCreate, onReview, onBackup }) {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-paper/70 px-6 pb-6 pt-7 lg:flex">
      <Floral variant="corner" className="absolute -left-4 -top-4 h-32 w-32 opacity-50" />
      <div className="relative"><Brand /></div>
      <div className="relative mt-8 grid gap-2">
        <Button onClick={() => onCreate('dream')} className="justify-start"><MoonStar size={18} /> Nuevo sueño</Button>
        <Button variant="soft" onClick={() => onCreate('scan')} className="justify-start"><ScanText size={18} /> Sueño desde una foto</Button>
        <Button variant="soft" onClick={() => onCreate('verse')} className="justify-start"><BookOpen size={18} /> Nuevo versículo</Button>
        <Button variant="soft" onClick={onReview} className="justify-start"><GraduationCap size={18} /> Modo repaso</Button>
      </div>

      <dl className="relative mt-8 grid grid-cols-3 gap-2 text-center">
        {[['Sueños', stats.dreams, 'text-sage-deep'], ['Versículos', stats.verses, 'text-gold-deep'], ['Memorizados', stats.memorized, 'text-rose-deep']].map(([l, v, c]) => (
          <div key={l} className="rounded-2xl bg-cream px-1 py-3">
            <dd className={`font-display text-2xl font-semibold ${c}`}>{v}</dd>
            <dt className="text-[12.5px] text-muted">{l}</dt>
          </div>
        ))}
      </dl>
      {stats.verses > 0 && (
        <div className="relative mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-sage transition-all" style={{ width: `${(stats.memorized / stats.verses) * 100}%` }} /></div>
          <p className="mt-1.5 text-[13px] text-muted">{Math.round((stats.memorized / stats.verses) * 100)}% de tus versículos memorizados</p>
        </div>
      )}

      <div className="relative mt-8">
        <h2 className="mb-3 text-sm font-semibold">Etiquetas</h2>
        <div className="flex flex-wrap gap-2">
          {tags.length ? tags.map(([t, c]) => <TagChip key={t} tag={t} count={c} active={tag === t} onClick={() => setTag(tag === t ? null : t)} />)
            : <p className="text-sm text-muted">Las etiquetas que uses aparecerán aquí.</p>}
        </div>
      </div>

      <div className="relative mt-auto pt-8">
        <Floral variant="sprig" className="mb-4 h-5 w-36 opacity-70" />
        <Button variant="ghost" onClick={onBackup} className="-ml-3 justify-start"><Archive size={17} /> Copia de seguridad</Button>
      </div>
    </aside>
  );
}

export const SearchBar = forwardRef(function SearchBar({ value, onChange }, ref) {
  return (
    <div className="relative">
      <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
      <label htmlFor="search" className="sr-only">Buscar</label>
      <input ref={ref} id="search" type="search" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off"
        placeholder="Buscar sueños, versículos, reflexiones…"
        className="h-12 w-full rounded-full border border-line bg-paper pl-11 pr-12 text-[16px] shadow-soft transition placeholder:text-muted/80 focus:border-sage focus:outline-none focus:ring-4 focus:ring-sage/15 [&::-webkit-search-cancel-button]:hidden" />
      {value ? (
        <button type="button" onClick={() => { onChange(''); ref?.current?.focus(); }} aria-label="Borrar búsqueda"
          className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink"><X size={18} /></button>
      ) : (
        <kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-md border border-line px-1.5 text-[12px] text-muted lg:block">/</kbd>
      )}
    </div>
  );
});

export function Tabs({ view, setView, counts }) {
  return (
    <div role="tablist" aria-label="Secciones" className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-paper p-1 shadow-soft">
      {VIEWS.map(({ id, label, icon: Icon }) => (
        <button key={id} role="tab" type="button" aria-selected={view === id} onClick={() => setView(id)}
          className={`flex min-h-[40px] flex-auto shrink-0 items-center sm:flex-1 justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[14.5px] font-medium transition ${view === id ? 'bg-sage-deep text-on shadow-soft' : 'text-muted hover:text-ink'}`}>
          <Icon size={16} className={`shrink-0 ${id === 'favorites' && view === id ? 'fill-current' : ''}`} />{label}
          <span className={`text-[12.5px] ${view === id ? 'opacity-80' : 'opacity-60'}`}>{counts[id]}</span>
        </button>
      ))}
    </div>
  );
}

export function Filters({ range, setRange, tags, tag, setTag, view, status, setStatus, active, onClear }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex shrink-0 gap-2">
        <div className="relative">
          <CalendarDays size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sage-deep" />
          <label htmlFor="range" className="sr-only">Filtrar por fecha</label>
          <select id="range" value={range} onChange={(e) => setRange(e.target.value)}
            className={`h-10 appearance-none rounded-full border bg-paper pl-9 pr-8 text-[14.5px] font-medium focus:outline-none focus:ring-4 focus:ring-sage/15 ${range !== 'any' ? 'border-sage-deep text-sage-deep' : 'border-line text-ink'}`}>
            {RANGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-muted">▼</span>
        </div>
        {view === 'verses' && (
          <div className="flex gap-1 rounded-full border border-line bg-paper p-0.5">
            {[['learning', Sprout, 'Aprendiendo'], ['memorized', CircleCheck, 'Memorizado']].map(([v, Icon, l]) => (
              <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(status === v ? 'any' : v)} title={l}
                className={`flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium transition ${status === v ? 'bg-sage-deep text-on' : 'text-muted hover:text-ink'}`}>
                <Icon size={15} /><span className="hidden min-[400px]:inline">{l}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:hidden">
        {tags.map(([t, c]) => <TagChip key={t} tag={t} count={c} active={tag === t} onClick={() => setTag(tag === t ? null : t)} />)}
      </div>
      {tag && <span className="hidden text-sm text-muted lg:inline">Etiqueta: <TagChip tag={tag} small /></span>}
      {active && (
        <button type="button" onClick={onClear} className="inline-flex min-h-[40px] shrink-0 items-center gap-1 self-start rounded-full px-3 text-sm font-medium text-rose-deep hover:bg-rose-soft sm:ml-auto sm:self-auto">
          <X size={15} /> Limpiar filtros
        </button>
      )}
    </div>
  );
}

export function BottomNav({ view, setView, onCreate, onReview }) {
  const item = (id, label, Icon, onClick, activeOverride) => {
    const active = activeOverride ?? view === id;
    return (
      <button type="button" onClick={onClick} aria-current={active ? 'page' : undefined}
        className={`flex min-h-[54px] flex-1 flex-col items-center justify-center gap-0.5 text-[11.5px] font-medium transition ${active ? 'text-sage-deep' : 'text-muted'}`}>
        <Icon size={22} strokeWidth={active ? 2.2 : 1.7} />{label}
      </button>
    );
  };
  return (
    <nav aria-label="Navegación principal" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/90 backdrop-blur-xl md:hidden">
      <div className="mx-auto flex max-w-lg items-end px-2 pt-1">
        {item('all', 'Todo', LayoutGrid, () => setView('all'))}
        {item('dreams', 'Sueños', MoonStar, () => setView('dreams'))}
        <div className="flex flex-1 justify-center">
          <button type="button" onClick={onCreate} aria-label="Nueva entrada"
            className="-mt-6 grid h-14 w-14 place-items-center rounded-full bg-sage-deep text-on shadow-lift ring-4 ring-cream transition active:scale-95">
            <Plus size={26} />
          </button>
        </div>
        {item('verses', 'Versículos', BookOpen, () => setView('verses'))}
        {item('review', 'Repaso', GraduationCap, onReview, false)}
      </div>
    </nav>
  );
}

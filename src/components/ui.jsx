import { useEffect, useMemo, useRef } from 'react';
import { X } from 'lucide-react';
import { cornerSvg, sprigSvg, bouquetSvg, markSvg } from '../lib/floral';
import { normalize } from '../lib/utils';

const ART = { corner: cornerSvg, sprig: sprigSvg, bouquet: bouquetSvg, mark: markSvg };

/** Ilustración botánica decorativa (SVG estático generado por la app). */
export function Floral({ variant = 'corner', className = '', style }) {
  const html = useMemo(() => ART[variant](), [variant]);
  return <span aria-hidden="true" className={`floral pointer-events-none block ${className}`} style={style} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Resalta coincidencias de búsqueda sin inyectar HTML. */
export function Highlight({ text = '', query = '' }) {
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  if (!words.length || !text) return text;
  const norm = normalize(text);
  const marks = new Array(text.length).fill(false);
  for (const w of words) {
    let i = norm.indexOf(w);
    while (i !== -1) { for (let k = i; k < i + w.length; k++) marks[k] = true; i = norm.indexOf(w, i + w.length); }
  }
  const parts = [];
  let start = 0;
  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || marks[i] !== marks[start]) {
      const chunk = text.slice(start, i);
      parts.push(marks[start] ? <mark key={start}>{chunk}</mark> : chunk);
      start = i;
    }
  }
  return parts;
}

export const TAG_PRESETS = ['Dirección', 'Paz', 'Advertencia', 'Promesa', 'Sanidad', 'Familia', 'Llamado', 'Gratitud'];
const TAG_TONES = {
  Dirección: 'bg-sage-soft text-sage-deep border-sage/30',
  Paz: 'bg-sage-soft text-sage-deep border-sage/30',
  Advertencia: 'bg-gold-soft text-gold-deep border-gold/30',
  Promesa: 'bg-rose-soft text-rose-deep border-rose/40',
  Sanidad: 'bg-rose-soft text-rose-deep border-rose/40',
  Llamado: 'bg-gold-soft text-gold-deep border-gold/30',
};
export const tagTone = (t) => TAG_TONES[t] ?? 'bg-cream text-muted border-line';

export function TagChip({ tag, active, onClick, count, small }) {
  const base = `inline-flex items-center gap-1.5 rounded-full border font-medium transition ${small ? 'px-2.5 py-0.5 text-[13px]' : 'px-3.5 min-h-[36px] text-sm'}`;
  if (!onClick) return <span className={`${base} ${tagTone(tag)}`}>{tag}</span>;
  return (
    <button type="button" onClick={onClick} aria-pressed={!!active}
      className={`${base} shrink-0 ${active ? 'border-sage-deep bg-sage-deep text-on' : `${tagTone(tag)} hover:border-sage`}`}>
      {tag}{count != null && <span className={active ? 'opacity-80' : 'opacity-60'}>{count}</span>}
    </button>
  );
}

export function IconButton({ label, onClick, children, active, tone = 'default', className = '' }) {
  const tones = {
    default: 'text-muted hover:text-ink hover:bg-ink/5',
    rose: active ? 'text-rose-deep bg-rose-soft' : 'text-muted hover:text-rose-deep hover:bg-rose-soft',
    danger: 'text-muted hover:text-rose-deep hover:bg-rose-soft',
  };
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={active}
      onClick={(e) => { e.stopPropagation(); onClick?.(e); }}
      className={`grid h-11 w-11 place-items-center rounded-full transition ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const v = {
    primary: 'bg-sage-deep text-on hover:brightness-110 shadow-soft',
    rose: 'bg-rose-deep text-on hover:brightness-110 shadow-soft',
    soft: 'bg-paper text-ink border border-line hover:border-sage',
    ghost: 'text-muted hover:text-ink hover:bg-ink/5',
  }[variant];
  return (
    <button type="button" {...props}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium transition active:scale-[.98] disabled:opacity-50 ${v} ${className}`}>
      {children}
    </button>
  );
}

/** Diálogo: hoja inferior en teléfono, ventana centrada en tableta y escritorio. */
export function Modal({ open, onClose, title, children, footer, size = 'md', labelledBy }) {
  const panel = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && closeRef.current?.();
    document.addEventListener('keydown', onKey);
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      const el = panel.current?.querySelector('[data-autofocus]') || panel.current;
      el?.focus({ preventScroll: true });
    });
    return () => { document.removeEventListener('keydown', onKey); html.style.overflow = overflow; prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  const width = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-2xl' }[size];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="presentation">
      <div className="anim-fade absolute inset-0 bg-[#2b2622]/35 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={labelledBy}
        className={`anim-sheet relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-paper shadow-lift outline-none sm:rounded-[28px] ${width}`}>
        <Floral variant="corner" className="absolute -right-6 -top-6 h-36 w-36 -scale-x-100 opacity-60" />
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-line sm:hidden" />
        {title && (
          <div className="relative flex items-center justify-between gap-3 px-6 pb-2 pt-4 sm:pt-6">
            <h2 id={labelledBy} className="font-display text-2xl font-semibold">{title}</h2>
            <IconButton label="Cerrar" onClick={onClose}><X size={20} /></IconButton>
          </div>
        )}
        <div className="relative overflow-y-auto overscroll-contain px-6 pb-6">{children}</div>
        {footer && <div className="relative flex flex-wrap justify-end gap-2 border-t border-line bg-paper px-6 pb-safe pt-3 sm:pb-4">{footer}</div>}
      </div>
    </div>
  );
}

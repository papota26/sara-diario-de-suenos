import { useEffect, useRef, useState } from 'react';
import { Heart, Share2, Pencil, Trash2, MoonStar, BookOpen, Sparkles, Download, Copy, Upload, ImageIcon, Archive, ScanText } from 'lucide-react';
import { photos } from '../lib/photos';
import { Modal, Button, Floral, TagChip, IconButton } from './ui';
import { StatusToggle } from './cards';
import { formatDate, entryToText } from '../lib/utils';
import { renderCard } from '../lib/shareCard';

/** Vista amplia de lectura. */
function OriginalPhotos({ id }) {
  const [urls, setUrls] = useState([]);
  useEffect(() => {
    let made = [], alive = true;
    photos.get(id).then((blobs) => {
      if (!alive || !Array.isArray(blobs)) return;
      made = blobs.map((b) => URL.createObjectURL(b));
      setUrls(made);
    });
    return () => { alive = false; made.forEach(URL.revokeObjectURL); };
  }, [id]);
  if (!urls.length) return null;
  return (
    <details className="group mt-7 rounded-3xl border border-line bg-cream/60 p-4">
      <summary className="flex min-h-[36px] cursor-pointer list-none items-center gap-2 text-sm font-semibold text-sage-deep">
        <ImageIcon size={16} /> Ver la página original <span className="ml-auto text-[12.5px] font-normal text-muted group-open:hidden">{urls.length} {urls.length === 1 ? 'foto' : 'fotos'}</span>
      </summary>
      <div className="mt-3 grid gap-2">{urls.map((u, i) => <img key={u} src={u} alt={`Página original ${i + 1}`} className="w-full rounded-2xl border border-line bg-paper" />)}</div>
    </details>
  );
}

export function Reader({ entry, on, onClose }) {
  if (!entry) return null;
  const dream = entry.type === 'dream';
  return (
    <Modal open onClose={onClose} size="lg" labelledBy="reader-title"
      title={<span className="flex items-center gap-2 text-base font-sans font-medium text-muted">{dream ? <MoonStar size={18} className="text-sage-deep" /> : <BookOpen size={18} className="text-gold-deep" />}{dream ? `Sueño · ${formatDate(entry.date)}` : `Versículo · ${formatDate(entry.date)}`}</span>}
      footer={<>
        <IconButton label={entry.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'} tone="rose" active={entry.favorite} onClick={() => on.favorite(entry)}>
          <Heart size={20} className={entry.favorite ? 'fill-current' : ''} />
        </IconButton>
        <IconButton label="Eliminar" tone="danger" onClick={() => on.remove(entry)}><Trash2 size={19} /></IconButton>
        <span className="flex-1" />
        <Button variant="soft" onClick={() => on.edit(entry)}><Pencil size={17} /> Editar</Button>
        <Button onClick={() => on.share(entry)}><Share2 size={17} /> Compartir</Button>
      </>}>
      {dream ? (
        <article className="pb-2 pt-1">
          <h2 className="font-display text-[32px] font-semibold leading-[1.1] sm:text-[40px]">{entry.title}</h2>
          {entry.tags?.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{entry.tags.map((t) => <TagChip key={t} tag={t} small />)}</div>}
          <Floral variant="sprig" className="my-6 h-6 w-40 opacity-80" />
          <p className="whitespace-pre-line font-serif text-[18px] leading-[1.8] text-ink/90">{entry.description}</p>
          {entry.interpretation && (
            <section className="mt-7 rounded-3xl bg-rose-soft/70 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-deep"><Sparkles size={16} /> Interpretación y sentir espiritual</h3>
              <p className="mt-2 whitespace-pre-line font-serif text-[17px] italic leading-relaxed text-rose-deep">{entry.interpretation}</p>
            </section>
          )}
          {entry.hasPhoto && <OriginalPhotos id={entry.id} />}
        </article>
      ) : (
        <article className="pb-2 pt-1 text-center">
          <p className="mx-auto max-w-xl font-serif text-[24px] italic leading-relaxed sm:text-[28px]">«{entry.text}»</p>
          <p className="mt-5 font-display text-2xl font-semibold text-gold-deep">{entry.reference}{entry.version && <span className="ml-2 font-sans text-[13px] font-normal text-muted">· {entry.version === 'RV1909' ? 'Reina-Valera 1909' : entry.version}</span>}</p>
          <div className="mt-5 flex justify-center"><StatusToggle entry={entry} onToggle={on.toggleStatus} large /></div>
          {entry.reflection && (
            <>
              <Floral variant="sprig" className="mx-auto my-6 h-6 w-40 opacity-80" />
              <p className="mx-auto max-w-xl whitespace-pre-line text-left text-[16.5px] leading-relaxed text-ink/85">{entry.reflection}</p>
            </>
          )}
          {entry.tags?.length > 0 && <div className="mt-5 flex flex-wrap justify-center gap-1.5">{entry.tags.map((t) => <TagChip key={t} tag={t} small />)}</div>}
          {entry.reviewCount > 0 && <p className="mt-4 text-[13px] text-muted">Repasado {entry.reviewCount} {entry.reviewCount === 1 ? 'vez' : 'veces'}</p>}
        </article>
      )}
    </Modal>
  );
}

/** Genera una tarjeta bonita (PNG) para compartir, descargar o copiar. */
export function ShareModal({ entry, onClose, notify }) {
  const [blob, setBlob] = useState(null);
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!entry) return;
    let alive = true, made;
    setBlob(null); setUrl(null);
    renderCard(entry).then((b) => {
      if (!alive || !b) return;
      made = URL.createObjectURL(b);
      setBlob(b); setUrl(made);
    }).catch(() => notify('No se pudo crear la imagen'));
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [entry, notify]);
  if (!entry) return null;

  const name = `sara-${entry.type === 'verse' ? entry.reference : entry.title}`.toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-').replace(/-+$/, '') + '.png';
  const file = () => new File([blob], name, { type: 'image/png' });

  const share = async () => {
    try {
      if (navigator.canShare?.({ files: [file()] })) await navigator.share({ files: [file()], title: 'Sara', text: entryToText(entry) });
      else if (navigator.share) await navigator.share({ title: 'Sara', text: entryToText(entry) });
      else throw new Error('no-share');
    } catch (e) {
      if (e?.name !== 'AbortError') notify('Aquí no se puede compartir directo: usa Descargar o Copiar');
    }
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    notify('Descargando imagen… (si no empieza, mantén pulsada la imagen para guardarla)');
  };
  const copyImage = async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); notify('Imagen copiada'); }
    catch { notify('Tu navegador no permite copiar imágenes; copia el texto'); }
  };
  const copyText = async () => {
    try { await navigator.clipboard.writeText(entryToText(entry)); notify('Texto copiado'); }
    catch { notify('No se pudo copiar el texto'); }
  };

  return (
    <Modal open onClose={onClose} title="Compartir tarjeta" labelledBy="share-title" size="md">
      <div className="mx-auto mt-1 aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-2xl border border-line bg-cream shadow-soft">
        {url ? <img src={url} alt="Vista previa de la tarjeta para compartir" className="h-full w-full object-cover" />
          : <div className="grid h-full place-items-center text-sm text-muted"><span className="animate-pulse">Pintando tu tarjeta…</span></div>}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button onClick={share} disabled={!blob} className="col-span-2"><Share2 size={18} /> Compartir</Button>
        <Button variant="soft" onClick={download} disabled={!blob}><Download size={17} /> Descargar</Button>
        <Button variant="soft" onClick={copyImage} disabled={!blob}><ImageIcon size={17} /> Copiar imagen</Button>
        <Button variant="ghost" onClick={copyText} className="col-span-2"><Copy size={17} /> Copiar como texto</Button>
      </div>
    </Modal>
  );
}

export function ConfirmDialog({ entry, onCancel, onConfirm }) {
  if (!entry) return null;
  const what = entry.type === 'dream' ? `el sueño «${entry.title}»` : `el versículo ${entry.reference}`;
  return (
    <Modal open onClose={onCancel} title="¿Eliminar?" labelledBy="confirm-title" size="sm"
      footer={<><Button variant="ghost" onClick={onCancel} data-autofocus>Cancelar</Button><Button variant="rose" onClick={onConfirm}><Trash2 size={17} /> Eliminar</Button></>}>
      <p className="text-[15.5px] leading-relaxed text-muted">Vas a eliminar {what}. Podrás deshacerlo justo después desde el aviso inferior.</p>
    </Modal>
  );
}

/** Copia de seguridad en JSON: exportar, copiar e importar. */
export function BackupDialog({ open, entries, onClose, onImport, notify }) {
  const input = useRef(null);
  if (!open) return null;
  const json = () => JSON.stringify({ app: 'sara', version: 1, exportedAt: new Date().toISOString(), entries }, null, 2);
  const download = () => {
    const url = URL.createObjectURL(new Blob([json()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `sara-copia-${new Date().toLocaleDateString('sv')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    notify('Descargando copia… (si no empieza, usa Copiar)');
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(json()); notify('Copia de seguridad copiada'); } catch { notify('No se pudo copiar'); }
  };
  const read = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const list = Array.isArray(data) ? data : data.entries;
      if (!Array.isArray(list)) throw new Error();
      const clean = list.filter((x) => x && typeof x.id === 'string' && (x.type === 'dream' || x.type === 'verse'));
      onImport(clean);
    } catch { notify('Ese archivo no parece una copia de Sara'); }
  };
  return (
    <Modal open onClose={onClose} title="Copia de seguridad" labelledBy="backup-title" size="sm">
      <p className="text-[15px] leading-relaxed text-muted">
        Tus notas se guardan en este dispositivo. Guarda una copia para no perderlas o para pasarlas a otro equipo.
      </p>
      <div className="mt-5 grid gap-2">
        <Button onClick={download}><Download size={17} /> Descargar copia ({entries.length})</Button>
        <Button variant="soft" onClick={copy}><Copy size={17} /> Copiar copia al portapapeles</Button>
        <Button variant="soft" onClick={() => input.current?.click()}><Upload size={17} /> Importar copia…</Button>
        <input ref={input} type="file" accept="application/json,.json" className="hidden" onChange={read} />
      </div>
      <p className="mt-4 flex items-start gap-2 text-[13px] text-muted"><Archive size={15} className="mt-0.5 shrink-0" /> Al importar se combinan las notas: las que tengan el mismo identificador se actualizan. Las fotos originales de los sueños escaneados se quedan en este dispositivo y no van en la copia.</p>
    </Modal>
  );
}

export function CreatorSheet({ open, onClose, onPick }) {
  if (!open) return null;
  const opt = (kind, Icon, title, sub, tone) => (
    <button type="button" onClick={() => onPick(kind)}
      className="flex w-full items-center gap-4 rounded-3xl border border-line bg-cream/60 p-4 text-left transition hover:border-sage active:scale-[.99]">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}><Icon size={22} /></span>
      <span><span className="block font-display text-lg font-semibold">{title}</span><span className="text-sm text-muted">{sub}</span></span>
    </button>
  );
  return (
    <Modal open onClose={onClose} title="¿Qué quieres guardar?" labelledBy="creator-title" size="sm">
      <div className="grid gap-3 pt-1">
        {opt('scan', ScanText, 'Un sueño desde una foto', 'Fotografía tu diario y la IA lo transcribe', 'bg-rose-soft text-rose-deep')}
        {opt('dream', MoonStar, 'Un sueño', 'Lo que el Señor te mostró al dormir', 'bg-sage-soft text-sage-deep')}
        {opt('verse', BookOpen, 'Un versículo', 'Palabra para atesorar y memorizar', 'bg-gold-soft text-gold-deep')}
      </div>
    </Modal>
  );
}

export function Toast({ toast, onAction }) {
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 md:bottom-8" role="status" aria-live="polite">
      <div key={toast.k} className="anim-rise pointer-events-auto flex max-w-md items-center gap-3 rounded-full bg-ink px-5 py-3 text-[14.5px] text-cream shadow-lift">
        <span>{toast.msg}</span>
        {toast.action && <button type="button" onClick={onAction} className="min-h-[36px] rounded-full px-2 font-semibold text-gold underline-offset-2 hover:underline">{toast.action}</button>}
      </div>
    </div>
  );
}

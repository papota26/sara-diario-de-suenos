import { useEffect, useRef, useState } from 'react';
import { Camera, Images, X, Sparkles, ScanText, Sun, Info } from 'lucide-react';
import { Modal, Button, Floral } from './ui';
import { shrinkImage } from '../lib/photos';
import { buildPrompt, normalizeScan, scanErrorText } from '../lib/ai';

/** Foto del diario → la IA transcribe → se abre el formulario para revisar. */
export function ScanDialog({ open, scanner, onClose, onResult, knownTags }) {
  const [pages, setPages] = useState([]); // [{blob, url}]
  const [suggest, setSuggest] = useState(false);
  const [keepPhoto, setKeepPhoto] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const cam = useRef(null), gal = useRef(null), ctl = useRef(null);
  const max = scanner?.maxCount ?? 4;

  useEffect(() => {
    if (open) return;
    ctl.current?.abort();
    setPages((p) => { p.forEach((x) => URL.revokeObjectURL(x.url)); return []; });
    setBusy(false); setError('');
  }, [open]);

  const add = async (files) => {
    setError('');
    const list = [...(files || [])].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    if (!list.length) return;
    const room = max - pages.length;
    if (list.length > room) setError(`Puedes usar hasta ${max} fotos a la vez.`);
    const shrunk = await Promise.all(list.slice(0, Math.max(0, room)).map((f) => shrinkImage(f)));
    setPages((p) => [...p, ...shrunk.map((blob) => ({ blob, url: URL.createObjectURL(blob) }))]);
  };
  const remove = (i) => setPages((p) => { URL.revokeObjectURL(p[i].url); return p.filter((_, k) => k !== i); });

  const read = async () => {
    if (!scanner || !pages.length) return;
    ctl.current = new AbortController();
    setBusy(true); setError('');
    try {
      const raw = await scanner.scan(pages.map((p) => p.blob), buildPrompt({ pages: pages.length, suggest, knownTags }), ctl.current.signal);
      const { dreams, note } = normalizeScan(raw);
      if (!dreams.length) {
        setError(note ? `No encontré un sueño escrito: ${note}` : 'No encontré un sueño escrito en la foto. Prueba con una foto más cercana y con buena luz.');
      } else {
        onResult({ dreams, blobs: pages.map((p) => p.blob), keepPhoto });
      }
    } catch (e) {
      if (e?.code !== 'cancelled') setError(scanErrorText(e?.code));
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;
  const picker = (ref, capture) => (
    <input ref={ref} type="file" accept="image/*" multiple={!capture} capture={capture ? 'environment' : undefined} className="hidden"
      onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
  );

  return (
    <Modal open onClose={busy ? () => ctl.current?.abort() : onClose} labelledBy="scan-title" size="md"
      title={<span className="flex items-center gap-2.5"><ScanText size={22} className="text-sage-deep" /> Sueño desde una foto</span>}
      footer={scanner && <>
        <Button variant="ghost" onClick={busy ? () => ctl.current?.abort() : onClose}>{busy ? 'Detener' : 'Cancelar'}</Button>
        <Button onClick={read} disabled={!pages.length || busy}><Sparkles size={18} /> {busy ? 'Leyendo…' : 'Leer con IA'}</Button>
      </>}>
      {scanner === undefined ? (
        <p className="py-10 text-center text-muted"><span className="animate-pulse">Conectando con la IA…</span></p>
      ) : !scanner ? (
        <div className="py-6 text-center">
          <Floral variant="bouquet" className="mx-auto h-28 w-36" />
          <p className="mt-4 font-display text-xl font-semibold">La lectura con IA no está disponible aquí</p>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">Funciona al abrir Sara dentro de Claude. Si alojas la app por tu cuenta, configura la variable VITE_AI_ENDPOINT (ver README). Mientras tanto, puedes escribir el sueño a mano.</p>
        </div>
      ) : (
        <div className="pt-1"
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
          <p className="text-[15.5px] leading-relaxed text-muted">
            Toma una foto de la página donde escribiste tu sueño. La IA lo transcribe y llena el formulario; <span className="text-ink">tú lo revisas y corriges antes de guardarlo.</span>
          </p>

          {!pages.length ? (
            <div className={`mt-5 rounded-[26px] border-2 border-dashed p-5 text-center transition ${drag ? 'border-sage bg-sage-soft' : 'border-line bg-cream/60'}`}>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button onClick={() => cam.current?.click()} className="min-h-[56px] text-base"><Camera size={20} /> Tomar foto</Button>
                <Button variant="soft" onClick={() => gal.current?.click()} className="min-h-[56px] text-base"><Images size={20} /> Elegir de la galería</Button>
              </div>
              <p className="mt-3 hidden text-[13px] text-muted sm:block">o arrastra aquí tus fotos · hasta {max} páginas</p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {pages.map((p, i) => (
                <figure key={p.url} className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-line bg-cream shadow-soft">
                  <img src={p.url} alt={`Página ${i + 1}`} className={`h-full w-full object-cover ${busy ? 'animate-pulse' : ''}`} />
                  <figcaption className="absolute bottom-1.5 left-1.5 rounded-full bg-paper/90 px-2 text-[12px] font-medium">{i + 1}</figcaption>
                  {!busy && (
                    <button type="button" onClick={() => remove(i)} aria-label={`Quitar página ${i + 1}`}
                      className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-full bg-paper/90 text-ink shadow-soft"><X size={16} /></button>
                  )}
                </figure>
              ))}
              {pages.length < max && !busy && (
                <button type="button" onClick={() => cam.current?.click()}
                  className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line text-[13px] text-muted hover:border-sage hover:text-ink">
                  <Camera size={20} /> Otra página
                </button>
              )}
            </div>
          )}
          {pages.length > 0 && !busy && pages.length < max && (
            <button type="button" onClick={() => gal.current?.click()} className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 text-[13.5px] text-muted hover:text-ink"><Images size={15} /> Añadir desde la galería</button>
          )}
          {picker(cam, true)}{picker(gal, false)}

          {busy ? (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-sage-soft p-4 text-[15px] text-sage-deep" role="status">
              <Sparkles size={20} className="shrink-0 animate-pulse" />
              <span>Leyendo tu letra con cuidado… suele tardar entre 10 y 60 segundos.</span>
            </div>
          ) : (
            <div className="mt-5 space-y-1">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px]">
                <input id="scan-suggest" type="checkbox" checked={suggest} onChange={(e) => setSuggest(e.target.checked)} className="h-5 w-5 accent-[rgb(var(--sage-deep))]" />
                Proponer una interpretación si no la escribí
              </label>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px]">
                <input id="scan-keep" type="checkbox" checked={keepPhoto} onChange={(e) => setKeepPhoto(e.target.checked)} className="h-5 w-5 accent-[rgb(var(--sage-deep))]" />
                Guardar la foto original junto al sueño
              </label>
            </div>
          )}

          {error && <p className="mt-4 flex gap-2 rounded-2xl bg-rose-soft p-3.5 text-[14.5px] text-rose-deep" role="alert"><Info size={17} className="mt-0.5 shrink-0" />{error}</p>}
          {!busy && <p className="mt-4 flex items-start gap-2 text-[13px] text-muted"><Sun size={15} className="mt-0.5 shrink-0 text-gold-deep" /> Consejo: buena luz, la página entera en la foto y sin sombras. Si un sueño ocupa varias páginas, añádelas en orden.</p>}
        </div>
      )}
    </Modal>
  );
}

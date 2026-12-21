import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, MoonStar, BookOpen, GraduationCap, Archive, ScanText } from 'lucide-react';
import { photos } from './lib/photos';
import { getAI } from './lib/ai';
import { DailyWord } from './components/DailyWord';
import { VerseInsights } from './components/VerseInsights';
import { ScanDialog } from './components/ScanDialog';
import { createLocalRepository } from './lib/storage';
import { uid, matches, inRange, byDateDesc, groupByMonth, hashString, todayISO, formatDate, normalize } from './lib/utils';
import { Floral, Button, IconButton } from './components/ui';
import { DreamCard, VerseCard, FeaturedVerse, EmptyState } from './components/cards';
import { EntryForm, blankDraft } from './components/forms';
import { Reader, ShareModal, ConfirmDialog, BackupDialog, CreatorSheet, Toast } from './components/dialogs';
import { ReviewMode } from './components/ReviewMode';
import { Sidebar, SearchBar, Tabs, Filters, BottomNav, Brand, VIEWS } from './components/nav';

// Cambia aquí por createSupabaseRepository(supabase) para sincronizar en la nube.
const repo = createLocalRepository();

const TITLES = { all: 'Tu jardín', dreams: 'Sueños', verses: 'Versículos', favorites: 'Favoritos' };
const greeting = () => {
  const h = new Date().getHours();
  return h < 6 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
};

export default function App({ initial = {} }) {
  const [entries, setEntries] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [view, setViewState] = useState(VIEWS.some((v) => v.id === initial.view) ? initial.view : 'all');
  const [query, setQuery] = useState(initial.query ?? '');
  const [tag, setTag] = useState(initial.tag ?? null);
  const [range, setRange] = useState(initial.range ?? 'any');
  const [status, setStatus] = useState(initial.status ?? 'any');
  const [editor, setEditor] = useState(initial.editor ?? null); // { kind, id?, draft }
  const [readingId, setReadingId] = useState(null);
  const [sharing, setSharing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [featuredShift, setFeaturedShift] = useState(0);
  const [ai, setAI] = useState(undefined); // undefined: comprobando · {scanner, ask}
  const [scanOpen, setScanOpen] = useState(false);
  const [scanSession, setScanSession] = useState(null); // { dreams:[{draft,meta}], blobs, index }
  const searchRef = useRef(null);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  useEffect(() => {
    repo.list().then((l) => {
      setEntries(l);
      setLoaded(true);
      // Limpia fotos de sueños que ya no existen.
      const ids = new Set(l.map((e) => e.id));
      photos.keys().then((keys) => keys.forEach((k) => !ids.has(k) && photos.del(k)));
    });
    getAI().then(setAI).catch(() => setAI({ scanner: null, ask: null }));
  }, []);

  // Conserva búsqueda, filtros y borradores si la página se recarga con una versión nueva.
  const snap = useRef();
  snap.current = { view, query, tag, range, status, editor };
  useEffect(() => { window.claude?.hot?.snapshot?.(() => snap.current); }, []);

  const notify = useCallback((msg, action, onAction) => setToast({ msg, action, onAction, k: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), toast.action ? 6000 : 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Atajo "/" para buscar.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && !e.target.closest('input,textarea,select,[role=dialog]')) { e.preventDefault(); searchRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const setView = (v) => { setViewState(v); if (v !== 'verses') setStatus('any'); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  /* ---------- datos ---------- */
  const patch = useCallback((id, changes) => {
    const cur = entriesRef.current.find((e) => e.id === id);
    if (!cur) return;
    const next = { ...cur, ...changes, updatedAt: new Date().toISOString() };
    setEntries((l) => l.map((e) => (e.id === id ? next : e)));
    repo.upsert(next);
    return next;
  }, []);

  const openScanDraft = (session, index) => {
    setScanSession({ ...session, index });
    setEditor({ kind: 'dream', scanned: true, draft: { ...blankDraft('dream'), ...session.dreams[index].draft } });
  };
  const nextScan = () => {
    if (scanSession && scanSession.index + 1 < scanSession.dreams.length) openScanDraft(scanSession, scanSession.index + 1);
    else { setScanSession(null); setEditor(null); }
  };
  const closeEditor = () => { setEditor(null); setScanSession(null); };

  const saveEditor = async () => {
    const { draft, id, kind } = editor;
    const clean = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
    if (!clean.date) clean.date = todayISO();
    if (kind === 'verse') { if (clean.text !== clean.autoText?.trim()) delete clean.version; delete clean.autoText; }
    if (id) {
      patch(id, { ...clean, sample: false });
      notify(kind === 'dream' ? 'Sueño actualizado' : 'Versículo actualizado');
    } else {
      const now = new Date().toISOString();
      const next = { ...clean, id: uid(), favorite: false, reviewCount: 0, createdAt: now, updatedAt: now };
      if (editor.scanned) {
        next.source = 'photo';
        if (scanSession?.keepPhoto && scanSession.blobs.length && (await photos.put(next.id, scanSession.blobs)) !== false) next.hasPhoto = true;
      }
      setEntries((l) => [next, ...l]);
      repo.upsert(next);
      const total = scanSession?.dreams.length ?? 1;
      notify(kind === 'dream' ? (total > 1 ? `Sueño ${scanSession.index + 1} de ${total} guardado` : 'Sueño guardado') : 'Versículo guardado');
      if (editor.scanned) return nextScan();
    }
    setEditor(null);
  };

  const on = useMemo(() => ({
    open: (e) => setReadingId(e.id),
    edit: (e) => { setReadingId(null); setEditor({ kind: e.type, id: e.id, draft: { ...blankDraft(e.type), ...e } }); },
    share: (e) => setSharing(e),
    remove: (e) => setDeleting(e),
    favorite: (e) => {
      const n = patch(e.id, { favorite: !e.favorite });
      notify(n?.favorite ? 'Añadido a favoritos' : 'Quitado de favoritos');
    },
    toggleStatus: (e) => {
      const n = patch(e.id, { status: e.status === 'memorized' ? 'learning' : 'memorized' });
      notify(n?.status === 'memorized' ? '¡Versículo memorizado!' : 'De vuelta a aprendiendo');
    },
  }), [patch, notify]);

  const confirmDelete = () => {
    const e = deleting;
    setDeleting(null);
    setReadingId(null);
    setEntries((l) => l.filter((x) => x.id !== e.id));
    repo.remove(e.id);
    notify(e.type === 'dream' ? 'Sueño eliminado' : 'Versículo eliminado', 'Deshacer', () => {
      setEntries((l) => [e, ...l.filter((x) => x.id !== e.id)]);
      repo.upsert(e);
      setToast(null);
    });
  };

  const importEntries = (list) => {
    const map = new Map(entriesRef.current.map((e) => [e.id, e]));
    for (const e of list) map.set(e.id, e);
    const merged = [...map.values()];
    setEntries(merged);
    repo.replaceAll(merged);
    setBackupOpen(false);
    notify(`${list.length} notas importadas`);
  };

  const saveLibraryVerse = ({ reference, text }) => {
    if (savedRefs.has(normalize(reference))) return notify('Ya está en tus versículos');
    const now = new Date().toISOString();
    const next = { type: 'verse', reference, text, reflection: '', status: 'learning', tags: [], date: todayISO(), source: 'library', version: 'RV1909',
      id: uid(), favorite: false, reviewCount: 0, createdAt: now, updatedAt: now };
    setEntries((l) => [next, ...l]);
    repo.upsert(next);
    notify('Guardado en tus versículos', 'Ver', () => { setToast(null); setView('verses'); });
  };

  const create = (kind) => {
    setCreatorOpen(false);
    if (kind === 'scan') return setScanOpen(true);
    setScanSession(null);
    setEditor({ kind, draft: blankDraft(kind) });
  };

  /* ---------- derivados ---------- */
  const verses = useMemo(() => entries.filter((e) => e.type === 'verse').sort(byDateDesc), [entries]);
  const savedRefs = useMemo(() => new Set(verses.map((v) => normalize(v.reference).replace(/\s+/g, ' ').trim())), [verses]);
  const stats = useMemo(() => ({
    dreams: entries.length - verses.length, verses: verses.length, memorized: verses.filter((v) => v.status === 'memorized').length,
  }), [entries, verses]);
  const tags = useMemo(() => {
    const m = new Map();
    for (const e of entries) for (const t of e.tags || []) m.set(t, (m.get(t) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [entries]);

  const effStatus = view === 'verses' ? status : 'any';
  const base = useMemo(() => entries.filter((e) =>
    (!tag || (e.tags || []).includes(tag)) && inRange(e.date, range) && matches(e, query)), [entries, tag, range, query]);
  const counts = useMemo(() => ({
    all: base.length,
    dreams: base.filter((e) => e.type === 'dream').length,
    verses: base.filter((e) => e.type === 'verse').length,
    favorites: base.filter((e) => e.favorite).length,
  }), [base]);
  const filtered = useMemo(() => base.filter((e) => {
    if (view === 'dreams' && e.type !== 'dream') return false;
    if (view === 'verses' && e.type !== 'verse') return false;
    if (view === 'favorites' && !e.favorite) return false;
    if (effStatus !== 'any' && e.status !== effStatus) return false;
    return true;
  }).sort(byDateDesc), [base, view, effStatus]);
  const groups = useMemo(() => groupByMonth(filtered), [filtered]);

  const featured = useMemo(() => {
    if (!verses.length) return null;
    const pool = verses.filter((v) => v.status !== 'memorized').length ? verses.filter((v) => v.status !== 'memorized') : verses;
    return pool[(hashString(todayISO()) + featuredShift) % pool.length];
  }, [verses, featuredShift]);

  const filtersActive = !!(query || tag || range !== 'any' || effStatus !== 'any');
  const clearFilters = () => { setQuery(''); setTag(null); setRange('any'); setStatus('any'); };
  const showFeatured = featured && !filtersActive && view === 'verses';
  const reading = entries.find((e) => e.id === readingId);
  const hasSample = entries.some((e) => e.sample);

  /* ---------- interfaz ---------- */
  return (
    <div className="min-h-dvh bg-cream font-sans text-ink">
      <div className="lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
        <Sidebar stats={stats} tags={tags} tag={tag} setTag={setTag} onCreate={create} onReview={() => setReviewOpen(true)} onBackup={() => setBackupOpen(true)} />

        <main className="min-w-0 pb-32 md:pb-16">
          {/* Encabezado móvil / tableta */}
          <div className="pt-safe relative overflow-hidden lg:hidden">
            <Floral variant="corner" className="absolute -right-6 -top-6 h-32 w-32 -scale-x-100 opacity-70 md:h-40 md:w-40" />
            <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-6">
              <Brand />
              <div className="hidden items-center gap-2 md:flex">
                <Button onClick={() => create('dream')}><MoonStar size={18} /> Sueño</Button>
                <Button variant="soft" onClick={() => create('verse')}><BookOpen size={18} /> Versículo</Button>
                <IconButton label="Sueño desde una foto" onClick={() => create('scan')} className="bg-paper shadow-soft"><ScanText size={20} /></IconButton>
                <IconButton label="Modo repaso" onClick={() => setReviewOpen(true)} className="bg-paper shadow-soft"><GraduationCap size={20} /></IconButton>
              </div>
              <IconButton label="Copia de seguridad" onClick={() => setBackupOpen(true)} className="mr-8 bg-paper/80 shadow-soft md:mr-0"><Archive size={19} /></IconButton>
            </div>
          </div>

          <header className="mx-auto max-w-6xl px-4 pt-2 sm:px-6 lg:px-10 lg:pt-9">
            <div className="hidden items-end justify-between gap-4 lg:flex">
              <div>
                <p className="text-sm text-muted">{greeting()} · {formatDate(todayISO(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <h1 className="mt-1 font-display text-[44px] font-semibold leading-[1.05]">{TITLES[view]}</h1>
              </div>
              <Floral variant="sprig" className="mb-3 h-7 w-48 opacity-80" />
            </div>
          </header>

          <div className="sticky top-0 z-30 bg-cream/85 backdrop-blur-xl">
            <div className="mx-auto max-w-6xl space-y-3 px-4 py-3 sm:px-6 lg:px-10 lg:py-5">
              <SearchBar ref={searchRef} value={query} onChange={setQuery} />
              <Tabs view={view} setView={setView} counts={counts} />
            </div>
          </div>

          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-10">
            <div className="pb-5 pt-1">
              <Filters range={range} setRange={setRange} tags={tags} tag={tag} setTag={setTag} view={view}
                status={status} setStatus={setStatus} active={filtersActive} onClear={clearFilters} />
            </div>

            {view === 'all' && !query && (
              <div className="mb-8">
                <DailyWord savedRefs={savedRefs} onSave={saveLibraryVerse}
                  onShare={(v) => setSharing({ id: `daily-${v.date}`, type: 'verse', reference: v.reference, text: v.text, reflection: '' })} />
              </div>
            )}
            {showFeatured && (
              <div className="mb-6">
                <FeaturedVerse verse={featured} total={verses.length} onShuffle={() => setFeaturedShift((s) => s + 1)}
                  onReview={() => setReviewOpen(true)} onOpen={() => setReadingId(featured.id)} />
              </div>
            )}

            {view === 'verses' && !filtersActive && verses.length > 0 && (
              <div className="mb-10">
                <VerseInsights verses={verses} ask={ai?.ask} savedRefs={savedRefs} onSaveVerse={saveLibraryVerse} onTag={setTag} />
              </div>
            )}

            {query && <p className="mb-4 text-sm text-muted" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'} para «{query}»</p>}

            {loaded && !filtered.length ? (
              <EmptyState filtered={filtersActive} view={view} onCreate={create} onClear={clearFilters} />
            ) : (
              groups.map((g) => (
                <section key={g.key} className="mb-10" aria-labelledby={`m-${g.key}`}>
                  <div className="mb-4 flex items-center gap-3">
                    <h2 id={`m-${g.key}`} className="font-display text-xl font-semibold">{g.label}</h2>
                    <span className="h-px flex-1 bg-line" />
                    <span className="text-[13px] text-muted">{g.items.length}</span>
                  </div>
                  <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                    {g.items.map((e, i) => e.type === 'dream'
                      ? <DreamCard key={e.id} entry={e} query={query} on={on} delay={Math.min(i, 6) * 40} />
                      : <VerseCard key={e.id} entry={e} query={query} on={on} delay={Math.min(i, 6) * 40} />)}
                  </div>
                </section>
              ))
            )}
            {hasSample && filtered.some((e) => e.sample) && (
              <p className="pb-6 text-center text-[13px] text-muted">El sueño y el versículo de muestra son ejemplos: edítalos o elimínalos cuando quieras.</p>
            )}
          </div>
        </main>
      </div>

      <BottomNav view={view} setView={setView} onCreate={() => setCreatorOpen(true)} onReview={() => setReviewOpen(true)} />

      {/* Botón flotante en tableta */}
      <button type="button" onClick={() => setCreatorOpen(true)} aria-label="Nueva entrada"
        className="fixed bottom-8 right-8 z-30 hidden h-14 w-14 place-items-center rounded-full bg-sage-deep text-on shadow-lift transition hover:brightness-110 active:scale-95 md:grid lg:hidden">
        <Plus size={26} />
      </button>

      <EntryForm key={editor ? `${editor.kind}-${editor.id || 'new'}-${scanSession?.index ?? ''}` : 'none'} editor={editor} knownTags={tags.map(([t]) => t)}
        scan={editor?.scanned && scanSession ? { ...scanSession.dreams[scanSession.index], blobs: scanSession.blobs, index: scanSession.index, total: scanSession.dreams.length } : null}
        onSkip={nextScan}
        onChange={(draft) => setEditor((ed) => ({ ...ed, draft }))} onSubmit={saveEditor} onClose={closeEditor} />
      <ScanDialog open={scanOpen} scanner={ai === undefined ? undefined : ai.scanner} knownTags={tags.map(([t]) => t)} onClose={() => setScanOpen(false)}
        onResult={(session) => { setScanOpen(false); openScanDraft(session, 0); }} />
      <Reader entry={reading} on={on} onClose={() => setReadingId(null)} />
      <ShareModal entry={sharing} onClose={() => setSharing(null)} notify={notify} />
      <ConfirmDialog entry={deleting} onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />
      <BackupDialog open={backupOpen} entries={entries} onClose={() => setBackupOpen(false)} onImport={importEntries} notify={notify} />
      <CreatorSheet open={creatorOpen} onClose={() => setCreatorOpen(false)} onPick={create} />
      <ReviewMode open={reviewOpen} verses={verses} onClose={() => setReviewOpen(false)}
        onReviewed={(v) => patch(v.id, { reviewCount: (v.reviewCount || 0) + 1, lastReviewed: new Date().toISOString() })}
        onToggleStatus={on.toggleStatus} />
      <Toast toast={toast} onAction={() => toast?.onAction?.()} />
    </div>
  );
}

import { seedEntries } from './seed';

/*
 * Capa de datos.
 * La app solo habla con un "repositorio" con esta forma (todas las funciones son async):
 *   list()            → Entry[]
 *   upsert(entry)     → Entry
 *   remove(id)        → void
 *   replaceAll(list)  → void   (importar copia de seguridad)
 *
 * Hoy se usa localStorage (sin registro). Para pasar a Supabase o Firebase,
 * implementa el mismo contrato (ver createSupabaseRepository abajo) y cámbialo en App.jsx.
 *
 * Entry (sueño):     { id, type:'dream', title, date:'YYYY-MM-DD', description, interpretation, tags[], favorite, createdAt, updatedAt }
 * Entry (versículo): { id, type:'verse', reference, text, reflection, status:'learning'|'memorized', tags[], date, favorite, reviewCount, lastReviewed, createdAt, updatedAt }
 */

const KEY = 'rocio.entries.v1';
const SEEDED = 'rocio.seeded.v1';

const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };

export function createLocalRepository() {
  let cache = null;

  const write = (list) => { cache = list; safeSet(KEY, JSON.stringify(list)); };
  const read = () => {
    if (cache) return cache;
    const raw = safeGet(KEY);
    if (raw) {
      try { cache = JSON.parse(raw); } catch { cache = []; }
      if (!Array.isArray(cache)) cache = [];
    } else if (!safeGet(SEEDED)) {
      write(seedEntries());
      safeSet(SEEDED, '1');
    } else {
      cache = [];
    }
    return cache;
  };

  return {
    async list() { return [...read()]; },
    async upsert(entry) {
      const list = read();
      const i = list.findIndex((e) => e.id === entry.id);
      write(i >= 0 ? list.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...list]);
      return entry;
    },
    async remove(id) { write(read().filter((e) => e.id !== id)); },
    async replaceAll(list) { write([...list]); },
  };
}

/*
 * Ejemplo listo para Supabase (instala @supabase/supabase-js y crea la tabla):
 *
 *   create table entries (
 *     id uuid primary key, user_id uuid references auth.users default auth.uid(),
 *     type text not null, data jsonb not null, date date, updated_at timestamptz default now()
 *   );
 *   alter table entries enable row level security;
 *   create policy "propias" on entries for all using (auth.uid() = user_id);
 *
 * import { createClient } from '@supabase/supabase-js';
 * const supabase = createClient(URL, ANON_KEY);
 */
export function createSupabaseRepository(supabase) {
  return {
    async list() {
      const { data, error } = await supabase.from('entries').select('id, data');
      if (error) throw error;
      return data.map((r) => ({ ...r.data, id: r.id }));
    },
    async upsert(entry) {
      const { error } = await supabase
        .from('entries')
        .upsert({ id: entry.id, type: entry.type, date: entry.date, data: entry, updated_at: entry.updatedAt });
      if (error) throw error;
      return entry;
    },
    async remove(id) {
      const { error } = await supabase.from('entries').delete().eq('id', id);
      if (error) throw error;
    },
    async replaceAll(list) {
      for (const e of list) await this.upsert(e);
    },
  };
}

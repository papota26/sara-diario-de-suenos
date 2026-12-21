/*
 * Fotos originales de los sueños escaneados, guardadas en IndexedDB
 * (localStorage es demasiado pequeño para imágenes). Clave: id de la entrada.
 */
const DB = 'rocio-photos', STORE = 'photos';
let dbp;
const open = () =>
  (dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));

const tx = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => res(req?.result);
    t.onerror = () => rej(t.error);
  });
};

export const photos = {
  put: (id, blobs) => tx('readwrite', (s) => s.put(blobs, id)).catch(() => false),
  get: (id) => tx('readonly', (s) => s.get(id)).catch(() => null),
  del: (id) => tx('readwrite', (s) => s.delete(id)).catch(() => false),
  keys: () => tx('readonly', (s) => s.getAllKeys()).catch(() => []),
};

/** Reduce la imagen (y corrige la orientación) antes de enviarla o guardarla. */
export async function shrinkImage(file, maxSide = 1600, quality = 0.82) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const out = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
    return out || file;
  } catch {
    return file; // formato que el navegador no decodifica: se envía tal cual
  }
}

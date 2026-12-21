# Sara · Diario de Sueños y Palabra

PWA en React + Tailwind CSS + Lucide para registrar sueños, guardar y memorizar versículos.

```bash
npm install
npm run dev      # desarrollo
npm run build    # genera dist/ listo para publicar (Netlify, Vercel, GitHub Pages…)
```

- Datos: `localStorage` (src/lib/storage.js). Para la nube, usa `createSupabaseRepository` del mismo archivo y cámbialo en `src/App.jsx`.
- PWA: `public/manifest.webmanifest` + `public/sw.js` (funciona sin conexión al servirse por https). En iPhone: Safari → Compartir → «Añadir a pantalla de inicio».
- Estructura: `src/components` (tarjetas, formularios, diálogos, modo repaso, navegación), `src/lib` (datos, utilidades, ilustraciones botánicas, tarjeta para compartir).

## Sueño desde una foto (IA)

`src/lib/ai.js` + `src/components/ScanDialog.jsx`: la persona fotografía su diario, la IA transcribe y llena el formulario, y la persona revisa y corrige antes de guardar. Las fotos originales se guardan en IndexedDB (`src/lib/photos.js`).

- Dentro de Claude usa la capacidad `sample` con imágenes (pide permiso la primera vez).
- Alojada por tu cuenta: define `VITE_AI_ENDPOINT` con una función de servidor tuya que reciba `POST {prompt, images: [dataURL]}` y devuelva `{"dreams":[...], "note":""}` (formato en `buildPrompt`). La clave de la API debe quedarse en el servidor.

## Palabra del día y «Lo que tienen en común»

- `public/biblia/rv1909/NN.json`: la Reina-Valera 1909 completa, un archivo por libro. Al escribir una cita en «Nuevo versículo» (`src/lib/passage.js`), el texto se llena solo y se puede editar.
- `src/data/rv1909-diario.json`: 403 versículos de la Reina-Valera 1909 (dominio público, texto de scrollmapper/bible_databases con ortografía ligeramente modernizada). `src/lib/bible.js` elige uno distinto cada día del año (el orden cambia cada año, sin repetir dentro del año).
- `src/lib/insights.js` + `src/components/VerseInsights.jsx`: estadísticas locales (libros, testamentos, palabras, etiquetas) y una lectura con IA de qué tienen en común los versículos y qué tema predomina (se guarda en el dispositivo y avisa cuando hay versículos nuevos).

## Publicación en GitHub Pages

Cada `push` a `main` construye la app y la publica con GitHub Actions (`.github/workflows/deploy.yml`).
En el repositorio: Settings → Pages → Source: **GitHub Actions**.
El sitio lleva `noindex` y `robots.txt` para que los buscadores no lo listen: solo lo abre quien tenga el enlace.
Las funciones de IA (foto del diario y análisis de versículos) solo funcionan dentro de Claude, salvo que configures `VITE_AI_ENDPOINT`.

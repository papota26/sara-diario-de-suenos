/*
 * Ilustraciones botánicas en SVG (acuarela suave + línea fina).
 * Se generan como texto para poder usarlas tanto en la interfaz como al dibujar
 * la tarjeta para compartir en <canvas>.
 */
const C = { sage: '#8A9A86', sageDeep: '#6F806B', rose: '#D8A7A7', roseDeep: '#C48C8C', gold: '#C5A059', blush: '#EBC9C3' };
let n = 0;

const watercolor = (id) => `
  <filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="${(n % 9) + 3}" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="5" xChannelSelector="R" yChannelSelector="G"/>
    <feGaussianBlur stdDeviation="0.4"/>
  </filter>`;

const leaf = (x, y, rot, s = 1, fill = C.sage, op = 0.5) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
     <path d="M0 0C7-9 21-10 30 0C21 10 7 9 0 0Z" fill="${fill}" fill-opacity="${op}"/>
     <path d="M2 0L26 0" stroke="${C.sageDeep}" stroke-opacity=".35" stroke-width=".8" fill="none"/>
   </g>`;

const flower = (x, y, s = 1, color = C.rose, op = 0.5, petals = 5, rot = 0) => {
  let p = '';
  for (let i = 0; i < petals; i++)
    p += `<ellipse cx="0" cy="-10" rx="8" ry="11.5" transform="rotate(${(i * 360) / petals})" fill="${color}" fill-opacity="${op}"/>`;
  let q = '';
  for (let i = 0; i < petals; i++)
    q += `<ellipse cx="0" cy="-6" rx="4" ry="6" transform="rotate(${(i * 360) / petals + 36})" fill="${C.roseDeep}" fill-opacity="${op * 0.55}"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${p}${q}
            <circle r="3.4" fill="${C.gold}" fill-opacity=".9"/>
            <circle cx="-1" cy="-1" r="1" fill="#fff" fill-opacity=".6"/></g>`;
};

const bud = (x, y, r, color = C.rose, op = 0.45) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity="${op}"/>`;
const dots = (pts) => pts.map(([x, y, r = 1.6]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.gold}" fill-opacity=".7"/>`).join('');
const stem = (d, w = 1.4) => `<path d="${d}" stroke="${C.sageDeep}" stroke-opacity=".55" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;

/** Ramillete para esquinas: anclado arriba a la izquierda. */
export function cornerSvg() {
  const id = `wc${++n}`;
  return `<svg viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${watercolor(id)}</defs>
    ${stem('M-6 36C40 26 92 30 168 52')}
    ${stem('M30 -6C34 46 50 100 70 164')}
    ${stem('M0 0C38 40 76 76 128 118', 1.1)}
    <g filter="url(#${id})">
      ${leaf(108, 38, -12, 1.05)} ${leaf(140, 46, 18, .8)} ${leaf(60, 30, -150, .9, C.sage, .4)}
      ${leaf(40, 70, 75, 1)} ${leaf(52, 118, 60, .85)} ${leaf(36, 104, 130, .8, C.sage, .38)}
      ${leaf(98, 96, 40, .9, C.sage, .42)} ${leaf(122, 112, -10, .7)}
      ${flower(72, 52, 1.45, C.rose, .55, 5, 8)}
      ${flower(44, 140, .9, C.blush, .6, 5, 20)}
      ${flower(150, 66, .75, C.rose, .45, 5, -14)}
      ${bud(170, 54, 5)} ${bud(68, 166, 4.5, C.rose, .4)} ${bud(130, 120, 4, C.blush, .55)}
    </g>
    ${dots([[96, 20], [18, 92, 1.3], [160, 92, 1.2], [90, 130, 1.4]])}
  </svg>`;
}

/** Ramita en línea fina para separadores y encabezados. */
export function sprigSvg() {
  const leaves = [30, 58, 86, 154, 182, 210]
    .map((x, i) => `<path d="M${x} 20c4-9 12-11 18-9c-4 8-11 11-18 9z" transform="rotate(${i % 2 ? 180 : 0} ${x + 9} 20)" fill="none" stroke="${C.sage}" stroke-width="1.1"/>`)
    .join('');
  return `<svg viewBox="0 0 240 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M6 20H100M140 20H234" stroke="${C.sage}" stroke-width="1" stroke-linecap="round"/>
    ${leaves}
    <g transform="translate(120 20)">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-6" rx="3.6" ry="6" transform="rotate(${r})" fill="${C.rose}" fill-opacity=".55"/>`).join('')}
      <circle r="2.4" fill="${C.gold}"/></g>
  </svg>`;
}

/** Ramo centrado para estados vacíos. */
export function bouquetSvg() {
  const id = `wc${++n}`;
  return `<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${watercolor(id)}</defs>
    ${stem('M120 196C118 150 104 110 82 70')}
    ${stem('M120 196C122 146 136 104 164 66')}
    ${stem('M120 196C120 140 120 100 122 44')}
    <g filter="url(#${id})">
      ${leaf(100, 120, -130, 1.1)} ${leaf(140, 118, -50, 1.1)} ${leaf(94, 90, -160, .9, C.sage, .42)}
      ${leaf(146, 88, -20, .9, C.sage, .42)} ${leaf(118, 150, -110, .8)} ${leaf(124, 150, -70, .8)}
      ${flower(122, 44, 1.5, C.rose, .58, 6)}
      ${flower(80, 68, 1.05, C.blush, .65, 5, 12)}
      ${flower(166, 64, 1.1, C.rose, .48, 5, -10)}
      ${bud(60, 50, 5)} ${bud(188, 44, 5.5, C.blush, .6)} ${bud(104, 22, 4, C.rose, .4)}
    </g>
    ${dots([[40, 80], [204, 92, 1.3], [146, 20, 1.4], [70, 104, 1.2], [176, 112, 1.2]])}
  </svg>`;
}

/** Ícono de marca. */
export function markSvg() {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M24 44C24 34 22 28 16 22" stroke="${C.sageDeep}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M17 32c-6-1-9-5-9-9 5 0 9 3 9 9z" fill="${C.sage}" fill-opacity=".7"/>
    ${flower(24, 18, 0.95, C.rose, 0.7, 5)}
    <circle cx="36" cy="8" r="2.2" fill="${C.gold}" fill-opacity=".8"/>
  </svg>`;
}

export const svgToDataUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

import { cornerSvg, svgToDataUrl } from './floral';
import { formatDate } from './utils';

const W = 1080, H = 1350;
const P = { bg: '#FAF8F5', ink: '#3A342F', muted: '#7A7068', sage: '#56664F', rose: '#9E5C5C', gold: '#A8843E', goldLine: '#C5A059' };

const loadImage = (src) =>
  new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function wrap(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split(/\n+/)) {
    let line = '';
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}

/** Ajusta el tamaño de letra hasta que el texto quepa en maxLines; si no, recorta con "…". */
function fit(ctx, text, font, maxW, maxLines, start, min) {
  for (let s = start; s >= min; s -= 2) {
    ctx.font = font(s);
    const lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines) return { size: s, lines };
  }
  ctx.font = font(min);
  const lines = wrap(ctx, text, maxW).slice(0, maxLines);
  let last = lines[maxLines - 1] || '';
  while (ctx.measureText(last + '…').width > maxW && last) last = last.slice(0, -1);
  lines[maxLines - 1] = last.trimEnd() + '…';
  return { size: min, lines };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function background(ctx) {
  ctx.fillStyle = P.bg;
  ctx.fillRect(0, 0, W, H);
  const blob = (x, y, r, c) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c); g.addColorStop(1, 'rgba(250,248,245,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  };
  blob(120, 140, 520, 'rgba(216,167,167,.22)');
  blob(W - 80, H - 120, 560, 'rgba(138,154,134,.22)');
  blob(W - 120, 160, 300, 'rgba(197,160,89,.10)');
  ctx.strokeStyle = 'rgba(197,160,89,.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, 44, 44, W - 88, H - 88, 36);
  ctx.stroke();
  try {
    const img = await loadImage(svgToDataUrl(cornerSvg()));
    ctx.drawImage(img, 0, 0, 430, 430);
    ctx.save(); ctx.translate(W, H); ctx.rotate(Math.PI); ctx.drawImage(img, 0, 0, 380, 380); ctx.restore();
  } catch { /* sin ilustración, la tarjeta sigue siendo válida */ }
}

function drawLines(ctx, lines, y, lh, align = 'center') {
  ctx.textAlign = align;
  const x = align === 'center' ? W / 2 : 150;
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + lines.length * lh;
}

const footer = (ctx) => {
  ctx.font = '500 26px Inter, sans-serif';
  ctx.fillStyle = P.muted;
  ctx.textAlign = 'center';
  ctx.fillText('Sara · Diario de Sueños y Palabra', W / 2, H - 100);
};

export async function renderCard(entry) {
  try {
    await Promise.all([
      document.fonts.load('italic 40px Lora'), document.fonts.load('40px Lora'),
      document.fonts.load('600 40px "Playfair Display"'), document.fonts.load('500 30px Inter'),
    ]);
  } catch { /* se usan fuentes de respaldo */ }

  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'alphabetic';
  await background(ctx);
  const maxW = 780;

  if (entry.type === 'verse') {
    const t = fit(ctx, entry.text, (s) => `italic 400 ${s}px Lora, Georgia, serif`, maxW, 10, 62, 34);
    const lh = Math.round(t.size * 1.45);
    ctx.font = '600 46px "Playfair Display", Georgia, serif';
    const refH = 46;
    let refl = null;
    if (entry.reflection) {
      ctx.font = '400 28px Inter, sans-serif';
      refl = fit(ctx, entry.reflection, (s) => `400 ${s}px Inter, sans-serif`, 700, 3, 28, 24);
    }
    const blockH = 90 + t.lines.length * lh + 50 + refH + (refl ? 70 + refl.lines.length * refl.size * 1.5 : 0);
    let y = Math.max(300, (H - blockH) / 2 + 40);

    ctx.fillStyle = P.goldLine;
    ctx.font = '700 120px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('“', W / 2, y + 30);
    y += 90;
    ctx.fillStyle = P.ink;
    ctx.font = `italic 400 ${t.size}px Lora, Georgia, serif`;
    y = drawLines(ctx, t.lines, y + t.size * 0.3, lh);
    y += 40;
    ctx.fillStyle = P.gold;
    ctx.font = '600 46px "Playfair Display", Georgia, serif';
    ctx.fillText(entry.reference, W / 2, y + 20);
    y += refH;
    if (refl) {
      ctx.strokeStyle = 'rgba(138,154,134,.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2 - 40, y + 20); ctx.lineTo(W / 2 + 40, y + 20); ctx.stroke();
      ctx.fillStyle = P.muted;
      ctx.font = `400 ${refl.size}px Inter, sans-serif`;
      drawLines(ctx, refl.lines, y + 74, Math.round(refl.size * 1.5));
    }
  } else {
    let y = 300;
    ctx.fillStyle = P.sage;
    ctx.font = '500 30px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Sueño · ${formatDate(entry.date)}`, W / 2, y);
    y += 80;
    const title = fit(ctx, entry.title, (s) => `700 ${s}px "Playfair Display", Georgia, serif`, maxW, 2, 68, 48);
    ctx.fillStyle = P.ink;
    ctx.font = `700 ${title.size}px "Playfair Display", Georgia, serif`;
    y = drawLines(ctx, title.lines, y, Math.round(title.size * 1.15));
    ctx.fillStyle = P.goldLine;
    ctx.beginPath(); ctx.arc(W / 2, y + 10, 5, 0, Math.PI * 2); ctx.fill();
    y += 70;
    const interpLines = entry.interpretation ? 4 : 0;
    const desc = fit(ctx, entry.description, (s) => `400 ${s}px Lora, Georgia, serif`, maxW, interpLines ? 9 : 13, 38, 28);
    ctx.fillStyle = P.ink;
    ctx.font = `400 ${desc.size}px Lora, Georgia, serif`;
    y = drawLines(ctx, desc.lines, y, Math.round(desc.size * 1.55));
    if (entry.interpretation) {
      y += 40;
      const it = fit(ctx, entry.interpretation, (s) => `italic 400 ${s}px Lora, Georgia, serif`, 720, interpLines, 32, 26);
      const boxH = it.lines.length * it.size * 1.5 + 60;
      ctx.fillStyle = 'rgba(216,167,167,.18)';
      roundRect(ctx, (W - 820) / 2, y, 820, boxH, 28); ctx.fill();
      ctx.fillStyle = P.rose;
      ctx.font = `italic 400 ${it.size}px Lora, Georgia, serif`;
      y = drawLines(ctx, it.lines, y + 30 + it.size, Math.round(it.size * 1.5)) + 30;
    }
    if (entry.tags?.length) {
      ctx.fillStyle = P.gold;
      ctx.font = '500 28px Inter, sans-serif';
      ctx.fillText(entry.tags.join('  ·  '), W / 2, Math.min(y + 60, H - 160));
    }
  }
  footer(ctx);
  return new Promise((res) => canvas.toBlob(res, 'image/png'));
}

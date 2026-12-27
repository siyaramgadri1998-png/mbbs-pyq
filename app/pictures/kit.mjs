// Small kit for the labelled drawings. Every picture is 720 wide so its text stays readable on a phone.
export const C = { pink: '#E23D74', violet: '#6A4BE0', saffron: '#D98200', mint: '#129A78', blue: '#2F7FD6', ink: '#2B1636', soft: '#75617F', bg: '#FFFAF2', line: '#D9C9C2',
  artery: '#D93A3A', vein: '#4470D0', nerve: '#E7AE1C', muscle: '#C9665C', bone: '#F1E3C2', skin: '#F6CDB4', fat: '#FBE3A2' };
export const RING = [C.pink, C.violet, C.saffron, C.mint, C.blue];
const W = 720, FONT = 'Roboto,Helvetica,Arial,sans-serif';
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const wide = { ' ': .28, i: .23, l: .23, I: .28, j: .23, t: .28, f: .28, r: .35, '.': .28, ',': .28, "'": .2, ':': .28, ';': .28, '(': .34, ')': .34, '-': .34, '–': .56, m: .84, w: .73, M: .84, W: .95, '%': .9, '→': 1, '↑': .6, '↓': .6, '•': .35, '+': .6, '=': .6 };
export const width = (s, size, bold) => [...s].reduce((a, c) => a + (wide[c] ?? (c >= 'A' && c <= 'Z' ? .69 : .56)), 0) * size * (bold ? 1.07 : 1);
export function wrap(s, max, size, bold) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const next = line ? line + ' ' + w : w;
      if (line && width(next, size, bold) > max) { out.push(line); line = w; } else line = next;
    }
    out.push(line);
  }
  return out;
}
export const tint = (hex, k = .86) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');
// text block; (x, y) is the top of the first line
export function text(s, x, y, { size = 25, max = 640, bold = false, color = C.ink, anchor = 'start', lh = 1.24 } = {}) {
  const lines = wrap(s, max, size, bold);
  return { h: lines.length * size * lh, n: lines.length, w: Math.max(...lines.map(l => width(l, size, bold))),
    svg: `<text x="${r(x)}" y="${r(y + size * .82)}" font-size="${size}"${bold ? ' font-weight="700"' : ''} fill="${color}"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}>${lines.length === 1 ? esc(lines[0]) : lines.map((l, i) => `<tspan x="${r(x)}"${i ? ` dy="${r(size * lh)}"` : ''}>${esc(l)}</tspan>`).join('')}</text>` };
}
const r = n => Math.round(n * 10) / 10;
export const box = (x, y, w, h, fill, stroke, rx = 16, sw = 2) => `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${rx}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`;
export const path = (d, stroke, sw = 4, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const dot = (x, y, rad, fill, stroke = 'none', sw = 2) => `<circle cx="${r(x)}" cy="${r(y)}" r="${rad}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
export const oval = (x, y, rx, ry, fill, stroke = 'none', sw = 3, extra = '') => `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;
export const down = (x, y, len = 22, c = C.soft) => path(`M${r(x)} ${r(y)}v${len - 7}m-8 -8l8 9l8 -9`, c, 4);
export function arrow(x1, y1, x2, y2, c = C.soft, sw = 4) {
  const a = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${r(x2 - 13 * Math.cos(a + d))} ${r(y2 - 13 * Math.sin(a + d))}`;
  return path(`M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}M${p(.5)}L${r(x2)} ${r(y2)}L${p(-.5)}`, c, sw);
}
export function frame(title, h, body) {
  const t = text(title, W / 2, 26, { size: 32, bold: true, max: 640, anchor: 'middle' });
  const top = 26 + t.h + 14, H = Math.ceil(top + h + 26);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONT}"><title>${esc(title)}</title><rect width="${W}" height="${H}" fill="${C.bg}"/>${t.svg}<g transform="translate(0 ${r(top)})">${body}</g></svg>`;
}
const split = s => { const i = s.indexOf('|'); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };

/* one step after another. "Heading|detail" */
export function flow(title, steps, { color = C.violet, arrows = true, times } = {}) {
  let y = 0, out = '';
  const x = times ? 176 : 40, w = W - 40 - x;
  steps.forEach((s, i) => {
    const [h, d] = split(s), c = Array.isArray(color) ? color[i % color.length] : color;
    const a = text(h, x + 66, y + 16, { size: 26, bold: true, max: w - 88 }), b = d ? text(d, x + 66, y + 16 + a.h + 2, { size: 24, max: w - 88, color: C.soft }) : { h: 0, svg: '' };
    const H = Math.max(64, a.h + b.h + 30);
    out += box(x, y, w, H, tint(c, .9), tint(c, .55)) + dot(x + 34, y + H / 2, 20, c) + text(String(i + 1), x + 34, y + H / 2 - 13, { size: 24, bold: true, color: '#fff', anchor: 'middle' }).svg + a.svg + b.svg;
    if (times) out += text(times[i], 158, y + H / 2 - 14, { size: 24, bold: true, color: c, anchor: 'end', max: 130 }).svg;
    y += H;
    if (i < steps.length - 1) { if (arrows) out += down(x + w / 2, y + 5, 24, tint(c, .3)); y += arrows ? 34 : 14; }
  });
  return frame(title, y, out);
}
/* groups with their members: classification */
export function tree(title, root, groups) {
  let out = '', y = 0;
  if (root) { const t = text(root, W / 2, 14, { size: 26, bold: true, color: '#fff', anchor: 'middle', max: 580 }); out += box(W / 2 - t.w / 2 - 30, 0, t.w + 60, t.h + 26, C.ink, null, 20) + t.svg; y = t.h + 26 + 26; }
  const y0 = y; let last = y;
  groups.forEach(([name, ...items], i) => {
    const c = RING[i % 5], a = text(name, 96, y + 14, { size: 26, bold: true, max: 560, color: c });
    const list = items.map(s => s); let yy = y + 14 + a.h + 4, inner = '';
    for (const it of list) { const t = text(it, 118, yy, { size: 24, max: 536 }); inner += dot(103, yy + 13, 5, c) + t.svg; yy += t.h + 5; }
    const H = yy - y + 10;
    out += box(74, y, 610, H, tint(c, .9), tint(c, .55)) + a.svg + inner + (root ? path(`M44 ${r(y + H / 2)}H74`, C.line, 4) : '');
    last = y + H / 2; y += H + 16;
  });
  if (root) out = path(`M${W / 2} ${y0 - 26}V${y0 - 13}H44V${r(last)}`, C.line, 4) + out;
  return frame(title, y - 16, out);
}
/* side by side comparison. rows: [what, a, b, (c)] */
export function vs(title, heads, rows, { label = true } = {}) {
  const n = heads.length, cw = (W - 56 - (n - 1) * 10) / n; let y = 0, out = '';
  const hs = heads.map((h, i) => text(h, 28 + i * (cw + 10) + cw / 2, 14, { size: 26, bold: true, color: '#fff', anchor: 'middle', max: cw - 20 }));
  const hh = Math.max(...hs.map(h => h.h)) + 26;
  hs.forEach((h, i) => { out += box(28 + i * (cw + 10), 0, cw, hh, RING[i], null, 14) + h.svg; });
  y = hh + 12;
  for (const row of rows) {
    const [name, ...cells] = label ? row : ['', ...row];
    if (name) { const t = text(name, W / 2, y, { size: 22, bold: true, color: C.soft, anchor: 'middle' }); out += t.svg; y += t.h + 3; }
    const ts = cells.map((c, i) => text(c, 28 + i * (cw + 10) + 14, y + 11, { size: 24, max: cw - 26 })), H = Math.max(...ts.map(t => t.h)) + 20;
    ts.forEach((t, i) => { out += box(28 + i * (cw + 10), y, cw, H, tint(RING[i], .9), null, 12) + t.svg; });
    y += H + 10;
  }
  return frame(title, y - 10, out);
}
/* one idea in the middle, its features around it (two columns joined to the centre) */
export function hub(title, center, items, color = C.pink) {
  const cw = 316; let out = '', yl = 0, yr = 0; const cards = [];
  items.forEach((s, i) => {
    const left = yl <= yr, [h, d] = split(s), c = RING[i % 5], x = left ? 28 : W - 28 - cw, y = left ? yl : yr;
    const a = text(h, x + 18, y + 13, { size: 25, bold: true, max: cw - 32, color: c }), b = d ? text(d, x + 18, y + 13 + a.h + 2, { size: 23, max: cw - 32 }) : { h: 0, svg: '' };
    const H = a.h + b.h + 26; cards.push([x, y, H, c, a.svg + b.svg, left]);
    if (left) yl += H + 14; else yr += H + 14;
  });
  const t = text(center, W / 2, 16, { size: 27, bold: true, color: '#fff', anchor: 'middle', max: 560 }), top = t.h + 32 + 26;
  const H = Math.max(yl, yr) - 14;
  out += path(`M${W / 2} ${top - 26}V${r(top + Math.max(...cards.map(c => c[1] + c[2] / 2)))}`, tint(color, .5), 5);
  for (const [x, y, h, c, inner, left] of cards) out += path(`M${W / 2} ${r(top + y + h / 2)}H${left ? x + cw : x}`, tint(c, .5), 4) + `<g transform="translate(0 ${r(top)})">` + box(x, y, cw, h, '#fff', tint(c, .5)) + inner + '</g>';
  out += box(W / 2 - t.w / 2 - 34, 0, t.w + 68, t.h + 32, color, null, 24) + t.svg;
  return frame(title, top + H, out);
}
/* boxes round a ring */
export function cyc(title, steps, center = '', { color } = {}) {
  const n = steps.length, bw = 214, R = n > 6 ? 330 : n > 5 ? 270 : 226, H = 2 * R + 150, cx = W / 2, cy = H / 2, rx = 232; let out = '';
  const P = steps.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + rx * Math.cos(a), cy + R * Math.sin(a)]; });
  out += oval(cx, cy, rx, R, 'none', C.line, 6);
  P.forEach((p, i) => { const a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / n, x = cx + rx * Math.cos(a), y = cy + R * Math.sin(a), t = Math.atan2(R * Math.cos(a), -rx * Math.sin(a)); out += arrow(x - 9 * Math.cos(t), y - 9 * Math.sin(t), x + 9 * Math.cos(t), y + 9 * Math.sin(t), C.soft, 6); });
  P.forEach(([x, y], i) => { const [h, d] = split(steps[i]), c = color ?? RING[i % 5];
    const a = text(h, x, 0, { size: 24, bold: true, max: bw - 20, anchor: 'middle' }), b = d ? text(d, x, a.h + 1, { size: 21, max: bw - 20, anchor: 'middle', color: C.soft }) : { h: 0, svg: '' }, h2 = a.h + b.h + 22;
    out += box(x - bw / 2, y - h2 / 2, bw, h2, tint(c, .88), c) + `<g transform="translate(0 ${r(y - h2 / 2 + 11)})">${a.svg}${b.svg}</g>`; });
  if (center) { const t = text(center, cx, 0, { size: 26, bold: true, max: 200, anchor: 'middle', color: C.ink }); out += `<g transform="translate(0 ${r(cy - t.h / 2)})">${t.svg}</g>`; }
  return frame(title, H, out);
}
/* stacked layers, outside to inside. [name, detail, colour, thickness] */
export function layers(title, rows, { left = '', right = '' } = {}) {
  let y = 0, out = '';
  if (left) { const t = text(left, 28, 0, { size: 23, color: C.soft }); out += t.svg; y = t.h + 6; }
  for (const [name, d, c, k = 60] of rows) {
    const a = text(name, 262, 0, { size: 26, bold: true, max: 420 }), b = d ? text(d, 262, a.h + 1, { size: 23, max: 420, color: C.soft }) : { h: 0, svg: '' }, H = Math.max(k, a.h + b.h + 16);
    out += box(28, y, 210, H, c, C.ink, 4, 1.5) + path(`M238 ${r(y + H / 2)}H254`, C.soft, 3) + `<g transform="translate(0 ${r(y + (H - a.h - b.h) / 2)})">${a.svg}${b.svg}</g>`; y += H;
  }
  if (right) { const t = text(right, 28, y + 10, { size: 23, color: C.soft }); out += t.svg; y += t.h + 10; }
  return frame(title, y, out);
}
/* line graph. curves: {p:[[x,y]..] in 0..1, c, name, at:[x,y]} */
export function graph(title, { x, y, curves, marks = [], note = '', h = 420, xt = [], yt = [], smooth = true }) {
  const X0 = 96, X1 = 690, Y0 = h, Y1 = 14, px = v => X0 + v * (X1 - X0), py = v => Y0 - v * (Y0 - Y1); let out = '';
  out += path(`M${X0} ${Y1}V${Y0}H${X1}`, C.ink, 4);
  for (const [v, l] of xt) out += path(`M${r(px(v))} ${Y0}v8`, C.ink, 3) + text(l, px(v), Y0 + 13, { size: 21, anchor: 'middle', color: C.soft, max: 150 }).svg;
  for (const [v, l] of yt) out += path(`M${X0} ${r(py(v))}h-8`, C.ink, 3) + text(l, X0 - 13, py(v) - 11, { size: 21, anchor: 'end', color: C.soft, max: 90 }).svg;
  for (const m of marks) { if (m.x !== undefined) out += path(`M${r(px(m.x))} ${Y0}V${r(py(m.y ?? 1))}`, m.c ?? C.soft, 2.5, 'none', 'stroke-dasharray="8 8"'); if (m.h !== undefined) out += path(`M${X0} ${r(py(m.h))}H${r(px(m.to ?? 1))}`, m.c ?? C.soft, 2.5, 'none', 'stroke-dasharray="8 8"'); if (m.t) out += text(m.t, px(m.at[0]), py(m.at[1]), { size: 22, color: m.c ?? C.soft, bold: true, max: m.max ?? 200, anchor: m.anchor ?? 'start' }).svg; }
  for (const c of curves) {
    const P = c.p.map(([a, b]) => [px(a), py(b)]); let d = `M${r(P[0][0])} ${r(P[0][1])}`;
    for (let i = 1; i < P.length; i++) { if (!smooth || c.straight) { d += `L${r(P[i][0])} ${r(P[i][1])}`; continue; }
      const p0 = P[i - 2] ?? P[i - 1], p1 = P[i - 1], p2 = P[i], p3 = P[i + 1] ?? P[i]; d += `C${r(p1[0] + (p2[0] - p0[0]) / 6)} ${r(p1[1] + (p2[1] - p0[1]) / 6)} ${r(p2[0] - (p3[0] - p1[0]) / 6)} ${r(p2[1] - (p3[1] - p1[1]) / 6)} ${r(p2[0])} ${r(p2[1])}`; }
    out += path(d, c.c, 6, 'none', c.dash ? 'stroke-dasharray="4 14"' : '');
    if (c.name) out += text(c.name, px(c.at[0]), py(c.at[1]), { size: 23, bold: true, color: c.c, max: c.max ?? 230, anchor: c.anchor ?? 'start' }).svg;
  }
  const ax = text(x, (X0 + X1) / 2, Y0 + (xt.length ? 42 : 16), { size: 24, bold: true, anchor: 'middle' }); out += ax.svg + `<g transform="translate(24 ${(Y0 + Y1) / 2}) rotate(-90)">${text(y, 0, -6, { size: 24, bold: true, anchor: 'middle', max: h }).svg}</g>`;
  let H = Y0 + (xt.length ? 42 : 16) + ax.h; if (note) { const t = text(note, 36, H + 10, { size: 23, color: C.soft, max: 650 }); out += t.svg; H += t.h + 10; }
  return frame(title, H, out);
}
/* free drawing with label lines: [text, targetX, targetY, labelX, labelY, anchor?, colour?, maxWidth?] (labelY = middle of the first line) */
export function art(title, h, body, labels = [], note = '') {
  const L = labels.map(([t, x, y, lx, ly, anchor = 'start', c = C.ink, max = 230]) => {
    const b = text(t, 0, 0, { size: 23, bold: true, max }); let left = anchor === 'middle' ? lx - b.w / 2 : anchor === 'end' ? lx - b.w : lx;
    left = Math.max(12, Math.min(left, W - 14 - b.w)); return { t, x, y, c, max, left, top: ly - 13, w: b.w, h: b.h };
  });
  // push labels apart when they touch
  for (let pass = 0; pass < 6; pass++) { const S = [...L].sort((a, b) => a.top - b.top); S.forEach((a, i) => S.slice(i + 1).forEach(b => { if (a.left < b.left + b.w + 6 && b.left < a.left + a.w + 6 && b.top < a.top + a.h + 3) b.top = a.top + a.h + 4; })); }
  let lines = '', words = '';
  for (const l of L) {
    if (l.x !== null) {
      const above = l.y < l.top - 4, below = l.y > l.top + l.h + 4, in_ = l.x > l.left - 10 && l.x < l.left + l.w + 10;
      const [ex, ey] = in_ && (above || below) ? [Math.max(l.left + 10, Math.min(l.x, l.left + l.w - 10)), below ? l.top + l.h + 1 : l.top - 2] : l.x > l.left + l.w / 2 ? [l.left + l.w + 6, l.top + Math.min(13, l.h / 2)] : [l.left - 6, l.top + 13];
      lines += path(`M${r(l.x)} ${r(l.y)}L${r(ex)} ${r(ey)}`, C.bg, 5) + path(`M${r(l.x)} ${r(l.y)}L${r(ex)} ${r(ey)}`, C.ink, 1.8) + dot(l.x, l.y, 4.5, C.ink);
    }
    words += text(l.t, l.left, l.top, { size: 23, bold: true, color: l.c, max: l.max }).svg;
  }
  const min = Math.min(0, ...L.map(l => l.top)), low = Math.max(h, ...L.map(l => l.top + l.h));
  let out = body + lines + `<g stroke="${C.bg}" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${words}</g>`, H = low;
  if (note) { const t = text(note, 36, low + 10, { size: 23, color: C.soft, max: 650 }); out += t.svg; H = low + 10 + t.h; }
  return frame(title, H - min, `<g transform="translate(0 ${r(-min)})">${out}</g>`);
}

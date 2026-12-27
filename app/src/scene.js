// The one WebGL canvas: it is moved into the page that needs it, draws only while something moves, and stops when hidden.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { modelGeometry } from './models.js';

const { min, max, PI, abs, tan, sin, cos } = Math;
const clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3, easeIO = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
const IDLE = 25000;
let R, canvas, cam, env, host, view, io, ro, raf = 0, last = 0, seen = true, idleFrom = 0, dirty = 0, still = false, slowCb, mats, pal;
const pose = { x: 0, y: 0, z: 0, zoom: 1, yaw: 0, pitch: 0 }; let trip = null, spin = 0, drag = null, frames = [];

export const col = c => new THREE.Color(c);
export const mix = (a, b, t) => col(a).lerp(col(b), t);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function start(onSlow) {
  try {
    canvas = document.createElement('canvas'); canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
    R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  } catch { return false; }
  slowCb = onSlow; R.setPixelRatio(min(devicePixelRatio || 1, 2)); R.toneMapping = THREE.NeutralToneMapping;
  cam = new THREE.PerspectiveCamera(30, 1, .1, 200);
  io = new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; if (seen) wake(); }); io.observe(canvas);
  ro = new ResizeObserver(() => { size(); wake(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { if (R.getContext().isContextLost()) slowCb('lost'); }, 3000); });
  canvas.addEventListener('webglcontextrestored', wake);
  input(); return true;
}

export function look(p) {      // colours of the current theme
  pal = p; env?.dispose(); mats = null;
  const s = new THREE.Scene(), glow = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = col(p.light ? '#d9c6d6' : '#3a2350');
  glow('#fff6ea', 9, 5, 4, 0, 7, 3); glow('#ffffff', 5, 2.4, 5, -7, 2, 4); glow('#ff8fb0', 4, 3, 4, 7, 1, 1); glow('#9d84ff', 4, 5, 3, 1, 1, -7); glow('#ffcf80', 2, 6, 2, 0, -5, 4); glow('#fff1e6', 1.3, 6, 4, 0, 1.5, 9);
  const g = new THREE.PMREMGenerator(R); env = g.fromScene(s, .03).texture; g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
}
const M = () => mats ||= {
  solid: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .7, clearcoatRoughness: .18, side: THREE.DoubleSide }),
  glass: new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: pal.light ? .34 : .27, roughness: .06, clearcoat: 1, depthWrite: false }),
};
export function model(name, r = 1) {
  const g = new THREE.Group(), [a, b] = modelGeometry(name);
  if (a) g.add(new THREE.Mesh(a, M().solid)); if (b) { const m = new THREE.Mesh(b, M().glass); m.renderOrder = 2; g.add(m); }
  g.children.forEach(m => m.userData.keep = 1); g.scale.setScalar(r); return g;
}
export function newScene() {
  const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = pal.light ? .95 : .8;
  const k = new THREE.DirectionalLight('#fff1dc', 1.7); k.position.set(3, 6, 5); s.add(k, new THREE.HemisphereLight('#fff', pal.light ? '#e8cfd8' : '#7a4a8a', pal.light ? 1 : .55)); return s;
}

/* Show a view: {scene, target:[x,y,z], box:[w,h] that must fit, yaw, pitch, limits, tick(ms), hit(ray), tap(id, point), hover(id), labels, idle, turn(yaw)} */
export function show(el, v, { quick } = {}) {
  hide(); host = el; view = v; still = matchMedia('(prefers-reduced-motion: reduce)').matches; el.prepend(canvas);
  v.layer = document.createElement('div'); v.layer.className = 'labels'; canvas.after(v.layer); v.layer.addEventListener('pointerdown', down); (v.labels || []).forEach(l => v.layer.append(l.el));
  Object.assign(pose, home(v)); trip = null; spin = 0; frames = []; v.t0 = performance.now(); ro.observe(el); size();
  if (still || quick) v.t0 -= 5000; else { const to = { ...pose }; pose.zoom = 1.55; pose.pitch += .18; pose.yaw += .35; fly(to, 680); }
  idleFrom = performance.now(); seen = true; wake();
}
const home = v => ({ x: v.target[0], y: v.target[1], z: v.target[2], zoom: 1, yaw: v.yaw || 0, pitch: v.pitch || 0 });
export function hide() {
  if (!view) return; cancelAnimationFrame(raf); raf = 0; ro.disconnect(); view.layer.remove(); canvas.remove();
  view.scene.traverse(o => { if (!o.userData.keep) { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); [o.material].flat().forEach(m => { if (m && m !== mats?.solid && m !== mats?.glass) { m.map?.dispose(); m.dispose(); } }); } }); view = null;
}
export function fly(to, ms = 450) {
  if (still) { Object.assign(pose, to); wake(); return Promise.resolve(); }
  return new Promise(ok => { trip?.ok(); trip = { from: { ...pose }, to: { ...pose, ...to }, t0: performance.now(), ms, ok }; wake(); });
}
export const flyHome = () => view && fly(home(view), 600);
export const current = () => view;
export function wake() { dirty = 2; if (!raf && view && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

function size() {
  if (!host) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w > h * 1.3 ? 17 : 30; cam.updateProjectionMatrix(); view?.resize?.(w / h); dirty = 2;
}
function place() {
  const t = tan(cam.fov * PI / 360), [w, h] = view.box, d = max(h / 2 / t, w / 2 / (t * cam.aspect)) * pose.zoom + (view.depth || 0), a = view.turn ? 0 : pose.yaw;
  cam.position.set(pose.x + sin(a) * cos(pose.pitch) * d, pose.y + sin(pose.pitch) * d, pose.z + cos(a) * cos(pose.pitch) * d); cam.lookAt(pose.x, pose.y, pose.z); cam.updateMatrixWorld(); view.turn?.(pose.yaw);
}
function frame(now) {
  raf = 0; if (!view || !seen || document.hidden) return;
  const dt = last ? now - last : 16; let busy = false;
  const calm = !trip && !drag && abs(spin) < 1e-4 && dirty <= 0 && now - view.t0 > 900;
  if (calm && dt < 30) { raf = requestAnimationFrame(frame); return; }            // floating alone needs only 30 pictures a second
  if (last) { frames.push(dt); if (frames.length === 46) { const m = [...frames.slice(6)].sort((a, b) => a - b)[20]; if (m > 60) slowCb('slow'); } }
  last = now; dirty--;
  if (trip) { const k = min(1, (now - trip.t0) / trip.ms), e = easeIO(k); for (const p in pose) pose[p] = lerp(trip.from[p], trip.to[p], e); busy = true; if (k === 1) { const f = trip.ok; trip = null; f(); if (!view) return; } }
  else if (!drag && abs(spin) > 1e-4) { turnBy(spin * dt); spin *= .94 ** (dt / 16); busy = true; }
  busy = view.tick?.(now - view.t0, now) || busy;
  place(); R.render(view.scene, cam); labels();
  const floating = view.idle && !still && now - idleFrom < IDLE;
  if (busy || drag || dirty > 0 || floating) raf = requestAnimationFrame(frame); else last = 0;
}
const turnBy = d => { pose.yaw += d; const l = view.limits?.yaw; if (l) { const c = clamp(pose.yaw, ...l); if (c !== pose.yaw) spin = 0; pose.yaw = c; } };

const tmp = new THREE.Vector3();
function labels() {
  const w = host.clientWidth, h = host.clientHeight, taken = [];
  for (const l of [...(view.labels || [])].sort((a, b) => (b.rank || 0) - (a.rank || 0))) {
    if (l.off) { l.el.style.visibility = 'hidden'; continue; }
    (l.at.isObject3D ? l.at.getWorldPosition(tmp) : tmp.copy(l.at)).add(l.up || tmp0); tmp.project(cam);
    const bw = l.w ||= l.el.offsetWidth, bh = l.h ||= l.el.offsetHeight, ax = l.anchor === 'end' ? 1 : l.anchor === 'start' ? 0 : .5;
    let x = (tmp.x + 1) / 2 * w - bw * ax, y = (1 - tmp.y) / 2 * h - (l.below ? 0 : bh);
    x = clamp(x, 4, w - bw - 4); const free = y => tmp.z < 1 && y > -4 && y + bh < h + 4 && !taken.some(b => x < b[2] && x + bw > b[0] && y < b[3] && y + bh > b[1]), move = (l.nudge || [0]).find(d => free(y + d)), fits = move !== undefined; y += move || 0;
    l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; l.el.style.visibility = fits ? 'visible' : 'hidden'; if (fits) taken.push([x - 2, y - 1, x + bw + 2, y + bh + 1]);
  }
}
const tmp0 = V3(0, 0, 0);
export const relabel = l => { l.w = l.h = 0; wake(); };

const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
function pick(e, near) {     // for fingers also look a little around the point
  const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, r = near ? 13 : 0;
  for (const [dx, dy] of r ? [[0, 0], [0, r], [r, 0], [-r, 0], [0, -r], [r, r], [-r, r]] : [[0, 0]]) { nd.set((x + dx) / b.width * 2 - 1, 1 - (y + dy) / b.height * 2); ray.setFromCamera(nd, cam); const id = view.hit?.(ray); if (id != null) return id; }
  return null;
}
function input() {
  canvas.addEventListener('pointerdown', down);
  addEventListener('pointermove', e => {
    if (!view) return;
    if (!drag) { if (e.pointerType === 'mouse' && e.target === canvas && view.hover) { const id = pick(e); canvas.style.cursor = id == null ? 'grab' : 'pointer'; if (id !== view.over) { view.over = id; view.hover(id); wake(); } } return; }
    if (e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = max(8, performance.now() - (drag.mt || drag.t));
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 8) return;
    if (!drag.moved) { drag.moved = true; trip?.ok(); trip = null; canvas.setPointerCapture?.(drag.id); }
    const k = (view.sense || 1) * -.0075; turnBy(dx * k); if (e.pointerType === 'mouse' && view.limits?.pitch) pose.pitch = clamp(pose.pitch + dy * .005, ...view.limits.pitch);
    spin = clamp(dx * k / dt, -.006, .006); drag.x = e.clientX; drag.y = e.clientY; drag.mt = performance.now(); wake();
  });
  const end = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (performance.now() - (d.mt || 0) > 60 || still) spin = 0;
    if (e.type === 'pointerup' && !d.moved && !d.label && view) { const id = pick(e, e.pointerType !== 'mouse'); if (id != null) view.tap?.(id); } wake(); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
// Also heard from the labels over the picture, so that a finger that starts on a name turns the scene too.
function down(e) { if (!view || e.button) return; drag = { label: e.target !== canvas, id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false }; spin = 0; idleFrom = performance.now(); }
/** Where a 3D point is on the screen now (used by the tests). */
export const toScreen = p => { const b = canvas.getBoundingClientRect(), v = (p.isObject3D ? p.getWorldPosition(V3(0, 0, 0)) : p.clone()).project(cam); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; };

/* ---------- the scenes ---------- */
const tag = (cls, html, extra = {}) => { const el = document.createElement(extra.onclick ? 'button' : 'div'); el.className = 'tag3 ' + cls; el.innerHTML = html; if (extra.onclick) { el.type = 'button'; el.onclick = extra.onclick; } if (extra.style) el.style.cssText = extra.style; return el; };
const plain = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: col(c), roughness: .3, clearcoat: .8, clearcoatRoughness: .15, ...o });
function shade(r, a = .5) {    // soft round shadow
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, `rgba(10,2,16,${a})`); g.addColorStop(1, 'rgba(10,2,16,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; return m;
}

// Home: three floating platforms, one per year, stacked on a phone and side by side on a wide screen.
export function homeScene({ years, focus, onYear, onSubject }) {
  const scene = newScene(), labels = [], plats = [], hits = [];
  years.forEach((y, i) => {
    const g = new THREE.Group(), top = new THREE.Group(); g.add(top); scene.add(g); const n = y.subjects.length, r = 1.95;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .93, .2, 72), plain(mix(pal.panel, y.color, pal.light ? .3 : .22), { roughness: .22 })); disc.position.y = -.1; disc.userData.id = 'y' + y.no;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, .045, 12, 96), plain(y.color, { emissive: col(y.color), emissiveIntensity: .35 })); rim.rotation.x = PI / 2;
    const under = new THREE.Mesh(new THREE.CylinderGeometry(r * .8, r * .35, .32, 60, 1, true), new THREE.MeshPhysicalMaterial({ color: col(y.color), transparent: true, opacity: .22, roughness: .05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); under.position.y = -.36;
    g.add(disc, rim, under); hits.push(disc);
    const objs = y.subjects.map((s, k) => {
      const [x, z] = (n === 4 ? [[-1.32, -.4], [-.64, 1.1], [.66, 1.1], [1.32, -.4]] : [[0, 1.12], [-1.24, -.42], [1.24, -.42]])[k], m = model(s.model, n === 4 ? .56 : .68), hold = new THREE.Group(); hold.position.set(x, .78, z); hold.add(m); top.add(hold);
      const sh = shade(.62, pal.light ? .3 : .55); sh.position.set(hold.position.x, .015, hold.position.z); top.add(sh);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(.72, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); ball.userData.id = s.id; hold.add(ball); hits.push(ball);
      labels.push({ el: tag('sub', s.name, { onclick: () => v.tap(s.id), style: `--c:${y.color}` }), at: hold, up: V3(n === 4 ? [-.4, -.2, .28, .15][k] : 0, -.76, .1), below: true, rank: 5, nudge: [0, -10, -20, 10, 20] }); return { m, hold, k: i * 3 + k };
    });
    labels.push({ el: tag('year', `${y.name}`, { onclick: () => v.tap('y' + y.no), style: `--c:${y.color}` }), at: g, up: V3(0, -.62, 1.8), below: true, rank: 9 });
    plats.push({ g, top, objs, y, size: 1 });
  });
  const v = {
    scene, labels, target: [0, 0, 0], box: [4.4, 8], pitch: .35, yaw: 0, limits: { pitch: [.05, .6] }, idle: true, plats, sense: 1,
    resize(asp) {
      const tall = asp < 1.15; plats.forEach((p, i) => p.g.position.set(tall ? 0 : (i - 1) * 4.7, tall ? (1 - i) * 3.3 : (i === 1 ? .1 : -.1), 0));
      const f = focus && plats.find(p => p.y.no === focus); v.box = f ? [4.5, 3.4] : tall ? [4.2, 10.7] : [14.4, 4.4]; v.target = f ? [f.g.position.x, f.g.position.y + .2, 0] : [0, tall ? .05 : .15, 0]; if (!trip) Object.assign(pose, home(v), { yaw: pose.yaw }); else Object.assign(trip.to, home(v)); labels.forEach(l => l.off = f && !f.objs.some(o => o.hold === l.at) && l.at !== f.g);
    },
    turn(yaw) { plats.forEach(p => p.top.rotation.y = -yaw); },
    tick(t, now) {
      let up = still ? 1 : clamp(t / 650, 0, 1); const rise = up; plats.forEach((p, i) => { const e = ease(clamp(rise * 1.5 - i * .2, 0, 1)), f = still ? 0 : sin(now / 1500 + i * 1.7) * .05; p.top.position.y = f; const want = !focus || focus === p.y.no ? 1 : 0; p.size = still ? want : p.size + clamp(want - p.size, -.07, .07); if (p.size !== want) up = 0; p.g.visible = p.size > 0; p.g.scale.setScalar((.6 + .4 * e) * max(p.size, .001)); p.objs.forEach(o => { o.m.position.y = still ? 0 : sin(now / 1100 + o.k * 1.3) * .06; o.m.rotation.y = still ? .25 : pose.yaw * 1 + sin(now / 2600 + o.k) * .5; }); });
      return up < 1;
    },
    hit: r => r.intersectObjects(hits, false)[0]?.object.userData.id ?? null, hover() {},
    async tap(id) {
      if (v.gone) return; const p = plats.find(p => 'y' + p.y.no === id); if (p) { focus = p.y.no; v.resize(cam.aspect); await fly(home(v), 520); return onYear(p.y.no); }
      v.gone = true; const o = plats.flatMap(p => p.objs.map((o, k) => ({ ...o, id: p.y.subjects[k].id }))).find(o => o.id === id), q = o.hold.getWorldPosition(V3(0, 0, 0)); await fly({ x: q.x, y: q.y, z: q.z, zoom: 1.5 / v.box[1] }, 430); onSubject(id);
    },
    focusOn(no) { focus = no; v.resize(cam.aspect); return fly(home(v), 560); },
  };
  return v;
}

const prism = (w, r, bevel = 0) => { const s = new THREE.Shape(), h = w / 2; s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h); s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-PI / 2); // unit height, standing on y = 0, darker at the foot
  const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = g.attributes.position.getY(i) > .5 ? 1 : pal.light ? .72 : .42; c.fill(k, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
// Bars that grow from the floor. items: [{x, z, h, color}]
function bars(items, w) {
  const g = prism(w, w * .16), m = new THREE.InstancedMesh(g, plain('#fff', { vertexColors: true, roughness: .26 }), items.length), o = new THREE.Object3D(); m.frustumCulled = false;
  const set = k => { items.forEach((b, i) => { const e = ease(clamp(k * 1.6 - (b.late || 0) * .6, 0, 1)); o.position.set(b.x, 0, b.z); o.scale.set(b.pick ? 1.12 : 1, max(.02, b.h * e), b.pick ? 1.12 : 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, b.pick ? b.color.clone().lerp(col('#fff'), .35) : b.color); }); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); };
  set(0); return { m, set };
}
const plate = (w, d, c) => { const g = new THREE.Mesh(prism(1, .04), plain(c, { roughness: .35, vertexColors: false })); g.scale.set(w, .18, d); g.position.y = -.2; return g; };

// Subject: every chapter is a tower. Height = times asked, colour = importance.
export function cityScene({ chapters, color, levelColor, onPick, onOpen, selected }) {
  const scene = newScene(), n = chapters.length, cols = Math.ceil(Math.sqrt(n * 1.05)), rows = Math.ceil(n / cols), gap = 1, top = chapters[0].times, H = cols * .95, W = cols + .7, D = rows + .7;
  // the tallest towers stand at the back, in the middle, so that they hide nothing
  const items = chapters.map((c, i) => { const r = i / cols | 0, k = i % cols, inRow = min(cols, n - r * cols), x = (k % 2 ? -1 : 1) * Math.ceil(k / 2) + (inRow % 2 ? 0 : .5); return { c, x: x * gap, z: (r - (rows - 1) / 2) * gap, h: c.times ? .12 + c.times / top * H : .05, color: col(levelColor[c.level]), late: i / n }; });
  const b = bars(items, .7); scene.add(b.m, plate(W, D, mix(pal.panel, color, .14)));
  const sh = shade(W * .72, pal.light ? .3 : .5); sh.position.y = -.24; sh.scale.set(1, D / W, 1); scene.add(sh);
  const mark = new THREE.Mesh(new THREE.TorusGeometry(.62, .05, 10, 48), new THREE.MeshBasicMaterial({ color: col(pal.text) })); mark.rotation.x = PI / 2; scene.add(mark);
  const flag = { el: tag('pick', ''), at: V3(0, 0, 0), up: V3(0, .15, 0), rank: 9 }, nums = items.slice(0, 5).map((t, i) => ({ el: tag('num', t.c.times), at: V3(t.x, t.h, t.z), up: V3(0, .08, 0), rank: 5 - i, t }));
  const v = {
    scene, target: [0, H * .36, 0], box: [Math.hypot(W, D) * .94, H * 1.12 + D * .5], yaw: -.5, pitch: .5, limits: { pitch: [.15, 1.2] }, labels: [flag, ...nums], items, depth: D * .35,
    tick(t) { const k = still ? 1 : clamp(t / 680, 0, 1); if (!v.done) { b.set(k); v.done = k === 1; } nums.forEach(l => l.off = k < 1 || l.t.pick); flag.off = k < 1; return k < 1; },
    hit: r => r.intersectObject(b.m)[0]?.instanceId ?? null,
    choose(i) { items.forEach((x, k) => x.pick = k === i); const t = items[i]; mark.position.set(t.x, .02, t.z); flag.at.set(t.x, t.h, t.z); flag.el.textContent = (t.c.short.length > 24 ? t.c.short.slice(0, 23).trimEnd() + '…' : t.c.short) + ' · ' + t.c.times; relabel(flag); if (v.done) b.set(1); wake(); },
    tap(i) { v.choose(i); onPick(chapters[i]); }, hover(i) { if (i != null) { v.choose(i); onPick(chapters[i]); } },
    async open(i) { const t = items[i]; await fly({ x: t.x, y: t.h * .7, z: t.z, zoom: .2 }, 430); onOpen(chapters[i]); },
  };
  v.choose(selected || 0); return v;
}

// Trends: rows = chapters, columns = exam years, height and colour = times asked in that year.
export function landScene({ rows, years, ramp, maxN, color, onPick }) {
  const scene = newScene(), gx = 1.2, gz = 1.5, W = years.length * gx + .4, D = rows.length * gz + .4, H = 3.4, X = i => (i - (years.length - 1) / 2) * gx, Z = i => (i - (rows.length - 1) / 2) * gz;
  const items = rows.flatMap((r, i) => r.cells.map((n, k) => ({ r: i, k, n, x: X(k), z: Z(i), h: n ? .1 + n / maxN * H : .03, color: ramp(n / maxN, n), late: (i + k) / (rows.length + years.length) })));
  const b = bars(items, .72); scene.add(b.m, plate(W, D, mix(pal.panel, color, .12)));
  const lab = [...years.map((y, k) => ({ el: tag('ax', y === 'none' ? '?' : y), at: V3(X(k), 0, D / 2 + .15), below: true, rank: 4 })), ...rows.map((r, i) => ({ el: tag('ax row', r.label), at: V3(-W / 2 - .15, .1, Z(i)), up: V3(0, -.25, 0), anchor: 'end', rank: 3 - i / 100 }))];
  const flag = { el: tag('pick', ''), at: V3(0, 0, 0), up: V3(0, .15, 0), rank: 9, off: true };
  const v = {
    scene, target: [-W * .17, .2, .45], box: [W * 1.36, D * .75 + 1.6], yaw: .1, pitch: .86, limits: { yaw: [-.55, .75], pitch: [.35, 1.35] }, labels: [flag, ...lab], items, depth: D * .3, sense: .6,
    tick(t) { const k = still ? 1 : clamp(t / 680, 0, 1); if (!v.done) { b.set(k); v.done = k === 1; } return k < 1; },
    hit: r => r.intersectObject(b.m)[0]?.instanceId ?? null,
    choose(i) { items.forEach((x, k) => x.pick = k === i); const t = items[i]; flag.off = false; flag.at.set(t.x, t.h, t.z); flag.el.textContent = `${t.n}×`; relabel(flag); if (v.done) b.set(1); wake(); },
    tap(i) { v.choose(i); onPick(items[i].r, items[i].k); }, hover(i) { if (i != null) v.choose(i); },
  };
  return v;
}

// Marks split: a ring of question types.
export function ringScene({ parts, onPick, selected }) {
  const scene = newScene(), total = parts.reduce((n, p) => n + p.n, 0), used = parts.filter(p => p.n), gapA = used.length > 1 ? .05 : 0; let a = PI / 2; const hits = [], labels = [];
  for (const p of used) {
    const len = p.n / total * PI * 2, s = new THREE.Shape(), a0 = a - gapA / 2, a1 = a - max(len - gapA / 2, gapA); s.absarc(0, 0, 2, a0, a1, true); s.absarc(0, 0, 1.12, a1, a0, false); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .55, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 4, curveSegments: 48 }); g.rotateX(-PI / 2); const m = new THREE.Mesh(g, plain(p.color, { emissive: col(p.color), emissiveIntensity: .12 })), mid = a - len / 2;
    m.userData = { type: p.type, mid }; scene.add(m); hits.push(m); labels.push({ el: tag('slice', `<b>${p.name}</b> ${p.pct}`), at: V3(cos(mid) * 1.58, .75, -sin(mid) * 1.58), rank: p.n }); a -= len;
  }
  const sh = shade(2.7, pal.light ? .25 : .55); sh.position.y = -.35; scene.add(sh); let from = null, sel = selected;
  const v = {
    scene, labels, target: [0, .1, 0], box: [5, 4], yaw: 0, pitch: .78, limits: { pitch: [.3, 1.4] }, hits,
    tick(t, now) {
      const k = still ? 1 : ease(clamp(t / 650, 0, 1)); let move = k < 1; if (from && now - from.t > 260) from = null; const q = from ? ease(clamp((now - from.t) / 250, 0, 1)) : 1;
      hits.forEach((m, i) => { const on = m.userData.type === sel, want = on ? .32 : 0, was = from ? from.y[i] : want, y = lerp(was, want, q); m.position.set(cos(m.userData.mid) * y * .7, y + (1 - k) * -1.2, -sin(m.userData.mid) * y * .7); m.scale.setScalar(.4 + .6 * k); m.material.emissiveIntensity = on ? .45 : .12; labels[i].up = V3(m.position.x, y, m.position.z); labels[i].off = k < 1; });
      return move || !!from;
    },
    hit: r => r.intersectObjects(hits)[0]?.object.userData.type ?? null,
    choose(type) { from = { t: performance.now(), y: hits.map(m => m.position.y) }; sel = type; wake(); },
    tap(type) { onPick(type === sel ? '' : type); }, hover() {},
  };
  return v;
}

// Chapter: one small object that floats and can be turned.
export function objectScene(name) {
  const scene = newScene(), m = model(name), s = shade(1.1, pal.light ? .3 : .5); s.position.y = -1.18; scene.add(m, s); let hop = 0;
  return { scene, target: [0, -.08, 0], box: [2.2, 2.35], yaw: 0, pitch: .12, limits: { pitch: [-.4, .8] }, idle: true, hit: r => r.intersectObject(m, true).length ? 1 : null, hover() {}, tap() { hop = performance.now(); wake(); }, cheer() { hop = performance.now(); wake(); },
    tick(t, now) { const k = still ? 1 : ease(clamp(t / 600, 0, 1)), h = hop && !still ? clamp((now - hop) / 650, 0, 1) : 1; m.scale.setScalar(.5 + .5 * k); m.position.y = (still ? 0 : sin(now / 1200) * .05) + sin(h * PI) * .25; m.rotation.y = (still ? .4 : sin(now / 2600) * .55) + ease(h) * PI * 2; return k < 1 || h < 1; } };
}

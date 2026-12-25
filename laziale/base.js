// Strumenti comuni: texture disegnate, costruttore di geometrie, modelli di Blender
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, mergeGeometries, RoundedBoxGeometry };

export const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
let seme = 12345;
export const rnd = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 4294967296; };
export const rr = (a, b) => a + (b - a) * rnd();
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------- texture ----------
export function tela(w, h, fn, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (!o.dati) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.an ?? 8; return t;
}
export function grana(g, w, h, forza, scala = 1, n = 1) {
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const r = (rnd() - .5) * forza; d[i] += r; d[i + 1] += r; d[i + 2] += r; }
  g.putImageData(id, 0, 0);
}
export function macchie(g, w, h, n, col, rmin, rmax) {
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = rr(rmin, rmax);
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
      const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
}

// ---------- costruttore: tante facce, un solo mesh per materiale ----------
export class Costruttore {
  constructor() { this.m = new Map(); }
  _(k) { let b = this.m.get(k); if (!b) this.m.set(k, b = { p: [], n: [], u: [], c: [] }); return b; }
  quad(k, a, b, c, d, uv, col = [1, 1, 1]) { // a,b,c,d antiorari visti da fuori
    const q = this._(k), e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    const V = [a, b, c, a, c, d], T = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    for (let i = 0; i < 6; i++) { q.p.push(...V[i]); q.n.push(...n); q.u.push(...T[i]); q.c.push(...col); }
  }
  tri(k, a, b, c, col = [1, 1, 1], s = .3) { const q = this._(k), e1 = b.map((v, i) => v - a[i]), e2 = c.map((v, i) => v - a[i]); let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); for (const v of [a, b, c]) { q.p.push(...v); q.n.push(...n); q.u.push((v[0] + v[2]) * s, v[1] * s); q.c.push(...col); } }
  // scatola: centro x,z, base y
  box(k, x, y, z, w, h, d, o = {}) {
    const s = o.s ?? .25, c = Math.cos(o.r || 0), sn = Math.sin(o.r || 0), P = (a, b, e) => [x + a * c + e * sn, y + b, z - a * sn + e * c], X = w / 2, Z = d / 2, col = o.col || [1, 1, 1], f = o.f || 'nsewt';
    if (f.includes('s')) this.quad(k, P(-X, 0, Z), P(X, 0, Z), P(X, h, Z), P(-X, h, Z), [0, 0, w * s, h * s], col);
    if (f.includes('n')) this.quad(k, P(X, 0, -Z), P(-X, 0, -Z), P(-X, h, -Z), P(X, h, -Z), [0, 0, w * s, h * s], col);
    if (f.includes('e')) this.quad(k, P(X, 0, Z), P(X, 0, -Z), P(X, h, -Z), P(X, h, Z), [0, 0, d * s, h * s], col);
    if (f.includes('w')) this.quad(k, P(-X, 0, -Z), P(-X, 0, Z), P(-X, h, Z), P(-X, h, -Z), [0, 0, d * s, h * s], col);
    if (f.includes('t')) this.quad(k, P(-X, h, Z), P(X, h, Z), P(X, h, -Z), P(-X, h, -Z), [x * s - X * s, -z * s - Z * s, x * s + X * s, -z * s + Z * s], col);
    if (f.includes('b')) this.quad(k, P(-X, 0, -Z), P(X, 0, -Z), P(X, 0, Z), P(-X, 0, Z), [0, 0, w * s, d * s], col);
  }
  piano(k, x, z, w, d, y, s = .25, col) { this.quad(k, [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [(x - w / 2) * s, -(z + d / 2) * s, (x + w / 2) * s, -(z - d / 2) * s], col); }
  chiudi(gruppo, mats, ombra = {}) {
    for (const [k, q] of this.m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3));
      const m = new THREE.Mesh(g, mats[k]); if (!mats[k]) console.error('materiale mancante', k); m.castShadow = ombra[k] !== 0; m.receiveShadow = true; m.matrixAutoUpdate = false; gruppo.add(m); }
    this.m.clear();
  }
}
// unisce geometrie con un colore per vertice
export function colora(g, c) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
export function unisci(l) { return mergeGeometries(l.map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; })); }

// ---------- modelli di Blender ----------
const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
// un solo materiale: colore per vertice (sRGB) + ruvidita', metallo, vernice per vertice
export function matVertici(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRM; varying vec3 vRM;').replace('#include <color_vertex>', `vRM = aRM; vColor = pow(color, vec3(2.2));
      #ifdef USE_INSTANCING_COLOR
        vColor *= mix(vec3(1.), pow(instanceColor, vec3(2.2)), aRM.z);
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float bordo = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.); totalEmissiveRadiance += vColor * bordo * .10 * step(.45, vRM.x);');
  };
  return m;
}
export function geoDaParti(parti, tinta) {
  let nv = 0, ni = 0; const D = parti.map(p => { const pos = b64(p.p, Uint16Array), col = b64(p.c, Uint8Array), idx = b64(p.i, p.big ? Uint32Array : Uint16Array), r = { p, pos, col, idx, n: pos.length / 3 }; if (p.bi) { r.bi = b64(p.bi, Uint8Array); r.bw = b64(p.bw, Uint8Array); } nv += r.n; ni += idx.length; return r; });
  const P = new Float32Array(nv * 3), C = new Uint8Array(nv * 3), R = new Float32Array(nv * 3), I = new Uint32Array(ni), BI = new Uint8Array(nv * 4), BW = new Uint8Array(nv * 4), zone = {}; let o = 0, k = 0;
  for (const d of D) { const { p } = d, s = p.sz / 65535; for (let i = 0; i < d.n; i++) { for (let j = 0; j < 3; j++) { P[(o + i) * 3 + j] = d.pos[i * 3 + j] * s + p.lo[j]; } R[(o + i) * 3] = p.rough; R[(o + i) * 3 + 1] = p.met || 0; R[(o + i) * 3 + 2] = p.n === 'vernice' ? 1 : 0; } C.set(d.col, o * 3); if (d.bi) { BI.set(d.bi, o * 4); BW.set(d.bw, o * 4); } for (let i = 0; i < d.idx.length; i++) I[k++] = d.idx[i] + o; zone[p.n] = [o, d.n]; o += d.n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.setAttribute('aRM', new THREE.BufferAttribute(R, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  if (D[0].bi) { g.setAttribute('skinIndex', new THREE.BufferAttribute(BI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(BW, 4, true)); }
  g.computeVertexNormals(); g.userData.zone = zone; return g;
}
export const prendi = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });

// ---------- personaggio con scheletro ----------
export class Umano {
  constructor(dati, geo, mat, tinte) {
    this.g = new THREE.Group(); this.o = {}; this.t = Math.random() * 10; this.modo = 'fermo'; this.passo = 0; this.vel = 0;
    if (tinte) { const c = geo.attributes.color.array.slice(), z = geo.userData.zone; for (const [n, t] of Object.entries(tinte)) { if (!z[n]) continue; const [a, k] = z[n]; for (let i = a; i < a + k; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = Math.min(255, c[i * 3 + j] * t[j]); }
      const g2 = new THREE.BufferGeometry(); for (const k in geo.attributes) g2.setAttribute(k, geo.attributes[k]); g2.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g2.setIndex(geo.index); geo = g2; }
    const B = dati.bones.map(b => { const o = new THREE.Bone(); o.name = b.n; this.o[b.n] = o; return o; });
    dati.bones.forEach((b, i) => { const q = b.par >= 0 ? dati.bones[b.par].p : [0, 0, 0]; B[i].position.set(b.p[0] - q[0], b.p[1] - q[1], b.p[2] - q[2]); if (b.par >= 0) B[b.par].add(B[i]); });
    this.m = new THREE.SkinnedMesh(geo, mat); this.m.add(B[0]); this.m.updateMatrixWorld(true); this.m.bind(new THREE.Skeleton(B)); this.m.castShadow = this.m.receiveShadow = true; this.m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.6); this.hy = B[0].position.y;
    const s = dati.h / 1.8; this.m.scale.setScalar(s); this.g.add(this.m); this.pos = this.g.position; this.dir = 0;
    this.q = {}; for (const n in this.o) this.q[n] = [0, 0, 0]; this.largo = 0;
  }
  // t: secondi, anima in base al modo
  anima(dt) {
    this.t += dt; const t = this.t, q = this.q, z = (n, x = 0, y = 0, w = 0) => { q[n][0] = x; q[n][1] = y; q[n][2] = w; }; for (const n in q) z(n);
    let hy = 0, hr = 0; const S = Math.sin, br = S(t * 1.7) * .012, L = .06 + this.largo, m = this.modo;
    if (this.vel > .15 && (m === 'fermo' || m === 'porta')) {
      const v = this.vel, corsa = clamp((v - 2.2) / 2.5, 0, 1); this.passo += dt * (v < 2.3 ? 2.0 + v * 2.0 : 5.6 + v * 1.0); const f = this.passo, A = lerp(.48, .82, corsa) * clamp(v / 1.2, .4, 1);
      for (const [s, k] of [['L', 0], ['R', Math.PI]]) { const a = S(f + k), b = S(f + k - 1.15); z('thigh' + s, -a * A - corsa * .12, 0, s === 'L' ? .02 : -.02); z('shin' + s, Math.max(0, b) * lerp(.85, 1.7, corsa) + .06 + corsa * .1); z('foot' + s, -a * .12 + Math.max(0, -b) * .12); const c = S(f + k + Math.PI); z('uarm' + s, -c * lerp(.42, .85, corsa), 0, s === 'L' ? L : -L); z('farm' + s, -lerp(.22, 1.45, corsa) - Math.max(0, c) * .3); }
      z('spine', .03 + corsa * .16, S(f) * .06); z('chest', .02, S(f) * .09); z('hips', 0, -S(f) * .07, S(f) * .03); hy = Math.abs(Math.cos(f)) * lerp(.022, .06, corsa) - .02; z('head', -.05 - corsa * .1, -S(f) * .08);
    } else if (m === 'seduto') { for (const s of 'LR') { const k = s === 'L' ? 1 : -1; z('thigh' + s, -1.48, k * .14, 0); z('shin' + s, 1.42); z('uarm' + s, -.42, 0, k * .16); z('farm' + s, -.85, 0, -k * .25); } z('spine', -.12 + br); z('head', .08, S(t * .5) * .2); hy = -.36; }
    else if (m === 'gioca') { for (const s of 'LR') { const k = s === 'L' ? 1 : -1; z('thigh' + s, -1.45, k * .12, 0); z('shin' + s, 1.4); z('uarm' + s, -.75 + S(t * 9 + k) * .02, 0, k * .1); z('farm' + s, -.95 + S(t * 13 + k) * .04, 0, -k * .3); } z('spine', .06 + br); z('head', .05 + S(t * 2) * .04, S(t * .7) * .25); hy = -.36; }
    else if (m === 'telefono') { z('uarmR', -.95, 0, -.12); z('farmR', -1.15, 0, .25); z('uarmL', .02, 0, L); z('farmL', -.15); z('spine', br); z('head', .04, S(t * .6) * .1, .04); z('thighL', 0, 0, .05); z('thighR', 0, 0, -.05); }
    else if (m === 'parla') { const a = S(t * 3.1), b = S(t * 4.3 + 1); z('uarmL', -.35 + a * .15, 0, .22); z('farmL', -1.1 + b * .3, 0, -.2); z('uarmR', -.3 - b * .15, 0, -.2); z('farmR', -1.0 + a * .35, 0, .2); z('spine', br, a * .04); z('head', b * .06, a * .1, S(t * 2) * .04); }
    else if (m === 'sciarpa') { const j = Math.abs(S(t * 5)); for (const s of 'LR') { const k = s === 'L' ? 1 : -1; z('uarm' + s, -2.75, 0, k * .42 + S(t * 5) * .1); z('farm' + s, -.25); z('thigh' + s, -.12 * j); z('shin' + s, .22 * j); } z('spine', -.05, 0, S(t * 5) * .08); z('head', -.15, 0, S(t * 5) * .1); hy = j * .05; }
    else if (m === 'batti') { const c = S(t * 13) * .16; for (const s of 'LR') { const k = s === 'L' ? 1 : -1; z('uarm' + s, -1.25, 0, k * (.0 + c)); z('farm' + s, -.85, 0, -k * (.42 - c)); } z('spine', .02 + br); z('head', .03, S(t * 2) * .12); hy = Math.abs(S(t * 6.5)) * .02; }
    else if (m === 'canta') { const a = S(t * 6); z('uarmR', -2.3 + a * .25, 0, -.35); z('farmR', -.7 - a * .3); z('uarmL', -1.5, 0, .1); z('farmL', -2.0, 0, -.35); z('spine', -.12, a * .06); z('head', -.28 + a * .05); hy = Math.abs(a) * .03; }
    else if (m === 'esulta') { const j = Math.abs(S(t * 6.5)); for (const s of 'LR') { const k = s === 'L' ? 1 : -1; z('uarm' + s, -2.9 + S(t * 13 + k) * .2, 0, k * .5); z('farm' + s, -.35 - j * .3); z('thigh' + s, -.35 * (1 - j)); z('shin' + s, .6 * (1 - j)); z('foot' + s, .3 * j); } z('head', -.25); hy = j * .32 - .05; }
    else if (m === 'dispera') { for (const s of 'LR') { const k = s === 'L' ? 1 : -1; z('uarm' + s, -1.25, 0, -k * .12); z('farm' + s, -2.05, 0, -k * .32); } z('spine', .14 + br); z('head', .34, S(t * 2.4) * .22); }
    else { z('uarmL', .02 + br, 0, L); z('uarmR', .02 + br, 0, -L); z('farmL', -.16); z('farmR', -.16); z('thighL', 0, 0, .04); z('thighR', 0, 0, -.04); z('spine', br * .8, S(t * .6) * .02); z('head', S(t * .9) * .02, S(t * .37) * .22); }
    const e = 1 - Math.exp(-dt * 13); for (const n in q) { const r = this.o[n].rotation, a = q[n]; r.x += (a[0] - r.x) * e; r.y += (a[1] - r.y) * e; r.z += (a[2] - r.z) * e; }
    this.o.hips.position.y += (this.hy + hy - this.o.hips.position.y) * Math.min(1, e * 1.4); this.g.rotation.y = this.dir;
  }
}
// sciarpa biancoceleste da appendere al petto
export function sciarpa(grasso, c1 = '#7cc4ee', c2 = '#f4f8fb') {
  const P = [], C = [], r = .118 + .035 * grasso, add = g => P.push(g);
  const giro = new THREE.TorusGeometry(r, .034, 10, 40), p = giro.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(c1), b = new THREE.Color(c2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(y, x); p.setXYZ(i, x * .98, z * 1.35 - (y < 0 ? y * -.35 : y * -.22), -y * .95); (Math.floor((an + 7) * 3.2) % 2 ? a : b).toArray(col, i * 3); }
  giro.setAttribute('color', new THREE.BufferAttribute(col, 3)); add(giro.toNonIndexed());
  for (const s of [-1, 1]) { const n = 14, g = new THREE.BoxGeometry(.105, .44, .022, 3, n, 1), q = g.attributes.position, cc = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { const y = q.getY(i), t = (.22 - y) / .44; q.setXYZ(i, q.getX(i) * (1 - .15 * t) + s * (.052 + .02 * t), y - .245 - (s > 0 ? .05 : 0), q.getZ(i) + r * .98 + Math.sin(t * 2.1) * (.03 + .115 * grasso) + Math.sin(q.getX(i) * 60) * .004); (Math.floor(t * 7) % 2 ? a : b).toArray(cc, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); add(g.toNonIndexed()); }
  const g = unisci(P); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); m.castShadow = true; m.position.set(0, .285, .012); return m;
}

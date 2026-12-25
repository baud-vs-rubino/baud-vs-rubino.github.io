// Cambio personaggio: la visuale sale a scatti sopra la citta', la attraversa e scende sull'altro.
// E' un solo movimento continuo: ogni scatto accelera e rallenta, ma la camera non si ferma mai.
// Stato: punto guardato (x,y,z), giro (yaw), inclinazione (p, 1.5 = a piombo) e distanza (d).
import { clamp, angDiff } from './base.js';

const PIOMBO = 1.5, ALTO = 205, SCATTI = 3, FORZA = .8;
const liscio = u => (u = clamp(u, 0, 1), u * u * u * (u * (u * 6 - 15) + 10));
const morbido = (u, k = .16) => { const v = 1 / (1 - k); return u < k ? v * u * u / (2 * k) : u > 1 - k ? 1 - v * (1 - u) * (1 - u) / (2 * k) : v * (u - k / 2); }; // parte e arriva da fermo
const onde = u => { u = morbido(clamp(u, 0, 1)); return u - FORZA * Math.sin(2 * Math.PI * SCATTI * u) / (2 * Math.PI * SCATTI); }; // tre spinte legate fra loro

export function creaCambio({ S }) {
  let s = null, w = null, svelto = 0, vel = 1;
  const soffio = (su, v) => { S.rum(.5, su ? 520 : 380, .8 * v); S.nota(su ? 120 : 330, .42, 'sine', .13 * v, 0, su ? 340 : 110); };
  // l: capo a terra, k: quanto si e' in alto (0-1). La camera sale come una gru: in orizzontale si avvicina soltanto, cosi' non entra nei palazzi
  function quota(l, k, u) { const d = l.d * Math.pow(ALTO / l.d, k), o = l.d * Math.cos(l.p) * (1 - liscio(u / .4)); return [d, clamp(Math.acos(clamp(o / d, 0, 1)), Math.min(l.p, PIOMBO), PIOMBO)]; }
  const capo = q => q.fuori ? { x: q.x, y: q.y, z: q.z, yaw: q.yaw, p: q.pit, d: q.dist } : { x: q.x, y: q.y, z: q.z, yaw: q.yaw, p: PIOMBO, d: 22 }; // dal chiuso si parte da sopra il tetto

  return {
    get on() { return !!s; }, stato: () => s, accelera() { svelto = 1; },
    // da, a: { x, y, z, yaw, pit, dist, fuori }. meta(): a meta' volo, quando si passa davvero all'altro personaggio
    vola(da, a, meta) {
      const A = capo(da), B = capo(a), su = da.fuori ? 2.3 : 1.9, giu = a.fuori ? 2.5 : 2, via = clamp(Math.hypot(B.x - A.x, B.z - A.z) / 210, .35, 1.5); svelto = 0; vel = 1; s = { ...A };
      return new Promise(r => { w = { A, B, su, giu, via, tot: su + via + giu, dy: angDiff(A.yaw, B.yaw), t: 0, n: 0, meta, r }; });
    },
    fine() { s = w = null; },
    passo(dt) {
      if (!w) return; const { A, B, su, giu, via, tot } = w; vel += ((svelto ? 2.8 : 1) - vel) * Math.min(1, dt * 6); w.t = Math.min(tot, w.t + dt * vel); const t = w.t;
      // la traversata comincia mentre si sale ancora e finisce mentre gia' si scende
      const m = liscio((t - su * .66) / (via + su * .34 + giu * .34)); s.x = A.x + (B.x - A.x) * m; s.y = A.y + (B.y - A.y) * m; s.z = A.z + (B.z - A.z) * m; s.yaw = A.yaw + w.dy * m;
      const meta = su + via / 2, sale = t < meta, u = sale ? Math.min(1, t / su) : Math.min(1, (tot - t) / giu); [s.d, s.p] = quota(sale ? A : B, onde(u), u);
      const f = sale ? Math.floor(u * SCATTI + .72) : SCATTI * 2 + 1 - Math.floor(u * SCATTI + .28); if (f > w.n && u < 1) { w.n = f; soffio(sale, sale ? 1 : .8); }
      if (!sale && w.meta) { const q = w.meta; w.meta = null; w.n = SCATTI + 1; q(); } if (t >= tot) { const r = w.r; w = null; r(); }
    },
    camera(pos, mira) { const c = Math.cos(s.p); mira.set(s.x, s.y, s.z); pos.set(s.x + Math.sin(s.yaw) * c * s.d, s.y + Math.sin(s.p) * s.d, s.z + Math.cos(s.yaw) * c * s.d); },
  };
}

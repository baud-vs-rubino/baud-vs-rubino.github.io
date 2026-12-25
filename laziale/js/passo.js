// La camminata. I piedi comandano: ognuno tocca di tallone, resta fermo a terra, spinge di punta e torna avanti;
// anche e ginocchia si piegano di conseguenza (due ossa e una distanza: triangolo). Il ciclo avanza coi metri fatti davvero, quindi i piedi non scivolano.
import * as THREE from 'three';
const { sin, cos, PI, min, max, sqrt, hypot, atan2, acos, abs } = Math, cl = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
const TALLONE = -.062, PUNTA = .172, FINE = .205; // dalla caviglia, in avanti
const Qa = new THREE.Quaternion(), Qi = new THREE.Quaternion(), Qg = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const euler = (q, a) => { E.setFromQuaternion(q); a[0] = E.x; a[1] = E.y; a[2] = E.z; };
// hermite: da a a b con pendenze m0 e m1
const her = (a, b, m0, m1, s) => { const s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * a + (s3 - 2 * s2 + s) * m0 + (3 * s2 - 2 * s3) * b + (s3 - s2) * m1; };
export const NORMA = { largo: 0, onda: 1, braccia: 1, curvo: 0, falcata: 1, molla: 1 };
const AN = { L: { z: 0, y: 0, p: 0 }, R: { z: 0, y: 0, p: 0 } };

export class Passo {
  constructor(dati, scala) {
    const b = n => dati.bones.find(o => o.n === n).p, d = (a, c) => [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; this.k = scala; this.hy = b('hips')[1]; this.gam = {};
    for (const s of 'LR') { const h = b('thigh' + s), g = b('shin' + s), f = b('foot' + s), A = d(h, g), B = d(g, f); this.gam[s] = { off: d(b('hips'), h), A: hypot(A[1], A[2]), B: hypot(B[1], B[2]), a0: atan2(A[2], -A[1]), a1: atan2(B[2], -B[1]), x: f[0], y: f[1] }; }
    this.fase = Math.random(); this.w = 0; this.v = 0; this.om = 0; this.acc = 0; this.pend = 0; this.orme = 0; this.px = this.pz = this.dir = null; this.stile = NORMA;
    this.q = {}; for (const n of ['hips', 'spine', 'chest', 'head', 'uarmL', 'farmL', 'handL', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']) this.q[n] = [0, 0, 0]; this.sx = this.sy = 0;
  }
  // dove sta la caviglia, e quanto e' inclinato il piede, al punto u del ciclo (0 = tocca terra)
  piede(u, c, a) {
    const { D, T, z0, p0, p1, corsa } = c, st = (s, a) => { const p = s < .2 ? -p0 * (1 - ss(s / .2)) : s > .45 ? p1 * ((s - .45) / .55) ** 1.9 : 0, zc = z0 + T * (.5 - s), h = p < 0 ? TALLONE : PUNTA, y = c.cav; a.z = zc + h + y * sin(p) - h * cos(p); a.y = y * cos(p) + h * sin(p); a.p = p; };
    if (u < D) return st(u / D, a);
    const s = (u - D) / (1 - D); st(1, a); const z1 = a.z, y1 = a.y; st(0, a); const m = -T * (1 - D) / D; a.z = her(z1, a.z, m * .3, m * mix(.22, .3, corsa), s);
    a.p = mix(mix(p1, -p0, ss(s * 1.25)), mix(p1, -p0, ss((s - .28) / .7)) + .7 * sin(PI * min(1, s / .75)), corsa);
    let y = mix(y1, a.y, ss(s * mix(1.3, 1, corsa))) + c.alza * mix(sin(PI * s), sin(PI * s ** .82), corsa); const g = c.cav * cos(a.p) + (a.p > 0 ? FINE * sin(a.p) : TALLONE * sin(a.p)) + .012 * sin(PI * s), k = y - g; a.y = .5 * (y + g + sqrt(k * k + .0003 * sin(PI * s))); // la punta non striscia
  }
  // u: il personaggio; muovi: sta camminando
  avanza(u, dt, muovi) {
    const p = u.pos, S = this.stile; if (this.px === null) { this.px = p.x; this.pz = p.z; this.dir = u.dir; } let d = hypot(p.x - this.px, p.z - this.pz); this.px = p.x; this.pz = p.z; if (d > max(u.vel, 1) * dt * 2.5 + .02) d = u.vel * dt; // spostato di peso, non a piedi
    if (!muovi) d = 0; const vv = dt > 0 ? d / dt / this.k : 0, v0 = this.v; this.v += (vv - this.v) * (1 - Math.exp(-dt * 14)); const v = this.v, e = 1 - Math.exp(-dt * 7);
    let o = u.dir - this.dir; o -= Math.round(o / (2 * PI)) * 2 * PI; this.dir = u.dir; this.om += ((dt > 0 ? cl(o / dt, -6, 6) : 0) - this.om) * e; this.acc += ((dt > 0 ? cl((v - v0) / dt, -14, 14) : 0) - this.acc) * e;
    const wt = muovi ? ss(v / .55) : 0; if (this.w < .03 && wt > 0) this.fase = this.fase % 1 < .5 ? .3 : .8; /* si parte da in piedi: una gamba regge, l'altra si stacca */ this.w += (wt - this.w) * (1 - Math.exp(-dt * (wt > this.w ? 13 : 9))); if (this.w < .002) this.w = 0;
    this.pend += (cl(-v * this.om * .012, -.15, .15) * this.w - this.pend) * e; if (!this.w) return 0;
    const corsa = ss((v - 2.45) / 1.5), L = mix(.9 + .345 * v, 1.55 + .345 * v, corsa) * S.falcata, f0 = this.fase; this.fase += d / this.k / L; if (Math.floor(f0 * 2) !== Math.floor(this.fase * 2)) this.orme++;
    this.posa(v, corsa, L); return this.w;
  }
  posa(v, corsa, L) {
    const S = this.stile, q = this.q, f = this.fase, G = this.gam, D = min(mix(.59, .3, corsa), .9 / L) /* l'appoggio non e' mai piu' lungo della gamba */, forza = cl(v / 1.35, .3, 1), t = 2 * PI * f, put = (n, x, y, z) => { const a = q[n]; a[0] = x; a[1] = y; a[2] = z; };
    const c = { D, T: D * L, z0: mix(-.095, -.13, corsa), p0: mix(.36, .1, corsa) * forza, p1: mix(.86, .95, corsa) * forza, corsa, cav: G.L.y, alza: mix(.03, .2 * min(1.15, v / 5), corsa) * forza };
    // bacino: gira col passo, scende dal lato che non regge, va sopra al piede che regge
    const lat = sin(t - .3), hx = .02 + corsa * .1 + S.curvo * .3, hY = -mix(.1, .14, corsa) * cos(t) * forza, hz = mix(.045, .05, corsa) * lat * S.onda * forza; put('hips', hx, hY, hz); this.sx = mix(.02, .012, corsa) * lat * S.onda;
    let y = mix(-.008 - .018 * cl((v - .7) / 1.2, 0, 1) - .016 * S.molla * forza * cos(2 * t - .35), -.062 - .032 * S.molla * cos(2 * t - 2 * PI * D), corsa); Qa.setFromEuler(E.set(hx, hY, hz)); Qi.copy(Qa).invert();
    const lx = mix(.092, .055, corsa) + S.largo; for (const s of 'LR') { const g = G[s], a = AN[s], u = (s === 'L' ? f : f + .5) % 1; this.piede(u, c, a); a.x = (s === 'L' ? 1 : -1) * (lx + (u > D ? .02 * sin(PI * (u - D) / (1 - D)) : 0)); V.set(...g.off).applyQuaternion(Qa); a.hx = V.x + this.sx; a.hy = V.y + this.hy; a.hz = V.z; const r = (g.A + g.B) * .9965, h = sqrt(max(.01, r * r - (a.z - a.hz) ** 2 - (a.x - a.hx) ** 2)) + a.y - a.hy, k = y - h; y = .5 * (y + h - sqrt(k * k + .0002)); /* mai piu' in alto di quanto arrivi la gamba */ }
    this.sy = y;
    for (const s of 'LR') {
      const g = G[s], a = AN[s], k = s === 'L' ? 1 : -1, dx = a.x - a.hx, dy = a.hy + y - a.y, dz = a.z - a.hz, dn = hypot(dx, dy), l = min(hypot(dn, dz), g.A + g.B - .0005), ga = atan2(dz, dn), ro = atan2(dx, dy);
      const b1 = acos(cl((g.A * g.A + l * l - g.B * g.B) / (2 * g.A * l), -1, 1)), b2 = acos(cl((g.B * g.B + l * l - g.A * g.A) / (2 * g.B * l), -1, 1)), tt = g.a0 - ga - b1, ts = g.a1 - ga + b2 - tt;
      Qg.setFromAxisAngle(Z, ro).multiply(Q1.setFromAxisAngle(X, tt)); euler(Q2.copy(Qi).multiply(Qg), q['thigh' + s]); put('shin' + s, ts, 0, 0);
      Qg.multiply(Q1.setFromAxisAngle(X, ts)).invert(); euler(Qg.multiply(Q1.setFromAxisAngle(Y, k * .1)).multiply(Q2.setFromAxisAngle(X, a.p)), q['foot' + s]);
      // braccia: opposte alle gambe, un attimo in ritardo; il gomito si chiude quando la mano va avanti
      const o = cos(t - .28 + (s === 'L' ? 0 : PI)), av = -o, am = mix(.12 + .15 * v, .62, corsa) * S.braccia; put('uarm' + s, o * am + mix(.04, .16, corsa), -k * mix(.05, .3, corsa) * (1 + av * .5), k * mix(.05 + this.apre, .1 + this.apre, corsa)); put('farm' + s, -mix(.2 + .2 * (.5 + .5 * av) * forza + .1 * forza, 1.5 + .28 * av, corsa), 0, -k * corsa * .12); put('hand' + s, -.06 * cos(t - .9 + (s === 'L' ? 0 : PI)) * (1 - corsa * .5), 0, 0);
    }
    // busto: gira al contrario del bacino, resta dritto; la testa guarda avanti
    const tw = mix(.075, .13, corsa) * cos(t - .12) * forza, spinta = cl(this.acc * .012, -.09, .13), sp = .025 + corsa * .05 + S.curvo * .5 + spinta, ch = .015 + corsa * .03 + S.curvo * .5; put('spine', sp - .012 * cos(2 * t), (tw - hY) * .55, -hz * .7); put('chest', ch, (tw - hY) * .45, -hz * .42 - this.pend * .25); put('head', -(hx + sp + ch) * .8 + .012 * cos(2 * t - .5), -tw * .9 + cl(this.om * .05, -.3, .3), hz * .1 - this.pend * .5);
  }
}

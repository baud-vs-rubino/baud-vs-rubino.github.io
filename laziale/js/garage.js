// Soldi spesi bene: colori, adesivi, cose sul tetto e motore per le auto; maglie, pantaloni ed extra per Rubino e Gren.
// sv.ga = { r: {...}, g: {...}, ha: [comprati] }. Quello che si compra vale per tutti e due, il motore invece e' di ogni auto.
import { THREE, clamp, tela, colora, unisci, geoDaParti } from './base.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

const $ = s => document.querySelector(s), POSTO = { x: 40, z: 157.2 };
const TINTE = [['base', 'Originale', 0], ['bianco', 'Bianco', 40, '#eef1f3'], ['rosso', 'Rosso', 40, '#a81c2d'], ['giallo', 'Giallo', 40, '#f0b51d'], ['verde', 'Verde', 40, '#2f8a57'], ['arancio', 'Arancio', 50, '#e8661b'], ['rosa', 'Rosa', 60, '#ee7fb0'], ['notte', 'Blu notte', 60, '#17294f'], ['nero', 'Nero', 80, '#15171a'], ['oro', 'Oro', 250, '#d9a52b']];
const REPARTI = {
  col: ['Colore', TINTE],
  ade: ['Adesivi', [['base', 'Nessuno', 0], ['strisce', 'Strisce', 80], ['numero', 'Numero', 90], ['cuore', 'Cuore di mamma', 90], ['fiamme', 'Fiamme', 150]]],
  tet: ['Tetto', [['base', 'Niente', 0], ['pizza', 'Insegna pizza', 100], ['alettone', 'Alettone', 160], ['corona', 'Corona', 300]]],
  mot: ['Motore', [[0, 'Di serie', 0], [1, 'Messo a punto', 120], [2, 'Sportivo', 280], [3, 'Esagerato', 500]]],
  mag: ['Maglia', [['base', 'Originale', 0], ['m-bianca', 'Bianca', 40, '#e9ebee'], ['m-nera', 'Nera', 40, '#1c1e22'], ['m-celeste', 'Celeste', 50, '#7cc4ee'], ['m-verde', 'Verde', 40, '#2f7a52'], ['m-rosa', 'Rosa', 50, '#e889b4'], ['m-roma', 'Righe giallorosse', 120, '#8e1626', '#f0b51d'], ['m-lazio', 'Righe biancocelesti', 120, '#7cc4ee', '#f4f8fb'], ['m-oro', 'Oro', 250, '#d9a52b']]],
  pan: ['Pantaloni', [['base', 'Originali', 0], ['p-jeans', 'Jeans', 40, '#33507d'], ['p-neri', 'Neri', 40, '#1a1b1f'], ['p-beige', 'Beige', 40, '#b79f78'], ['p-rossi', 'Rossi', 50, '#8e1626'], ['p-bianchi', 'Bianchi', 50, '#e4e6e9']]],
  ext: ['Extra', [['base', 'Niente', 0], ['e-occhiali', 'Occhiali da sole', 90], ['e-catena', 'Catena d\'oro', 180]]],
};
const VUOTO = () => ({ col: 'base', ade: 'base', tet: 'base', mot: 0, mag: 'base', pan: 'base', ext: 'base' });

export function creaGarage(x) {
  const { sv, sc, D, rub, gren, celestina, violetta, S, avviso, buio, salva } = x, CHI = { r: { u: rub, a: celestina, dati: D.rubino, base: () => '#8fd0f2' }, g: { u: gren, a: violetta, dati: D.gren, base: () => '#7a3fe0' } };
  if (!sv.ga?.r || !sv.ga?.g) { sv.ga = { r: VUOTO(), g: VUOTO(), ha: [] }; if (sv.premio) { sv.ga.ha.push('rosso'); sv.ga.r.col = 'rosso'; } }
  const ha = (rep, id, k) => id === 'base' || id === 0 || (rep === 'mot' ? id <= sv.ga[k].motMax || 0 : sv.ga.ha.includes(id)), voce = (rep, id) => REPARTI[rep][1].find(v => v[0] === id) || REPARTI[rep][1][0];

  // ---------- adesivi: disegni proiettati sulla carrozzeria ----------
  // ogni auto ha la sua forma: gli adesivi si proiettano su quella giusta
  const DA = { r: D.ch, g: D.te }, forma = (k, zone) => { const m = new THREE.Mesh(geoDaParti(DA[k].parts.filter(p => zone.includes(p.n)))); m.material.side = THREE.DoubleSide; m.updateMatrixWorld(true); return m; }, corpo = k => una('corpo' + k, () => forma(k, ['vernice', 'pannello'])), tutto = k => una('tutto' + k, () => forma(k, ['vernice', 'vetri', 'lucido', 'pannello']));
  const raggio = new THREE.Raycaster(), alto = (k, px, z) => { raggio.set(new THREE.Vector3(px, 4, z), new THREE.Vector3(0, -1, 0)); return raggio.intersectObject(tutto(k))[0]?.point.y ?? 1.45; };
  const foglio = t => new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .45, metalness: .1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const memo = {}, una = (k, f) => memo[k] ||= f(), lato = (k, s, l, h, y, z) => una(`l${k}${s}${l}${h}${y}${z}`, () => new DecalGeometry(corpo(k), new THREE.Vector3(s * (DA[k].W / 2 - .03), y, z), new THREE.Euler(0, s * Math.PI / 2, 0), new THREE.Vector3(l, h, .5))), sopra = (k, l, z, lz) => una(`s${k}${l}${z}${lz}`, () => new DecalGeometry(corpo(k), new THREE.Vector3(0, 1.28, z), new THREE.Euler(-Math.PI / 2, 0, 0), new THREE.Vector3(l, lz, 1.1)));
  const testo = (g, t, px, y, c, s, max) => { g.fillStyle = c; g.font = `900 ${s}px "Barlow Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, px, y, max); };
  const cuore = (g, cx, cy, s) => { g.beginPath(); g.moveTo(cx, cy + s * .9); g.bezierCurveTo(cx - s * 1.5, cy - s * .1, cx - s * .8, cy - s * 1.1, cx, cy - s * .35); g.bezierCurveTo(cx + s * .8, cy - s * 1.1, cx + s * 1.5, cy - s * .1, cx, cy + s * .9); g.fill(); };
  const T = (k, w, h, f) => una('t' + k, () => foglio(tela(w, h, f, { clamp: 1 })));
  const ADESIVI = {
    strisce: k => [[sopra(k, .62, 0, DA[k].L + .1), T('strisce', 64, 64, (g, w, h) => { g.fillStyle = '#f7f9fb'; g.fillRect(4, 0, 23, h); g.fillRect(37, 0, 23, h); })]],
    numero: k => { const m = T('numero' + k, 256, 256, (g, w) => { g.fillStyle = '#f7f9fb'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#16181b'; g.stroke(); testo(g, k === 'r' ? '10' : '50', 128, 138, '#16181b', 178); }); return [[lato(k, 1, .58, .58, .62, -.1), m], [lato(k, -1, .58, .58, .62, -.1), m]]; },
    cuore: k => { const m = T('cuore', 512, 256, (g, w, h) => { g.fillStyle = '#e0263c'; cuore(g, 112, 128, 74); testo(g, 'W LA', 352, 80, '#ffffff', 92, 200); testo(g, 'MAMMA', 352, 172, '#ffffff', 100, 270); }); return [[lato(k, 1, 1.15, .52, .63, -.1), m], [lato(k, -1, 1.15, .52, .63, -.1), m]]; },
    fiamme: k => { const f = s => T('fiamme' + s, 512, 192, (g, w, h) => { if (s < 0) { g.translate(w, 0); g.scale(-1, 1); } for (const [c, k] of [['#e8391b', 1], ['#ff8a1c', .76], ['#ffd23f', .5]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h * (.5 - .46 * k)); for (const [a, b] of [[.62, .1], [.38, .3], [.98, .42], [.45, .58], [.78, .74], [.3, .9]]) { g.quadraticCurveTo(w * a * k * .5, h * (.5 + (b - .5) * k) - 16 * k, w * a * k, h * (.5 + (b - .5) * k)); g.quadraticCurveTo(w * a * k * .55, h * (.5 + (b - .5) * k) + 12 * k, w * a * k * .42, h * (.5 + (b - .5) * k) + 18 * k); } g.lineTo(0, h * (.5 + .46 * k)); g.fill(); } }); return [[lato(k, 1, 2.5, .62, .6, .28), f(1)], [lato(k, -1, 2.5, .62, .6, .28), f(-1)]]; },
  };
  const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .15 }), oro = new THREE.MeshStandardMaterial({ color: 0xffc53d, roughness: .25, metalness: .85, side: THREE.DoubleSide });
  const TETTO = {
    pizza(k) { const G = new THREE.Group(), y = alto(k, 0, -.25), s = tela(512, 200, (g, w, h) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); g.lineWidth = 18; g.strokeStyle = '#b3202c'; g.strokeRect(9, 9, w - 18, h - 18); testo(g, 'PIZZA', w / 2, h / 2 + 8, '#b3202c', 160); }, { clamp: 1 }), q = new THREE.Mesh(new THREE.BoxGeometry(.82, .32, .16), [0, 1, 2, 3, 4, 5].map(i => i > 3 ? new THREE.MeshStandardMaterial({ map: s, emissive: 0xffffff, emissiveMap: s, emissiveIntensity: .45, roughness: .5 }) : new THREE.MeshStandardMaterial({ color: 0xb3202c, roughness: .5 }))); q.position.set(0, y + .22, -.25); const p = new THREE.Mesh(new THREE.BoxGeometry(.5, .1, .1), vcol('#22252a')); p.position.set(0, y + .03, -.25); G.add(q, p); return G; },
    alettone(k) { const z = k === 'r' ? -1.3 : -1.9, y = alto(k, 0, z) - (k === 'r' ? .09 : .03), b = (w, h, d, px, py, pz, c) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(px, py, pz); return colora(g, c); }, m = new THREE.Mesh(unisci([b(1.34, .035, .3, 0, y + .27, z - .06, '#17191d'), b(.035, .16, .34, .67, y + .25, z - .06, '#b3202c'), b(.035, .16, .34, -.67, y + .25, z - .06, '#b3202c'), b(.05, .3, .1, .4, y + .12, z, '#17191d'), b(.05, .3, .1, -.4, y + .12, z, '#17191d')]), vc); return new THREE.Group().add(m); },
    corona(k) { const y = alto(k, 0, -.2), n = 48, P = [], I = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, h = .2 + .17 * Math.abs(((i / n * 6) % 1) - .5) * 2; P.push(Math.sin(a) * .3, 0, Math.cos(a) * .3, Math.sin(a) * .35, h, Math.cos(a) * .35); if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const G = new THREE.Group(), m = new THREE.Mesh(g, oro); G.add(m); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8), i % 2 ? vcol('#b3202c') : vcol('#5fb6ea')), a = i / 6 * Math.PI * 2; s.position.set(Math.sin(a) * .355, .38, Math.cos(a) * .355); G.add(s); } G.position.set(0, y - .02, -.2); G.rotation.x = -.05; return new THREE.Group().add(G); },
  };
  function vcol(c) { return una('c' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: .4, metalness: .2 })); }
  const EXTRA = {
    'e-occhiali'(k) { const G = new THREE.Group(), n = vcol('#0c0d10'), oc = CHI[k].u.o.lidL.position; G.position.set(0, oc.y - .125 - .002, oc.z - .128 + .027); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.063, .041, .012), n); l.position.set(s * .037, .125, .128); l.rotation.y = s * .16; const a = new THREE.Mesh(new THREE.BoxGeometry(.007, .009, .13), n); a.position.set(s * .073, .131, .062); a.rotation.y = s * .1; G.add(l, a); } const p = new THREE.Mesh(new THREE.BoxGeometry(.022, .008, .01), n); p.position.set(0, .134, .131); G.add(p); return ['head', G]; },
    'e-catena'(k) { // appoggiata alla maglia: raggi contro il corpo vero, che nei due e' molto diverso
      const G = new THREE.Group(), c = new THREE.Mesh(CHI[k].u.m.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), tocca = (o, d, r) => { raggio.set(new THREE.Vector3(...o), new THREE.Vector3(...d)); return raggio.intersectObject(c)[0]?.point ?? r; }, P = [], n = 14; let f;
      for (let i = 0; i <= n; i++) { const t = i / n * Math.PI, X = -.1 * Math.cos(t), Y = 1.47 - .19 * Math.sin(t) ** .8, q = tocca([X, Y, 1], [0, 0, -1], new THREE.Vector3(X, Y, .1)); P.push(new THREE.Vector3(X, Y - 1.2, Math.max(q.z, i ? -1 : 0) + .009)); if (i === n / 2) f = P[i]; }
      for (const X of [.085, 0, -.085]) P.push(new THREE.Vector3(X, 1.5 - 1.2, X ? -.02 : -.075)); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 72, .0085, 7, true), oro), d = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .012, 24), oro); d.rotation.x = Math.PI / 2 - .15; d.position.set(0, f.y - .034, tocca([0, f.y + 1.166, 1], [0, 0, -1], f).z + .012); G.add(m, d); return ['chest', G]; },
  };

  // ---------- chi guida, seduto al suo posto, e le luci di stop ----------
  // una copia ferma del personaggio in posa da guida: un solo disegno, e i vestiti restano quelli scelti
  function autista(k) {
    const { u } = CHI[k], d = DA[k], O = u.o, prima = {}, hy = O.hips.position.y; for (const n in O) { prima[n] = O[n].rotation.clone(); O[n].rotation.set(0, 0, 0); }
    const z = (n, a, b = 0, c = 0) => O[n].rotation.set(a, b, c); for (const s of 'LR') { const q = s === 'L' ? 1 : -1; z('thigh' + s, -1.30, q * .13); z('shin' + s, .95); z('foot' + s, -.1); z('uarm' + s, -.72, 0, q * .06); z('farm' + s, -.62, 0, -q * .16); } z('spine', -.24); z('head', .22);
    const m = u.m, S = m.skeleton, g0 = m.geometry, G = u.base, at = G.attributes, ix = (u.geoL[1] || G).index, P = at.position, N = at.normal, BI = at.skinIndex, BW = at.skinWeight; O.hips.updateWorldMatrix(true, true); S.update(); const inv = u.g.matrixWorld.clone().invert(), B = S.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(inv, new THREE.Matrix4().multiplyMatrices(b.matrixWorld, S.boneInverses[i]))), pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3), v = new THREE.Vector3(), a = new THREE.Vector3(), t = new THREE.Vector3(), fatto = new Uint8Array(P.count);
    for (let j = 0; j < ix.count; j++) { const i = ix.getX(j); if (fatto[i]) continue; fatto[i] = 1; for (const [A, o, dir] of [[P, pos, 0], [N, nor, 1]]) { v.fromBufferAttribute(A, i); a.set(0, 0, 0); for (let q = 0; q < 4; q++) { const w = BW.getComponent(i, q); if (!w) continue; t.copy(v); const M = B[BI.getComponent(i, q)]; if (dir) t.transformDirection(M); else t.applyMatrix4(M); a.addScaledVector(t, w); } if (dir) a.normalize(); a.toArray(o, i * 3); } }
    const an = new THREE.Vector3().setFromMatrixPosition(O.hips.matrixWorld).applyMatrix4(inv), g = new THREE.BufferGeometry(); for (const n of ['color', 'uv', 'aRM']) if (g0.attributes[n]) g.setAttribute(n, g0.attributes[n]); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
    for (const n in O) O[n].rotation.copy(prima[n]); O.hips.position.y = hy; const w = new THREE.Mesh(g, m.material), s = d.posto; w.frustumCulled = false; let cima = -9; for (let i = 0; i < P.count; i++) if (fatto[i]) cima = Math.max(cima, pos[i * 3 + 1]); /* il cappello resta sotto il tetto */ w.position.set(s[0] - an.x, Math.min(s[1] + .10 - an.y, d.H - .11 - cima), s[2] - .10 - an.z); w.visible = false; return w;
  }
  const stopM = new THREE.MeshBasicMaterial({ color: 0xff1c10, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), luci = k => { const m = new THREE.Mesh(geoDaParti(DA[k].parts.filter(p => p.n === 'stop')), stopM); m.visible = false; return m; };
  // la Tesla fuma dal cofano, piano da ferma e di piu' quando corre
  const NF = 16, fumo = (() => { const g = new THREE.BufferGeometry(), p = new Float32Array(NF * 3).fill(-99); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: tela(64, 64, (c, w) => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }, { clamp: 1 }), color: 0x85868c, size: .85, transparent: true, opacity: .75, depthWrite: false })); m.frustumCulled = false; sc.add(m); return { m, p, v: Array.from({ length: NF }, () => ({ t: 9, x: 0, y: 0, z: 0 })), i: 0, q: 0 }; })();
  function fuma(dt, cam) {
    const a = violetta, vic = a.f.on && a.f.P[a.i].elements[13] > -30 && cam.position.distanceToSquared(a) < 1600; fumo.m.visible = vic; if (!vic) return; fumo.q -= dt; if (fumo.q <= 0) { fumo.q = a === x.gio() || x.inGara() ? .09 : .3; const e = fumo.v[fumo.i++ % NF], s = Math.sin(a.r), c = Math.cos(a.r), l = -.35 + Math.random() * .1; e.t = 0; e.x = a.x + s * 1.55 + c * l; e.y = (a.y || 0) + .86; e.z = a.z + c * 1.55 - s * l; }
    fumo.v.forEach((e, i) => { e.t += dt; const via = e.t > 1.5; e.y += dt * .75; e.x += dt * .12; fumo.p[i * 3] = e.x; fumo.p[i * 3 + 1] = via ? -99 : e.y; fumo.p[i * 3 + 2] = e.z; }); fumo.m.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- vestire auto e persone ----------
  const su = { r: { ade: new THREE.Group(), tet: new THREE.Group(), ext: null }, g: { ade: new THREE.Group(), tet: new THREE.Group(), ext: null } }, gr = {}; for (const k of 'rg') { gr[k] = new THREE.Group(); gr[k].matrixAutoUpdate = false; su[k].chi = autista(k); su[k].stop = luci(k); gr[k].add(su[k].ade, su[k].tet, su[k].chi, su[k].stop); sc.add(gr[k]); }
  const orig = {}; for (const k of 'rg') orig[k] = CHI[k].u.m.geometry.attributes.color.array.slice();
  function tingi(k, zona, c1, c2) { const at = CHI[k].u.m.geometry.attributes, z = CHI[k].u.zone[zona]; if (!z) return; const o = orig[k], a = at.color.array, pos = at.position, [da, n] = z, C = [c1, c2].map(c => c && [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]); let m = 0; for (let i = da * 3; i < (da + n) * 3; i++) m += o[i]; m /= n;
    for (let i = da; i < da + n; i++) { if (!c1) { for (let j = 0; j < 3; j++) a[i * 3 + j] = o[i * 3 + j]; continue; } const l = clamp((o[i * 3] + o[i * 3 + 1] + o[i * 3 + 2]) / m, .55, 1.25), c = c2 && Math.floor(pos.getY(i) / .13) % 2 ? C[1] : C[0]; for (let j = 0; j < 3; j++) a[i * 3 + j] = Math.min(255, c[j] * l); } }
  const messo = {}; function metti(k, v) { // v: configurazione da mostrare
    const m = messo[k] ||= {}, q = CHI[k], s = su[k];
    if (m.col !== v.col) q.a.f.colore(q.a.i, voce('col', v.col)[3] || q.base());
    if (m.ade !== v.ade) { s.ade.clear(); for (const [g, mt] of ADESIVI[v.ade]?.(k) || []) { const d = new THREE.Mesh(g, mt); d.receiveShadow = true; s.ade.add(d); } }
    if (m.tet !== v.tet) { s.tet.clear(); if (TETTO[v.tet]) { const g = TETTO[v.tet](k); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); s.tet.add(g); } }
    if (m.mag !== v.mag || m.pan !== v.pan) { const a = voce('mag', v.mag), b = voce('pan', v.pan); tingi(k, 'maglia', a[3], a[4]); tingi(k, 'bordi', a[3] && (a[4] || a[3])); tingi(k, 'pantaloni', b[3]); q.u.m.geometry.attributes.color.needsUpdate = true; }
    if (m.ext !== v.ext) { s.ext?.removeFromParent(); s.ext = null; if (EXTRA[v.ext]) { const [osso, g] = EXTRA[v.ext](k); q.u.o[osso].add(g); s.ext = g; } }
    Object.assign(m, v);
  }
  metti('r', sv.ga.r); metti('g', sv.ga.g);

  // ---------- il pannello ----------
  let aperto = false, daMenu = false, chi = 'r', rep = 'col', prova = null, foto = null, gira = 0;
  const persona = () => ['mag', 'pan', 'ext'].includes(rep), quale = () => prova ?? sv.ga[chi][rep], euro = n => n.toLocaleString('it-IT') + ' €';
  function mostra() {
    $('#gasoldi').textContent = euro(sv.eur); for (const k of 'rg') { const b = $('#gab_' + k); b.classList.toggle('on', chi === k); b.setAttribute('aria-pressed', chi === k); }
    $('#garep').replaceChildren(...Object.entries(REPARTI).map(([k, [n]]) => { const b = document.createElement('button'); b.textContent = n; b.className = k === rep ? 'on' : ''; b.setAttribute('aria-pressed', k === rep); b.onclick = () => { S.clic(); rep = k; prova = null; metti(chi, sv.ga[chi]); mostra(); }; return b; })); $('#garep .on').scrollIntoView({ block: 'nearest', inline: 'center' });
    $('#galis').replaceChildren(...REPARTI[rep][1].map(([id, n, p, c1, c2]) => { const b = document.createElement('button'), t = document.createElement('span'), s = document.createElement('small'), mio = ha(rep, id, chi), uso = sv.ga[chi][rep] === id; const c = rep === 'col' && id === 'base' ? CHI[chi].base() : c1; if (c) { const i = document.createElement('i'); i.style.background = c2 ? `repeating-linear-gradient(${c} 0 7px,${c2} 7px 14px)` : c; b.append(i); } t.textContent = n; s.textContent = uso ? 'In uso' : mio ? 'Tuo' : euro(p); s.className = uso ? 'u' : mio ? '' : p > sv.eur ? 'no' : 'p'; b.append(t, s); b.className = quale() === id ? 'on' : ''; b.onclick = () => tocca(id); return b; }));
    const id = quale(), mio = ha(rep, id, chi), p = voce(rep, id)[2], v = $('#gacom'), motore = rep === 'mot' && !mio && id > (sv.ga[chi].motMax || 0) + 1; v.hidden = mio; v.disabled = motore || p > sv.eur; v.textContent = motore ? 'Prima il livello precedente' : p > sv.eur ? `Ti mancano ${euro(p - sv.eur)}` : `Compra, ${euro(p)}`;
  }
  function tocca(id) { S.clic(); if (ha(rep, id, chi)) { sv.ga[chi][rep] = id; prova = null; salva(); metti(chi, sv.ga[chi]); } else { prova = id; metti(chi, { ...sv.ga[chi], [rep]: id }); } mostra(); }
  $('#gacom').onclick = () => { const id = prova, p = id === null ? 0 : voce(rep, id)[2]; if (id === null || ha(rep, id, chi) || p > sv.eur) return; x.guadagna(-p); if (rep === 'mot') sv.ga[chi].motMax = id; else sv.ga.ha.push(id); sv.ga[chi][rep] = id; prova = null; salva(); S.vinci(); metti(chi, sv.ga[chi]); mostra(); };
  for (const k of 'rg') $('#gab_' + k).onclick = () => { if (k === chi) return; S.clic(); prova = null; metti(chi, sv.ga[chi]); chi = k; posa(); mostra(); };
  function posa() { const q = CHI[chi], o = CHI[chi === 'r' ? 'g' : 'r']; x.diventa(q.u); o.u.g.visible = false; Object.assign(o.a, { x: 40, z: 300 }); x.disegna(o.a, -60); Object.assign(q.a, { x: POSTO.x, y: 0, z: POSTO.z, r: Math.PI / 2 - .35, v: 0, st: .3, bec: 0, rol: 0 }); x.disegna(q.a); q.u.pos.set(POSTO.x + 2.9, 0, POSTO.z + .5); q.u.dir = .15; q.u.modo = 'fermo'; q.u.vel = 0; q.u.g.visible = true; }
  async function apri(menu) {
    if (aperto) return; aperto = true; daMenu = !!menu; foto = x.istante(); x.ferma(1); chi = x.io() === gren || menu && sv.chi === 'gren' ? 'g' : 'r'; rep = 'col'; prova = null;
    await buio(() => { if (menu) x.menu(false); x.senzaTraffico(); x.vai('citta', POSTO.x, 156, 0); posa(); x.cinema('garage'); gira = 0; document.body.classList.add('scelta'); $('#gar').hidden = false; mostra(); });
  }
  $('#gaesc').onclick = async () => { if (!aperto || !foto) return; const f = foto; foto = null; S.clic(); prova = null; for (const k of 'rg') metti(k, sv.ga[k]); await buio(() => { $('#gar').hidden = true; document.body.classList.remove('scelta'); x.cinema(null); x.torna(f); if (daMenu) x.menu(true); aperto = false; }); x.ferma(-1); };

  return {
    get on() { return aperto; }, apri, REPARTI, metti,
    motore: a => sv.ga[a === violetta ? 'g' : 'r'].mot || 0,
    premio() { if (!sv.ga.ha.includes('rosso')) sv.ga.ha.push('rosso'); sv.ga.r.col = 'rosso'; metti('r', sv.ga.r); },
    passo(dt, cam) { gira += dt; if (aperto && foto && !persona()) { const a = CHI[chi].a; a.r += dt * .45; x.disegna(a); } for (const k of 'rg') { const a = CHI[k].a, g = gr[k], M = a.f.P[a.i]; g.matrix.copy(M); g.matrixWorldNeedsUpdate = true; g.visible = a.f.on && M.elements[13] > -30 && cam.position.distanceToSquared(a) < 12000; su[k].chi.visible = g.visible && (x.gio() === a || x.inGara()) && cam.position.distanceToSquared(a) < 500; su[k].stop.visible = !!a.fren; } fuma(dt, cam); },
    camera(pos, mira, stretto) { const pers = persona(), a = Math.sin(gira * .35) * (pers ? .5 : .2) + (pers ? .15 : -.05), d = pers ? (stretto ? 4.1 : 3.1) : stretto ? 6.8 : 5.6, X = POSTO.x + (pers ? 2.9 : 0), Z = POSTO.z + (pers ? .5 : 0), giu = stretto ? (pers ? 1.3 : 1.5) : 0, l = stretto ? 0 : pers ? 1.05 : 1.95; mira.set(X - Math.cos(a) * l, (pers ? 1.02 : .7) - giu, Z + Math.sin(a) * l); pos.set(mira.x + Math.sin(a) * d, (pers ? 1.35 : 1.75) - (stretto ? giu * .35 : 0), mira.z + Math.cos(a) * d); },
  };
}

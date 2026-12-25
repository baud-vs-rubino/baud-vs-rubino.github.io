// La gara: Rubino su Celestina contro GrenBaud sulla Tesla scassata, un giro o due per le strade di Roma.
// Il percorso e' una linea campionata ogni metro. "u" e' la strada fatta lungo la linea, in metri, giri compresi.
import { THREE, TOUCH, clamp, lerp, angDiff, pick, tela } from './base.js';

const $ = s => document.querySelector(s);
const VIA = { x: -20, z: 160 }, RAGGIO = 12;
const PISTE = { c: ['Colosseo', [[80, 160], [80, 80], [160, 80], [160, -80], [0, -80], [0, 0], [-80, 0], [-80, 80], [-160, 80], [-160, 160]]], p: ['Corta', [[80, 160], [80, 80], [-80, 80], [-80, 160]]], a: ['Anulare', [[240, 160], [240, -240], [-240, -240], [-240, 160]]] };
const V_DRITTO = 17, V_CURVA = 12.4, FRENATA = 9, TRAFFICO = 5, FRECCE = 8, OGNI = 10;
const tempo = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;

function percorso(NODI) {
  const X = [], Z = []; let ax = VIA.x, az = VIA.z; const dritto = (bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l)); for (let i = 0; i < n; i++) { X.push(ax + (bx - ax) * i / n); Z.push(az + (bz - az) * i / n); } ax = bx; az = bz; };
  NODI.forEach(([x, z], i) => { const [px, pz] = i ? NODI[i - 1] : [VIA.x, VIA.z], [nx, nz] = NODI[i + 1] || [VIA.x, VIA.z], a = [Math.sign(x - px), Math.sign(z - pz)], b = [Math.sign(nx - x), Math.sign(nz - z)]; dritto(x - a[0] * RAGGIO, z - a[1] * RAGGIO);
    const cx = x - a[0] * RAGGIO + b[0] * RAGGIO, cz = z - a[1] * RAGGIO + b[1] * RAGGIO, n = 19; for (let k = 0; k < n; k++) { const q = k / n * Math.PI / 2; X.push(cx - b[0] * RAGGIO * Math.cos(q) + a[0] * RAGGIO * Math.sin(q)); Z.push(cz - b[1] * RAGGIO * Math.cos(q) + a[1] * RAGGIO * Math.sin(q)); } ax = x + b[0] * RAGGIO; az = z + b[1] * RAGGIO; });
  dritto(VIA.x, VIA.z); const L = X.length, T = X.map((x, i) => Math.atan2(X[(i + 1) % L] - X[(i + L - 1) % L], Z[(i + 1) % L] - Z[(i + L - 1) % L])), V = T.map((t, i) => Math.abs(angDiff(T[(i + L - 2) % L], T[(i + 2) % L])) > .12 ? V_CURVA : V_DRITTO);
  for (let g = 0; g < 2; g++) for (let i = L - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[(i + 1) % L] ** 2 + 2 * FRENATA)); // frena in tempo per la curva
  const in$ = u => { u = ((u % L) + L) % L; const i = Math.floor(u), k = u - i, j = (i + 1) % L; return { x: lerp(X[i], X[j], k), z: lerp(Z[i], Z[j], k), t: T[i] + angDiff(T[i], T[j]) * k, v: V[i] }; };
  return { X, Z, L, in$ };
}

export function creaGara(x) {
  const { sv, sc, citta, rub, gren, auto, S, avviso, scrivi, dici, parla, buio, salva } = x, PERC = {};
  let NODI = PISTE.c[1], C = PERC.c = percorso(NODI), L = C.L, st = null, prima = null, tolte = [], scelta = { chi: 'rubino', giri: 1, pista: 'c' }, daMenu = false, aperto = false;
  const di = u => u === rub ? 'Rubino' : 'GrenBaud', autoDi = u => u === rub ? x.celestina : x.violetta;

  // ---------- arco di partenza e frecce per terra ----------
  const G = new THREE.Group(); { const t = tela(1024, 128, (g, w, h) => { g.fillStyle = '#0b1826'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#111'; g.fillRect(i * 32, j * 32, 32, 32); g.fillRect(w - 192 + i * 32, j * 32, 32, 32); } g.fillStyle = '#fff'; g.font = '900 92px "Barlow Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PARTENZA', w / 2, h / 2 + 5, 600); }, { clamp: 1 });
    const ferro = new THREE.MeshStandardMaterial({ color: 0xd9dfe4, roughness: .45, metalness: .5 }); for (const z of [153.6, 166.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, 6.3, 12), ferro); p.position.set(VIA.x, 3.2, z); p.castShadow = true; G.add(p); citta.agg([VIA.x, z, .2]); }
    const tr = new THREE.Mesh(new THREE.BoxGeometry(.14, 1.5, 12.8), ferro); tr.position.set(VIA.x, 5.6, 160); tr.castShadow = true; G.add(tr); for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 1.36), new THREE.MeshStandardMaterial({ map: t, roughness: .7, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .25 })); q.position.set(VIA.x + s * .08, 5.6, 160); q.rotation.y = s * Math.PI / 2; G.add(q); }
    const riga = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 11.6), new THREE.MeshStandardMaterial({ map: tela(32, 232, (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 29; j++) { g.fillStyle = (i + j) % 2 ? '#f2f2f2' : '#16181b'; g.fillRect(i * 8, j * 8, 8, 8); } }), roughness: .9 })); riga.rotation.x = -Math.PI / 2; riga.position.set(VIA.x, .035, 160); riga.receiveShadow = true; G.add(riga); G.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); citta.G.add(G); }
  const sf = new THREE.Shape(); [[-1.5, -2.2], [0, .6], [1.5, -2.2], [1.5, -.3], [0, 2.5], [-1.5, -.3]].forEach(([a, b], i) => i ? sf.lineTo(a, b) : sf.moveTo(a, b)); const gf = new THREE.ShapeGeometry(sf); gf.rotateX(-Math.PI / 2); gf.rotateY(Math.PI); // punta verso +z
  const frecce = new THREE.InstancedMesh(gf, new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }), FRECCE); frecce.frustumCulled = false; frecce.visible = false; citta.G.add(frecce); const O = new THREE.Object3D();
  // cartello luminoso oltre l'incrocio, dove si gira
  const trovaCurve = () => NODI.map(([X, Z], i) => { const [px, pz] = i ? NODI[i - 1] : [VIA.x, VIA.z], [nx, nz] = NODI[i + 1] || [VIA.x, VIA.z], a = [Math.sign(X - px), Math.sign(Z - pz)], b = [Math.sign(nx - X), Math.sign(nz - Z)]; let u = 0, m = 1e9; for (let k = 0; k < L; k++) { const d = Math.hypot(C.X[k] - X, C.Z[k] - Z); if (d < m) { m = d; u = k; } } return { x: X + a[0] * 11, z: Z + a[1] * 11, r: Math.atan2(-a[0], -a[1]), des: b[0] * -a[1] + b[1] * a[0] > 0, u }; });
  let curve = trovaCurve(); function pista(k) { if (st && st.fase !== 'posa') return; scelta.pista = k; NODI = PISTE[k][1]; C = PERC[k] ||= percorso(NODI); L = C.L; curve = trovaCurve(); cartU = null; }
  const segnale = s => tela(512, 160, (g, w, h) => { g.fillStyle = '#0b1826e6'; g.beginPath(); g.roundRect(0, 0, w, h, 26); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 26; g.lineJoin = g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const c = w / 2 + (i - 1) * 130; g.beginPath(); g.moveTo(c - 26 * s, 36); g.lineTo(c + 26 * s, h / 2); g.lineTo(c - 26 * s, h - 36); g.stroke(); } }, { clamp: 1 }), sD = segnale(1), sS = segnale(-1);
  const cart = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 2.3), new THREE.MeshBasicMaterial({ map: sD, transparent: true, toneMapped: false, fog: false })); cart.visible = false; citta.G.add(cart); let cartU = null;
  function cartello() { const u = ((st.io.u % L) + L) % L, c = curve.find(q => q.u > u - 6), ok = st.io.u < st.tot && !!c; cart.visible = ok && st.fase !== 'fine'; if (!ok || cartU === c) return; cartU = c; cart.position.set(c.x, 2.9, c.z); cart.rotation.y = c.r; cart.material.map = c.des ? sD : sS; }
  function segna() { const da = Math.ceil((st.io.u + 7) / OGNI) * OGNI; for (let i = 0; i < FRECCE; i++) { const u = da + i * OGNI, p = C.in$(u), k = u > st.tot + 4 ? 0 : clamp((st.io.u + 7 + FRECCE * OGNI - u) / 16, .01, 1); O.position.set(p.x, .05, p.z); O.rotation.y = p.t; O.scale.setScalar(k || 1e-4); O.updateMatrix(); frecce.setMatrixAt(i, O.matrix); } frecce.instanceMatrix.needsUpdate = true; cartello(); }

  // ---------- pannello: scelta del pilota e risultato ----------
  function pannello(tit, tx, fine) {
    aperto = true; document.body.classList.add('scelta'); $('#gpt').textContent = tit; $('#gpx').textContent = tx; for (const k of ['rubino', 'gren']) { const b = $('#gp' + k[0]), c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(x.ritr[k], 0, 0); b.replaceChildren(c, k === 'rubino' ? 'Rubino' : 'GrenBaud', Object.assign(document.createElement('small'), { textContent: k === 'rubino' ? 'Celestina' : 'Tesla scassata' })); }
    $('#gpv').textContent = fine ? 'Rivincita' : 'Via'; $('#gpi').textContent = fine ? 'Fine' : 'Indietro'; mostraScelta(); $('#gp').hidden = false;
  }
  const primato = v => { const k = scelta.pista, g = scelta.giri; if (k === 'c') return v ? sv['gb' + g] = v : sv['gb' + g]; sv.gbp ||= {}; return v ? sv.gbp[k + g] = v : sv.gbp[k + g] || 0; };
  function mostraScelta() { for (const k of ['rubino', 'gren']) { const b = $('#gp' + k[0]); b.classList.toggle('on', scelta.chi === k); b.setAttribute('aria-pressed', scelta.chi === k); } for (const n of [1, 2]) { const b = $('#gg' + n); b.classList.toggle('on', scelta.giri === n); b.setAttribute('aria-pressed', scelta.giri === n); } $('#gpis').replaceChildren(...Object.entries(PISTE).map(([k, [n]]) => { const b = document.createElement('button'); b.className = 'b2' + (scelta.pista === k ? ' on' : ''); b.id = 'pi_' + k; b.textContent = n; b.setAttribute('aria-pressed', scelta.pista === k); b.onclick = () => { S.clic(); pista(k); mostraScelta(); }; return b; })); const r = primato(); $('#gpb').textContent = `${r ? `Record: ${tempo(r)}. ` : ''}Vittorie: Rubino ${sv.gvr}, GrenBaud ${sv.gvg}.`; }
  $('#gpr').onclick = () => { scelta.chi = 'rubino'; S.clic(); mostraScelta(); }; $('#gpg').onclick = () => { scelta.chi = 'gren'; S.clic(); mostraScelta(); }; for (const n of [1, 2]) $('#gg' + n).onclick = () => { scelta.giri = n; S.clic(); mostraScelta(); };
  $('#gpv').onclick = () => { if (!aperto) return; aperto = false; S.ok(); $('#gp').hidden = true; document.body.classList.remove('scelta'); parti(); }; $('#gpi').onclick = () => { if (!aperto) return; aperto = false; S.clic(); $('#gp').hidden = true; document.body.classList.remove('scelta'); if (prima) chiudi(); else { x.ferma(-1); if (daMenu) x.menu(true); } };
  function apri(menu) { if (aperto || st) return; daMenu = !!menu; if (menu) x.menu(false); x.ferma(1); scelta.chi = !menu && x.io() === gren ? 'gren' : 'rubino'; pannello('Rubino contro GrenBaud', '', false); }

  // ---------- partenza ----------
  const foto = u => ({ x: u.pos.x, y: u.pos.y, z: u.pos.z, dir: u.dir, modo: u.modo, v: u.g.visible });
  async function parti() { // qui il gioco e' gia' fermo (x.ferma)
    pista(scelta.pista); if (!prima) prima = { io: x.io(), chi: sv.chi, luogo: x.luogo(), r: foto(rub), g: foto(gren), c: { ...x.celestina }, v: { ...x.violetta } };
    await buio(() => {
      rimetti(); const io = scelta.chi === 'rubino' ? rub : gren, ri = io === rub ? gren : rub; x.diventa(io); x.vai('citta', VIA.x, VIA.z, 0); rub.g.visible = gren.g.visible = false; rub.modo = gren.modo = 'fermo';
      const inizio = C.in$(L - 7), posa = (u, o) => { const a = autoDi(u); Object.assign(a, { x: inizio.x, z: inizio.z + o, y: 0, r: Math.PI / 2, v: 0, st: 0, bec: 0, rol: 0 }); disegna(a); return a; };
      // meno traffico, e lontano dalla partenza
      const lon = [...auto].sort((a, b) => Math.hypot(b.x - VIA.x, b.z - VIA.z) - Math.hypot(a.x - VIA.x, a.z - VIA.z)); tolte = lon.slice(TRAFFICO); for (const c of tolte) { auto.splice(auto.indexOf(c), 1); nascondi(c); }
      st = { fase: 'conto', t: 0, conto: 0, detto: 9, giri: scelta.giri, tot: L * scelta.giri, chi: io, contro: ri, io: { u: -7, a: posa(io, -1.9), fine: 0 }, ri: { u: -7, a: posa(ri, 1.9), off: 1.9, v: 0, fine: 0, rea: .2 + Math.random() * .3 }, fuori: 0, fermo: 0, primo: null, giro: 1, testa: 0, mt: 0 };
      x.sali(); x.guarda(Math.PI / 2 + Math.PI + 2.2, .3); document.body.classList.add('gara'); $('#pro').hidden = false; $('#abb').hidden = false; frecce.visible = true; segna(); hud();
    });
    if (st) scrivi([`${di(st.chi)} contro ${di(st.contro)}`, 'punto un euro su nessuno', 'mettete le cinture']);
  }
  const disegna = a => a.f.metti(a.i, a.x, a.y, a.z, a.r, a.rot, a.st, a.bec, a.rol), nascondi = c => c.f.metti(c.i, c.x, -60, c.z, c.r);
  function rimetti() { auto.push(...tolte); tolte = []; }

  // ---------- l'avversario ----------
  const LATI = [0, -1.5, 1.5, -3, 3];
  function guidaAltro(dt) {
    const r = st.ri, a = r.a, ost = []; for (const c of [...auto, st.io.a]) if (Math.hypot(c.x - a.x, c.z - a.z) < 40) ost.push(c);
    // sceglie la corsia guardando dove saranno gli altri quando ci arriva
    let best = 0, bc = 1e9; if (ost.length) for (const o of LATI) { let c = Math.abs(o - r.off) * .05 + Math.abs(o) * .03; for (let d = 4; d < 9 + r.v * 1.1; d += 3) { const p = C.in$(r.u + d), px = p.x - Math.cos(p.t) * o, pz = p.z + Math.sin(p.t) * o, k = Math.min(1.4, d / Math.max(4, r.v)); for (const q of ost) { const h = Math.hypot(q.x + Math.sin(q.r) * q.v * k - px, q.z + Math.cos(q.r) * q.v * k - pz); if (h < 2.5) c += (2.5 - h) * 12 / (d + 4); } } if (c < bc) { bc = c; best = o; } }
    const finito = r.u > st.tot, stacco = r.u - st.io.u, elastico = finito ? 1 : clamp(1 - stacco / 400, .86, 1.13); let vm = C.in$(r.u + 1).v * elastico * (1 + .04 * x.motore(st.io.a)); if (bc < 1e9 && bc > 1.6) vm = Math.min(vm, Math.max(4, vm * (1 - (bc - 1.6) * .3))); if (finito) { vm = Math.max(0, (st.tot + 46 - r.u) * .5); best = 3; }
    if (st.t < r.rea) vm = 0; r.v += r.v < vm ? Math.min(vm - r.v, (8.5 + x.motore(st.io.a) * .5) * (1 - r.v / 25) * dt) : Math.max(vm - r.v, -14 * dt); r.u += r.v * dt; r.off += clamp(best - r.off, -1, 1) * Math.min(1, dt * 2.2) * Math.min(1, r.v / 6);
    const p = C.in$(r.u), nx = p.x - Math.cos(p.t) * r.off, nz = p.z + Math.sin(p.t) * r.off, dx = nx - a.x, dz = nz - a.z, g = Math.hypot(dx, dz) > .02 ? angDiff(a.r, Math.atan2(dx, dz)) : 0, ac = (r.v - a.v) / Math.max(dt, .001);
    a.r += g * Math.min(1, dt * 14); a.x = nx; a.z = nz; a.y = 0; a.v = r.v; a.st += (clamp(g * 5, -.5, .5) - a.st) * Math.min(1, dt * 8); a.rot += r.v * dt / a.f.d.wr; a.bec += (clamp(-ac * .0035, -.04, .05) - a.bec) * Math.min(1, dt * 6); a.rol += (clamp(a.st * a.v * .012, -.05, .05) - a.rol) * Math.min(1, dt * 5); a.fren = ac < -2.5; disegna(a);
  }

  // ---------- il giocatore lungo il percorso ----------
  function segui(dt) {
    const q = st.io, a = q.a; let m = 1e9, mu = q.u; for (let u = q.u - 12; u <= q.u + 25; u++) { const p = C.in$(u), d = Math.hypot(p.x - a.x, p.z - a.z); if (d < m) { m = d; mu = u; } }
    const p = C.in$(mu); if (m < 9.5) { q.u = Math.max(-20, mu + clamp((a.x - p.x) * Math.sin(p.t) + (a.z - p.z) * Math.cos(p.t), -.5, .5)); st.fuori = 0; } else st.fuori += dt; const contro = Math.abs(angDiff(a.r, p.t)) > 2.1 && a.v > 3; st.contro$ = contro ? (st.contro$ || 0) + dt : 0;
    st.fermo = Math.abs(a.v) < 1 && st.t > 3 ? st.fermo + dt : 0; if (st.fuori > 1.5 && st.fuori - dt <= 1.5) avviso('Fuori percorso', 'Torna dove hai lasciato le frecce gialle.', 2.6); else if (st.contro$ > 1 && st.contro$ - dt <= 1) avviso('Contromano', 'Le frecce vanno dall\'altra parte.', 2.2);
  }
  function inStrada() { const a = st.io.a, p = C.in$(st.io.u); let o = 0; for (const k of [0, -1.8, 1.8, -3, 3]) { const X = p.x - Math.cos(p.t) * k, Z = p.z + Math.sin(p.t) * k; if (![...auto, st.ri.a].some(c => Math.hypot(c.x - X, c.z - Z) < 5)) { o = k; break; } } Object.assign(a, { x: p.x - Math.cos(p.t) * o, z: p.z + Math.sin(p.t) * o, r: p.t, v: 0, st: 0 }); st.fuori = st.fermo = 0; x.guarda(p.t + Math.PI, .2); S.ok(); }

  const VANTI = { Rubino: ['Celestina vola!', 'Ciao Gren, scrivimi quando arrivi.', 'Permesso!'], GrenBaud: ['Mettila nei preferiti questa targa.', 'Rubi, sei in sosta?', 'Ci vediamo al traguardo.'] };
  function hud() { const primo = st.io.fine || !st.ri.fine && st.io.u >= st.ri.u, d = Math.round(Math.abs(st.io.u - st.ri.u)); $('#mt').textContent = st.fase === 'conto' ? 'Alla partenza' : !d ? 'Testa a testa' : `${primo ? 'Primo' : 'Secondo'}, ${primo ? 'più' : 'meno'} ${d} m`; $('#ms').textContent = `${st.giri > 1 ? `Giro ${st.giro} di ${st.giri}. ` : ''}Tempo ${tempo(Math.max(0, st.t))}`; for (const [k, q] of [['r', rub], ['g', gren]]) $('#pro .' + k).style.left = clamp((st.chi === q ? st.io : st.ri).u / st.tot, 0, 1) * 100 + '%'; }

  function passo(dt) {
    if (!st) return; if (st.fase === 'conto') { const c = st.conto += dt, n = 3 - Math.floor((c - .7) / .8); x.guarda(Math.PI * 1.5 + 2.2 * Math.pow(1 - clamp(c / 2.7, 0, 1), 2), .2); disegna(st.ri.a); if (c > .7 && n < st.detto && n > 0) { st.detto = n; avviso(String(n), '', .8); S.nota(440, .16, 'square', .1); } if (n <= 0) { st.fase = 'corsa'; x.ferma(-1); avviso('Via!', TOUCH ? 'Segui le frecce gialle.' : 'Segui le frecce gialle. W accelera, spazio per girare stretto.', 2.4); S.nota(880, .5, 'square', .12); } return; }
    if (st.fase === 'fine') { guidaAltro(dt); return; } if (st.fase !== 'corsa') return;
    st.t += dt; guidaAltro(dt); segui(dt); segna(); const { io, ri } = st;
    if (!ri.fine && ri.u >= st.tot) { ri.fine = st.t; if (!io.fine) { avviso(`${di(st.contro)} è arrivato`, 'Finisci lo stesso: conta il tuo tempo.', 3); S.no(); } }
    const g = clamp(Math.floor(io.u / L) + 1, 1, st.giri); if (g > st.giro) { st.giro = g; avviso('Ultimo giro', tempo(st.t), 2.4); S.ok(); }
    st.testa -= dt; const s = io.u - ri.u; if (!ri.fine && st.t > 4 && Math.abs(s) > 5) { const p = s > 0; if (st.primo !== null && p !== st.primo && st.testa <= 0) { st.testa = 6; scrivi([pick(p ? ['SORPASSOOO', 'l\'ha bruciato', 'ciao ciao'] : ['no vabbè', 'dormi???', 'recupera!!'])]); if (!p) dici({ pos: ri.a }, pick(VANTI[di(st.contro)]), 2.4); S.nota(p ? 700 : 300, .15, 'triangle', .15); } st.primo = p; }
    st.mt -= dt; if (st.mt <= 0) { st.mt = .1; hud(); } if (io.u >= st.tot) { io.fine = st.t; arrivo(); }
  }

  // ---------- arrivo ----------
  const FINALI = { Rubino: [[['Rubino', 'Primo! Celestina, ti amo.', 'esulta'], ['GrenBaud', 'Avevo il freno a mano tirato.'], ['Rubino', 'Per tutta la gara?']], [['GrenBaud', 'Il traffico era tutto dalla mia parte.', 'dispera'], ['Rubino', 'Era lo stesso traffico.', 'esulta'], ['GrenBaud', 'Il mio era più lento.']], [['Rubino', 'Finalmente vinco qualcosa contro di te.', 'esulta'], ['GrenBaud', 'Goditela. La benzina però l\'ho messa io.'], ['Rubino', 'Cinquanta centesimi di benzina.']]],
    GrenBaud: [[['GrenBaud', 'La Tesla scassata non perdona.', 'esulta'], ['Rubino', 'Mi hai tagliato la strada!', 'dispera'], ['GrenBaud', 'Si chiama sorpasso, Rubi.']], [['Rubino', 'Mi sono fermato a salutare un romanista.'], ['GrenBaud', 'A sessanta all\'ora?', 'esulta'], ['Rubino', 'Era un saluto veloce.', 'dispera']], [['GrenBaud', 'Altra scommessa vinta.', 'esulta'], ['Rubino', 'Non avevamo scommesso niente!', 'dispera'], ['GrenBaud', 'Lo dici adesso. La chat ha già votato.']]] };
  async function arrivo() {
    st.fase = 'fine'; x.ferma(1); frecce.visible = cart.visible = false; hud(); const t = st.io.fine, vinto = !st.ri.fine, vince = vinto ? st.chi : st.contro, vec = primato(), rec = !vec || t < vec, stacco = vinto ? null : t - st.ri.fine; if (rec) primato(Math.round(t * 10) / 10); sv[vince === rub ? 'gvr' : 'gvg']++; salva(); const premio = (vinto ? 60 : 20) * (st.giri > 1 ? 1.8 : 1) * clamp(L / 1070, .6, 1.5) + (rec && vinto ? 25 : 0); x.guadagna(Math.round(premio));
    if (vinto) S.vinci(); else S.no(); avviso(vinto ? 'Hai vinto!' : 'Secondo', tempo(t), 2.4); scrivi(vince === rub ? ['RUBINOOO', 'Celestina patrimonio UNESCO', 'Gren esci dalla macchina'] : ['GREN TROPPO FORTE', 'Rubino multato per lentezza', 'rivincita subito']); await x.attesa(2.2); if (!st) return;
    await buio(() => { nascondiTraffico(); x.scendi(); x.vai('citta', -12.6, 159.4, 0); const p = (u, a, X) => { u.pos.set(X, 0, 159.4); u.dir = X < -12 ? .35 : -.35; u.vel = 0; u.modo = 'fermo'; u.g.visible = true; Object.assign(a, { x: X + (X < -12 ? -2.6 : 2.6), z: 156.6, r: X < -12 ? .5 : -.5, v: 0, st: 0, bec: 0, rol: 0 }); disegna(a); }; p(rub, x.celestina, -13.3); p(gren, x.violetta, -11.7); st.fase = 'posa'; document.body.classList.remove('gara'); $('#pro').hidden = true; x.guarda(.25, .1); x.titolo('Traguardo', `${di(vince)} ha vinto la gara.`); });
    await parla(pick(FINALI[di(vince)])); if (!prima) return; pannello(`Vince ${di(vince)}`, `Hai guadagnato ${Math.round(premio)} €. Il tuo tempo: ${tempo(t)}.${rec ? ' È il nuovo record!' : ''}${stacco ? ` Hai perso per ${stacco.toFixed(1).replace('.', ',')} secondi.` : ''}`, true);
  }
  function nascondiTraffico() { for (const c of auto.splice(0)) { tolte.push(c); nascondi(c); } }

  // rimette tutto com'era prima della gara: personaggi, auto, posto
  async function chiudi() {
    await buio(() => { const p = prima; prima = null; st = null; if (x.gio()) x.scendi(); rimetti(); frecce.visible = cart.visible = false; document.body.classList.remove('gara'); $('#pro').hidden = $('#abb').hidden = true; x.diventa(p.io); x.vai(p.luogo, p.r.x, p.r.z, 0); for (const [a, o] of [[x.celestina, p.c], [x.violetta, p.v]]) { Object.assign(a, o, { f: a.f, v: 0 }); disegna(a); } for (const [u, o] of [[rub, p.r], [gren, p.g]]) { u.pos.set(o.x, o.y, o.z); u.dir = o.dir; u.modo = o.modo; u.vel = 0; u.g.visible = o.v; } sv.chi = p.chi; salva(); x.guarda(p.io.dir + Math.PI, .2); x.aggHud(); if (daMenu) x.menu(true); });
    x.ferma(-1);
  }
  $('#abb').onclick = () => { if (!st || st.fase === 'fine' || st.fase === 'posa') return; x.riprendi(); if (st.fase !== 'conto') x.ferma(1); st.fase = 'stop'; chiudi(); };

  return {
    get C() { return C; }, apri, passo, stato: () => st, inStrada, get on() { return !!st || aperto; }, get corsa() { return !!st && st.fase !== 'posa'; },
    vicino: v => v(VIA.x, 153.2, 2.2), azione: () => st?.fase === 'corsa' && (st.fuori > 1.5 || st.fermo > 2) ? ['Rimettiti in strada', inStrada] : null,
    meta() { if (st?.fase !== 'corsa' || st.fuori < 1.5) return null; const p = C.in$(st.io.u + 4); return { x: p.x, z: p.z }; },
    mappa(g, X, Z, pt) { if (!st || st.fase === 'posa') { g.fillStyle = '#fff'; g.fillRect((VIA.x - X) * 2 - 8, (VIA.z - Z) * 2 - 8, 16, 16); g.fillStyle = '#111'; g.fillRect((VIA.x - X) * 2 - 8, (VIA.z - Z) * 2 - 8, 8, 8); g.fillRect((VIA.x - X) * 2, (VIA.z - Z) * 2, 8, 8); return; } g.strokeStyle = '#ffc933'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < L; i += 4) g.lineTo((C.X[i] - X) * 2, (C.Z[i] - Z) * 2); g.closePath(); g.stroke(); const a = st.ri.a; pt(a.x, a.z, st.contro === rub ? '#8ed0f3' : '#9a55ff', 11); },
  };
}

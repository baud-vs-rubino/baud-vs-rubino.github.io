// Capitolo 2: a cena arriva mamma. Spesa in citta', pizza da non rovinare, murale da pulire.
// x = quello che serve da gioco.js (funzioni e stato, vedi creaCapitolo2(...) in fondo a gioco.js)
import { THREE, TOUCH, clamp, lerp, pick, Umano } from './base.js';
import { PORTE } from './citta.js';
import { MURO, AQUILA } from './stanze.js';

const $ = s => document.querySelector(s);

// le tappe, in ordine. Il negoziante sta sulla porta
const TAPPE = [
  { k: 'ferramenta', chi: 'Sor Nello', titolo: 'Vai in ferramenta', testo: 'Serve qualcosa che tolga la vernice.' },
  { k: 'fiori', chi: 'Ines', titolo: 'Compra i fiori', testo: 'Per mamma. Basta che non siano celesti.' },
  { k: 'pizza', chi: 'Tonino', titolo: 'Ritira la pizza', testo: 'Una teglia rossa. Rossa.' },
  { k: 'rubino', titolo: 'Porta la pizza a casa', testo: 'Si raffredda, e ogni botta la rovina.' },
];
const DIALOGHI = [
  [['Rubino', 'Mi serve una cosa che toglie la vernice dai muri.'], ['Sor Nello', 'Che colore?'], ['Rubino', 'Celeste.', 'dispera'], ['Sor Nello', 'Fermo. Tu sei er laziale der video!'], ['Rubino', 'Sono romanista. È complicato.'], ['Sor Nello', 'Sverniciatore, rullo e manico lungo. Pe\' la vergogna nun c\'ho gnente.']],
  [['Rubino', 'Un mazzo di fiori per mia madre. Di qualsiasi colore.'], ['Ines', 'Ortensie. So\' rimaste solo celesti.'], ['Rubino', 'Mi va bene pure un cactus.'], ['Ines', 'Celeste pure quello. L\'avemo verniciato pe\' la partita.'], ['Rubino', 'Dammi le ortensie.', 'dispera']],
  [['Rubino', 'Una teglia rossa da portare via.'], ['Tonino', 'Rossa? Dopo quello che ho visto ieri?'], ['Rubino', 'Tonì, ti prego. Viene mia madre.'], ['Tonino', 'Ah, pe\' mamma è un\'altra storia. Scotta: corri, e nun pijà botte.']],
];
const DURATA_PIZZA = 130;          // secondi prima che sia gelata
const TEMPO_MURO = TOUCH ? 55 : 45; // secondi prima che arrivi mamma
const RULLO = .36;                 // raggio in metri
const GX = 64, GY = 22;            // griglia per misurare quanto e' pulito

export function creaCapitolo2(x) {
  const { sv, sc, cam, rub, io, npcDati, studio, S, parla, avviso, scrivi, buio, salva } = x;
  const persone = {};

  // ---------- negozianti e mamma ----------
  const D = npcDati, crea = (chi, tinte) => { if (tinte.capelli && chi.startsWith('uomo')) tinte.ciocche = tinte.capelli; const u = new Umano(D[chi], null, x.mat, tinte); u.g.visible = false; sc.add(u.g); return u; };
  persone['Sor Nello'] = crea('uomo2', { maglia: [.24, .36, .62], pantaloni: [.22, .26, .36] });
  persone.Ines = crea('donna', { maglia: [.42, .66, .36], pantaloni: [.4, .5, .65], ciocche: [.5, .4, .35] });
  persone.Tonino = crea('uomo', { maglia: [.97, .97, .95], pantaloni: [.3, .3, .33], capelli: [.16, .14, .14] });
  persone.Mamma = crea('donna2', { maglia: [.62, .3, .45], pantaloni: [.25, .24, .3], capelli: [2, 3, 4.4], ciocche: [1.8, 2.7, 3.8] });
  for (const t of TAPPE) if (t.chi) { const u = persone[t.chi], p = PORTE[t.k]; u.pos.set(p.x, .14, p.z); u.dir = 0; }

  // ---------- rullo ----------
  const rullo = new THREE.Group(), manico = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1, 8), new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: .7, roughness: .35 }));
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .5, 20), new THREE.MeshStandardMaterial({ color: 0xf0e2b8, roughness: 1 })); c.rotation.z = Math.PI / 2; rullo.add(c); }
  const spray = new THREE.Group(); { const mt = (c, r = .4) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), p = (g, m, y) => { const q = new THREE.Mesh(g, m); q.position.y = y; spray.add(q); }; p(new THREE.CylinderGeometry(.075, .075, .24, 18), mt(0x5fb6ea), 0); p(new THREE.CylinderGeometry(.04, .075, .04, 18), mt(0xc9ccd0), .14); p(new THREE.CylinderGeometry(.03, .03, .06, 12), mt(0xf4f8fb), .19); spray.position.z = .14; } rullo.add(spray);
  rullo.visible = manico.visible = false; sc.add(rullo, manico);

  // ---------- pizza ----------
  let caldo = 100, visto = -1;
  function mostraPizza() {
    const on = io() === rub && sv.passo === 6 && sv.sp === 3; $('#piz').hidden = !on; if (!on) return;
    const v = Math.ceil(caldo); if (v === visto) return; visto = v;
    $('#piz u').style.width = v + '%'; $('#piz em').textContent = v > 60 ? 'Pizza: bollente' : v > 25 ? 'Pizza: tiepida' : 'Pizza: quasi da buttare';
  }
  function pizzaPersa() {
    sv.sp = 2; salva(); x.aggHud(); mostraPizza(); S.no();
    avviso('Pizza rovinata', 'Torna da Tonino e fattene dare un\'altra.', 4.5); scrivi(['RIP teglia', 'quella è una pizza chiusa', 'mamma non deve sapere']);
  }
  const botta = im => { if (sv.passo !== 6 || sv.sp !== 3) return; caldo -= im * 2.4; if (im > 5) scrivi([pick(['LA PIZZA', 'la mozzarella è sul tettuccio', 'piano che c\'è la teglia'])]); };

  // ---------- storia ----------
  async function inizio() {
    if (sv.passo !== 6 || sv.c2) return; sv.c2 = 1; sv.sp = 0; salva();
    await parla([['Mamma', 'Amore, stasera vengo a cena. Alle otto, puntuale.'], ['Rubino', 'No mamma, stasera no. C\'ho la peste.', 'telefono'], ['Mamma', 'Porto il tiramisù.'], ['Rubino', 'Alle otto va benissimo.', 'telefono'], ['Rubino', 'Il murale! Devo togliere la vernice di Gren prima che arriva.', 'dispera']]);
    x.aggHud(); scrivi(['CORRI', 'mamma > derby', 'il tiramisù cambia tutto', 'capitolo dueee']); avviso('Capitolo 2', 'A cena arriva mamma. Prima tappa: la ferramenta.', 5);
  }
  // mette Rubino di fianco al negoziante, tutti e due verso la strada: cosi' la camera li vede bene
  async function affianca(t, battute) { const u = persone[t.chi || t]; io().pos.set(u.pos.x + 1.2, .14, u.pos.z + .45); io().dir = -.25; u.dir = .3; await parla(battute); u.dir = 0; }
  async function compra() {
    const i = sv.sp, bis = i === 2 && sv.bis, t = TAPPE[i];
    await affianca(t, bis ? [['Tonino', 'Ancora tu? Che gli hai fatto a quell\'altra?'], ['Rubino', 'È caduta. Dentro la macchina. In curva.', 'dispera'], ['Tonino', 'Daje, n\'altra. Ma allaccia la cintura alla teglia.']] : DIALOGHI[i]);
    sv.sp = i + 1; if (i === 2) { sv.bis = 1; caldo = 100; visto = -1; } salva(); x.aggHud(); S.ok();
    if (i === 0) scrivi(['er laziale der video', 'famoso ormai', 'compra pure la dignità']); if (i === 1) scrivi(['CELESTI AHAHAH', 'il destino', 'Roma ce l\'ha con te']);
    avviso(TAPPE[sv.sp].titolo, TAPPE[sv.sp].testo);
  }
  const saluta = t => affianca(t, [[t.chi, pick(['Bella Rubì. Saluta mamma.', 'Oh, forza Lazio eh. Scherzo.', 'T\'ho messo in vetrina. La foto con la sciarpa.'])], ['Rubino', 'Grazie. Credo.']]);
  async function aCasa() { // entra nello studio con tutta la spesa
    sv.passo = 7; sv.cal = Math.round(caldo); salva(); x.aggHud(); mostraPizza(); await parla([['Rubino', 'Pizza, fiori, sverniciatore. Manca solo il muro.'], ['Rubino', 'Sotto dev\'esserci ancora il mio murale. Speriamo.']]); avviso('Pulisci il murale', 'Vai davanti al muro.');
  }

  // ---------- il muro (Rubino lo pulisce col rullo, GrenBaud lo dipinge con lo spray) ----------
  let muro = null, camX = 0; const punta = { on: 0, x: 0, y: 0 }, C = $('#c'), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), SU = new THREE.Vector3(0, 1, 0);
  const segna = e => { punta.x = e.clientX / innerWidth * 2 - 1; punta.y = 1 - e.clientY / innerHeight * 2; };
  C.addEventListener('pointerdown', e => { if (!muro) return; if (!punta.on) { punta.on = 1; punta.id = e.pointerId; muro.ux = null; } if (e.pointerId === punta.id) segna(e); });
  C.addEventListener('pointermove', e => { if (muro && (e.pointerId === punta.id || !punta.on)) segna(e); });
  for (const k of ['pointerup', 'pointercancel']) C.addEventListener(k, e => { if (e.pointerId === punta.id) { punta.on = 0; if (muro) muro.ux = null; } });
  $('#basta').onclick = () => { if (muro && muro.t > 1.5) muro.fine(); };

  // quanto e' pulito, fuori e dentro l'aquila (0..1)
  const inAquila = (i, j) => { const a = ((i + .5) / GX - AQUILA.x) / AQUILA.rx, b = ((j + .5) / GY - AQUILA.y) / AQUILA.ry; return a * a + b * b < 1; };
  function conta(g) { let r = 0, nr = 0, a = 0, na = 0; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const v = g[j * GX + i]; if (inAquila(i, j)) { na++; a += v; } else { nr++; r += v; } } return { resto: r / nr, aquila: a / na }; }
  function passata(ax, ay, bx, by) { // coordinate 0..1 sul muro, y verso il basso
    studio.pulisci(ax, ay, bx, by, RULLO * 2, muro.spray); const n = Math.max(1, Math.ceil(Math.hypot((bx - ax) * MURO.w, (by - ay) * MURO.h) / .12));
    for (let q = 0; q <= n; q++) { const cx = lerp(ax, bx, q / n) * MURO.w, cy = lerp(ay, by, q / n) * MURO.h; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const dx = (i + .5) / GX * MURO.w - cx, dy = (j + .5) / GY * MURO.h - cy; if (dx * dx + dy * dy < RULLO * RULLO) muro.g[j * GX + i] = 1; } }
  }
  const FASI = [[.72, ['Mamma: sto a cercà parcheggio'], 0], [.5, ['ma l\'aquila non l\'ha disegnata la mamma?', 'pulisci tutto dai'], 0], [.36, ['Mamma: trovato, arrivo'], 0], [.2, ['LASCIA L\'AQUILA', 'no toglila', 'è sulle scale!!'], 0]];
  // o: { chi, spray, bombole, metri (per bomboletta), titolo, sotto, bottone, dopo() }. Restituisce quanto muro e' fatto
  async function lavora(o) {
    const u = o.chi; await buio(() => { if (o.spray) studio.muroVecchio(); else studio.murale(1); rullo.children[0].visible = !o.spray; spray.visible = !!o.spray; $('#basta').textContent = o.bottone; studio.davanti.forEach(q => q.visible = false); persone.Mamma.g.visible = false; x.ferma(1); document.body.classList.add('pul'); $('#pul').hidden = $('#basta').hidden = false; $('#avv').hidden = true;
      camX = 0; punta.on = 0; x.cinema('muro'); u.pos.set(studio.o.x - 1, -300, studio.o.z - 2.95); u.dir = Math.PI; u.modo = 'dipinge'; muro = { u, spray: o.spray, tot: o.spray ? o.bombole * o.metri : 0, resta: o.spray ? o.bombole * o.metri : 0, metri: o.metri, t: 0, tempo: TEMPO_MURO, g: new Uint8Array(GX * GY), ux: null, bx: .5, by: .5, son: 0, fasi: o.spray ? [] : FASI.map(f => [...f]), attesa: 1 }; });
    avviso(o.titolo, o.sotto + (cam.aspect < 1.6 ? ' Vai verso i bordi per far scorrere il muro.' : ''), 4.2); muro.attesa = 0;
    await new Promise(r => { muro.fine = r; }); const g = muro.g, c = conta(g); muro.attesa = 1; punta.on = 0; S.nota(880, .5, 'square', .06); S.nota(660, .6, 'square', .06, .45);
    c.griglia = Array.from(g).join('');
    await buio(() => { muro = null; rullo.visible = manico.visible = false; document.body.classList.remove('pul'); $('#pul').hidden = $('#basta').hidden = true; $('#avv').hidden = true; studio.davanti.forEach(q => q.visible = true); x.cinema(null); x.ferma(0); u.modo = 'fermo'; o.dopo(); });
    return c;
  }
  async function pulisci() {
    const replica = sv.passo === 8, c = await lavora({ chi: rub, titolo: 'Trascina il rullo sul muro', sotto: 'Sotto c\'è il murale vecchio.', bottone: 'Basta così', dopo() { rub.pos.set(studio.o.x + .75, -300, studio.o.z - 1.35); rub.dir = -.25; const m = persone.Mamma; m.pos.set(studio.o.x - 1.15, -300, studio.o.z - 1.35); m.dir = .3; m.g.visible = true; x.guarda(-.05); } });
    sv.mur = c.griglia; const esito = c.resto < .65 ? 0 : c.aquila > .35 ? 1 : 2; sv.fin = replica ? Math.max(sv.fin || 0, esito) : esito; salva();
    await finale(esito, c, replica);
  }
  async function finale(esito, c, replica) {
    const pc = Math.round(c.resto * 100), T = ['Laziale in famiglia', 'Figlio ingrato', 'Figlio modello'][esito], muroD = [
      [['Mamma', 'Quindi è vero. Sei diventato della Lazio.'], ['Rubino', 'Mamma, è stato Gren!', 'dispera'], ['Mamma', 'A me sta bene. Al bar però glielo dici tu.']],
      [['Mamma', 'Che bello, è tornato il lupo. E l\'aquila mia dove sta?'], ['Rubino', 'Quale aquila?'], ['Mamma', 'Quella che ho fatto io. Tre ore sulla scala.'], ['Rubino', '...', 'dispera']],
      [['Mamma', 'Hai lasciato l\'aquila mia!'], ['Rubino', 'Certo. Quella è arte.'], ['Mamma', 'E il resto tutto pulito. Che bravo, amore.']]][esito];
    if (replica) { await parla(muroD); avviso(T, `Muro pulito al ${pc}%.`, 5); return; }
    const cal = sv.cal ?? 50; await parla([...muroD, ['Mamma', cal > 60 ? 'E la pizza è pure bollente. Chi sei tu?' : cal > 25 ? 'La pizza è tiepida. Come la doccia a casa tua.' : 'La pizza è gelata. La tagliamo o la lanciamo?'], ['Mamma', 'E i fiori celesti. Allora lo fai apposta.'], ['Rubino', 'Erano finiti gli altri colori.'], ['GrenBaud', 'Rubi, sono in chiamata. Doppio o niente?'], ['Rubino', 'No.'], ['GrenBaud', 'Un euro.'], ['Rubino', '...Dimmi.', 'telefono']]);
    sv.passo = 8; salva(); x.aggHud(); S.vinci(); scrivi([T.toUpperCase(), 'UN EURO AHAHAH', 'la mamma MVP', 'capitolo 3 quando']); avviso(T, `Capitolo 2 completato, muro pulito al ${pc}%. Ora puoi girare libero: ci sono ancora figurine da trovare.`, 8);
  }

  function passoMuro(dt) {
    const m = muro; if (!m) return;
    const meta = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * MURO.dist, corsa = Math.max(0, MURO.w / 2 - meta + .15); // su telefono in piedi il muro non entra tutto: scorre
    if (punta.on && corsa && Math.abs(punta.x) > .5) camX += Math.sign(punta.x) * (Math.abs(punta.x) - .5) * 7 * dt; camX = clamp(camX, -corsa, corsa);
    if (!m.attesa) {
      v0.set(punta.x, punta.y, .5).unproject(cam).sub(cam.position); const k = (studio.o.z + MURO.z - cam.position.z) / v0.z, px = cam.position.x + v0.x * k - studio.o.x, py = cam.position.y + v0.y * k + 300, ux = clamp(px / MURO.w + .5, 0, 1), uy = clamp(1 - py / MURO.h, 0, 1);
      if (punta.on) { const a = m.ux ?? ux, b = m.uy, l = m.ux == null ? 0 : Math.hypot((ux - a) * MURO.w, (uy - b) * MURO.h); if (m.ux == null || l > .015) { passata(a, m.ux == null ? uy : b, ux, uy); m.ux = ux; m.uy = uy; m.resta -= l; m.son -= l; if (m.son <= 0) { m.son = .55; S.rum(m.spray ? .3 : .16, m.spray ? 5200 : 1900, m.spray ? .5 : .22); } } }
      m.bx += (ux - m.bx) * Math.min(1, dt * 20); m.by += (uy - m.by) * Math.min(1, dt * 20);
      m.t += dt; const c = conta(m.g); if (m.spray) { const n = Math.ceil(m.resta / m.metri), f = c.resto * .72 + c.aquila * .28; $('#pul b').textContent = n === 1 ? 'Ultima bomboletta' : `Bombolette: ${n}`; $('#pul u').style.width = f * 100 + '%'; $('#pul em').textContent = `Muro dipinto ${Math.round(f * 100)}%`; $('#pul').classList.toggle('poco', n < 3); if (m.resta <= 0) m.fine(); } else { const r = m.tempo - m.t; for (const f of m.fasi) if (!f[2] && r / m.tempo < f[0]) { f[2] = 1; scrivi(f[1]); S.nota(740, .1); }
      $('#pul b').textContent = `Mamma tra ${Math.max(0, Math.ceil(r))} s`; $('#pul u').style.width = c.resto * 100 + '%'; $('#pul em').textContent = `Muro pulito ${Math.round(c.resto * 100)}%`; $('#pul').classList.toggle('poco', r < 10); if (r <= 0) m.fine(); }
    }
    // chi lavora segue il rullo restando di lato, cosi' non copre dove stai pulendo
    const wx = studio.o.x + (m.bx - .5) * MURO.w, wy = -300 + (1 - m.by) * MURO.h, wz = studio.o.z + MURO.z + .09, lato = m.bx < .22 ? 1 : -1, tx = clamp(wx + lato * 1.25, studio.o.x - MURO.w / 2 + .5, studio.o.x + MURO.w / 2 - .5);
    m.u.pos.x += (tx - m.u.pos.x) * Math.min(1, dt * 5); m.u.dir = Math.PI + clamp((m.u.pos.x - wx) * .35, -.6, .6);
    rullo.visible = manico.visible = true; rullo.position.set(wx, wy, wz); v1.set(m.u.pos.x + .1, -300 + 1.12, m.u.pos.z - .42); v0.copy(rullo.position).sub(v1); manico.scale.y = v0.length(); manico.position.copy(v1).addScaledVector(v0, .5); manico.quaternion.setFromUnitVectors(SU, v0.normalize());
  }

  // ---------- agganci per il ciclo di gioco ----------
  return {
    persone, affianca, lavora, inizio, aCasa, pulisci, botta, mostraPizza, conta: () => muro && conta(muro.g), muro: () => muro, scalda: v => { caldo = v; },
    testo: () => sv.passo === 6 ? [TAPPE[sv.sp].titolo, TAPPE[sv.sp].testo] : null,
    meta: () => { const p = PORTE[TAPPE[sv.sp].k]; return { x: p.rx, z: p.rz }; },
    azione(vicino) { for (const t of TAPPE) if (t.chi && vicino(PORTE[t.k].x, PORTE[t.k].z, 2.1)) return sv.passo === 6 && TAPPE[sv.sp] === t ? ['Parla con ' + t.chi, compra] : ['Parla con ' + t.chi, () => saluta(t)]; return null; },
    vai(l) { if (l !== 'rubino') persone.Mamma.g.visible = false; if (l !== 'citta') for (const t of TAPPE) if (t.chi) persone[t.chi].g.visible = false; },
    camera(a, b) { a.set(studio.o.x + camX, -300 + 1.62, studio.o.z + MURO.z + MURO.dist); b.set(studio.o.x + camX, -300 + 1.56, studio.o.z + MURO.z); },
    passo(dt, luogo) {
      if (luogo === 'citta') { const X = x.dove(); for (const t of TAPPE) if (t.chi) { const u = persone[t.chi], d = Math.hypot(u.pos.x - X.x, u.pos.z - X.z); u.g.visible = d < 90; if (d < 60) u.anima(dt); } }
      else if (persone.Mamma.g.visible) persone.Mamma.anima(dt);
      if (io() === rub && sv.passo === 6 && sv.sp === 3 && !x.giochi()) { if (luogo === 'citta' && !x.fermo()) caldo -= 100 / DURATA_PIZZA * dt; if (caldo <= 0) pizzaPersa(); else mostraPizza(); }
      passoMuro(dt);
    },
  };
}

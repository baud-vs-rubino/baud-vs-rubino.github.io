// Le consegne di Tonino: un ordine dopo l'altro contro l'orologio. Ogni consegna da' soldi e tempo, ma ogni volta un po' meno tempo.
import { THREE, Umano, clamp, pick } from './base.js';
import { P, PORTE } from './citta.js';

const $ = s => document.querySelector(s), INIZIO = 20, RAGGIO_AUTO = 9.8, RAGGIO_PIEDI = 2.4, BASE = { x: 111, z: 77.4 };
const CONTENTI = ['Ancora calda! Tieni il resto.', 'Ma tu sei quello della live?', 'Bravo! Più veloce de mi\' nonna.', 'Finalmente, avevo una fame.', 'È quella con le patate? Grande.', 'Posso avere una foto?'], COSI = ['Mah. È un po\' ammaccata.', 'Ma ci hai guidato sopra?', 'Vabbè, è pur sempre pizza.'], ROTTA = ['Questa è una piadina.', 'La mangio, ma col cucchiaio.'];

const VX = new THREE.Vector3(), Q1 = new THREE.Quaternion(), SU = new THREE.Vector3(0, 1, 0);

export function creaConsegne(x) {
  const { sv, sc, citta, rub, gren, celestina, violetta, S, avviso, scrivi, dici, buio, salva } = x; let st = null, foto = null, aperto = false, daMenu = false, chi = 'r', barraT = 0;
  const clienti = [0, 1].map(k => { const u = new Umano(k ? x.D.donna : x.D.uomo, null, x.mat, k ? { maglia: [.95, .75, .3], pantaloni: [.25, .3, .45], ciocche: [.6, .5, .45] } : { maglia: [.35, .6, .45], pantaloni: [.3, .3, .34], capelli: [.3, .22, .18], ciocche: [.3, .22, .18] }); u.g.visible = false; sc.add(u.g); return u; });
  // freccia sopra l'auto, verso il cliente
  const sf = new THREE.Shape(); [[-.42, -.55], [0, -.25], [.42, -.55], [0, .7]].forEach(([a, b], i) => i ? sf.lineTo(a, b) : sf.moveTo(a, b)); const gf = new THREE.ExtrudeGeometry(sf, { depth: .14, bevelEnabled: false }); gf.rotateX(Math.PI / 2); const freccia = new THREE.Mesh(gf, new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false, fog: false })); freccia.visible = false; sc.add(freccia);

  function nuovo() { // punto sul marciapiede, a una distanza che cresce con le consegne
    const p = x.dove(), voluta = Math.min(400, 95 + st.n * 24); let best = null, bv = 1e9; for (let k = 0; k < 60; k++) { const i = Math.floor(Math.random() * 6) - 3, j = Math.floor(Math.random() * 6) - 3, l = Math.floor(Math.random() * 4), s = (Math.random() - .5) * 44, q = 32.7, X = (i + .5) * P + [s, q, s, -q][l], Z = (j + .5) * P + [q, s, -q, s][l]; if (Math.abs(X) > 236 || Math.abs(Z) > 236) continue; let libero = 1; citta.vicini(X, Z, e => { if (e.length === 5 ? X > e[0] - .6 && X < e[1] + .6 && Z > e[2] - .6 && Z < e[3] + .6 : Math.hypot(e[0] - X, e[1] - Z) < e[2] + .6) libero = 0; }); if (!libero) continue; const d = Math.abs(X - p.x) + Math.abs(Z - p.z), v = Math.abs(d - voluta); if (v < bv) { bv = v; best = { x: X, z: Z, d, dir: [0, Math.PI / 2, Math.PI, -Math.PI / 2][l] }; } }
    st.o = best; st.pizza = 100; const dt = best.d / Math.min(24, 10 + st.n * .9) + 4; st.t += dt; st.max = Math.max(20, st.t); const u = clienti[st.n % 2]; u.pos.set(best.x, .14, best.z); u.dir = best.dir; u.modo = 'telefono'; u.vel = 0; u.g.visible = true; x.aggHud();
  }
  function consegna() {
    const u = clienti[st.n % 2], p = x.dove(), man = Math.round(st.pizza > 0 ? st.pizza / 100 * 8 : 0), paga = st.pizza > 0 ? 6 + Math.round(st.o.d / 22) + man : 5; u.modo = st.pizza > 40 ? 'esulta' : st.pizza > 0 ? 'parla' : 'dispera'; u.dir = Math.atan2(p.x - u.pos.x, p.z - u.pos.z); dici(u, pick(st.pizza > 65 ? CONTENTI : st.pizza > 0 ? COSI : ROTTA), 2.6); st.n++; st.eur += paga; x.guadagna(paga); S.ok(); avviso(`+${paga} €`, man ? `Mancia ${man} €` : 'Niente mancia', 1.7); if (st.n % 4 === 0) scrivi([pick(['ma quante ne fa', 'assumetelo', 'Tonino piange di gioia'])]); st.via = 2.6; nuovo();
  }

  function pannello(fine) { aperto = true; document.body.classList.add('scelta'); $('#cot').textContent = fine ? 'Turno finito' : 'Consegne da Tonino'; $('#cox').textContent = fine ? `${st.n === 1 ? '1 consegna' : st.n + ' consegne'}, ${st.eur} € guadagnati.${st.rec ? ' È il nuovo record!' : ''}` : 'Porta le pizze prima che finisca il tempo. Ogni consegna ti dà soldi e secondi. Le botte ti fanno perdere la mancia.'; $('#cob').textContent = `${sv.cr ? `Record: ${sv.cr === 1 ? '1 consegna' : sv.cr + ' consegne'}. ` : ''}Hai ${sv.eur.toLocaleString('it-IT')} €.`; $('#cov').textContent = fine ? 'Altro turno' : 'Via'; $('#coi').textContent = fine ? 'Fine' : 'Indietro'; for (const [k, n, a] of [['r', 'rubino', 'Rubino'], ['g', 'gren', 'GrenBaud']]) { const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(x.ritr[n], 0, 0); $('#cob_' + k).replaceChildren(c, a); } scegli(chi); $('#con').hidden = false; }
  function scegli(k) { chi = k; for (const q of 'rg') { $('#cob_' + q).classList.toggle('on', q === k); $('#cob_' + q).setAttribute('aria-pressed', q === k); } }
  for (const k of 'rg') $('#cob_' + k).onclick = () => { S.clic(); scegli(k); }; const via$ = () => { aperto = false; $('#con').hidden = true; document.body.classList.remove('scelta'); };
  $('#cov').onclick = () => { if (!aperto) return; S.ok(); via$(); parti(); }; $('#coi').onclick = () => { if (!aperto) return; S.clic(); via$(); if (foto) chiudi(); else { x.ferma(-1); if (daMenu) x.menu(true); } };
  function apri(menu) { if (aperto || st) return; daMenu = !!menu; if (menu) x.menu(false); x.ferma(1); chi = (menu ? sv.chi === 'gren' : x.io() === gren) ? 'g' : 'r'; pannello(false); }

  async function parti() {
    foto ||= x.istante(); st = null; await buio(() => { x.torna(foto, true); const u = chi === 'r' ? rub : gren, a = chi === 'r' ? celestina : violetta; x.diventa(u); x.vai('citta', BASE.x, BASE.z, 0); rub.g.visible = gren.g.visible = false; clienti.forEach(c => c.g.visible = false); Object.assign(a, { x: BASE.x, y: 0, z: BASE.z, r: -Math.PI / 2, v: 0, st: 0, bec: 0, rol: 0 }); x.disegna(a); u.pos.set(BASE.x, 0, BASE.z); st = { t: INIZIO, n: 0, eur: 0, max: 30, o: null, pizza: 100, via: 0, finito: 0 }; document.body.classList.add('turno'); $('#cota').hidden = false; $('#abc').hidden = false; freccia.visible = true; nuovo(); x.sali(); });
    x.ferma(-1); avviso('Via!', 'Segui la freccia e fermati vicino al cliente.', 3); scrivi(['pizza express', 'arriva fredda sicuro']);
  }
  async function finisci(presto) { if (!st || st.finito) return; st.finito = 1; x.ferma(1); freccia.visible = false; st.rec = st.n > 0 && st.n > (sv.cr || 0); if (st.rec) sv.cr = st.n; salva(); if (!presto) { S.no(); avviso('Tempo scaduto', '', 1.6); await x.attesa(1.5); } pannello(true); }
  async function chiudi() { await buio(() => { st = null; clienti.forEach(c => c.g.visible = false); document.body.classList.remove('turno'); $('#cota').hidden = $('#abc').hidden = true; freccia.visible = false; x.torna(foto); foto = null; x.aggHud(); if (daMenu) x.menu(true); }); x.ferma(-1); }
  $('#abc').onclick = () => { if (!st || st.finito) return; x.riprendi(); finisci(1); };

  return {
    apri, stato: () => st, nuovo, get on() { return !!st || aperto; },
    vicino: v => v(PORTE.pizza.x, PORTE.pizza.z, 2.1),
    botta(im) { if (!st || st.finito || im < 2.5 || st.pizza <= 0) return; st.pizza = Math.max(0, st.pizza - im * 4.5); if (!st.pizza) avviso('Pizza spiaccicata', 'Consegnala lo stesso, ma senza mancia.', 2.4); },
    testo: () => st ? [`Consegna ${st.n + 1}`, st.pizza > 65 ? 'Pizza perfetta.' : st.pizza > 0 ? 'Pizza ammaccata.' : 'Pizza spiaccicata.'] : ['Consegne', 'Tonino ti aspetta.'], meta: () => st?.o && !st.finito ? st.o : null,
    passo(dt, t) {
      if (!st) return; clienti.forEach(c => { if (c.g.visible) c.anima(dt); }); if (st.finito || !st.o) return; const p = x.dove(), gio = x.gio(); if (!x.fermo()) st.t -= dt; if (st.via > 0 && (st.via -= dt) <= 0) clienti[(st.n + 1) % 2].g.visible = false;
      freccia.position.set(p.x, (gio ? 2.55 : 2.5) + Math.sin(t * 5) * .07, p.z); VX.setFromMatrixColumn(x.cam.matrixWorld, 0); freccia.quaternion.setFromAxisAngle(SU, Math.atan2(st.o.x - p.x, st.o.z - p.z)).premultiply(Q1.setFromAxisAngle(VX, .8)); // inclinata verso chi guarda
      const d = Math.hypot(st.o.x - p.x, st.o.z - p.z); barraT -= dt; if (barraT <= 0) { barraT = .1; $('#cota u').style.width = clamp(st.t / st.max, 0, 1) * 100 + '%'; $('#cota em').textContent = `${Math.max(0, Math.ceil(st.t))} secondi`; $('#cota').classList.toggle('poco', st.t < 10); }
      if (d < (gio ? RAGGIO_AUTO : RAGGIO_PIEDI) && (!gio || Math.abs(gio.v) < 4.5)) consegna(); else if (st.t <= 0) finisci();
    },
  };
}

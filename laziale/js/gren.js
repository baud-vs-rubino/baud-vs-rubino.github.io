// Le missioni di GrenBaud, separate da quelle di Rubino.
// sv.gp: 0 la clip di nascosto, 1 le bombolette, 2 il murale, 3 finite
import { THREE, TOUCH, clamp, angDiff, pick, colora, unisci } from './base.js';
import { PORTE } from './citta.js';

const $ = s => document.querySelector(s);
const PASSI = [['La clip', 'Raggiungi casa di Rubino e filmalo di nascosto.'], ['Quattordici bombolette', 'Chiedi vernice celeste in ferramenta.'], ['Il murale', 'Rubino è allo stadio. Entra nel suo studio.'], ['Gren è libero', '']];
// la clip
const VIA = { x: -62, z: 152.3 }, GIRO = [[-8.2, 152.1], [-8.2, 88], [-71.8, 88], [-71.8, 152.1]]; // marciapiede intorno al palazzo di Rubino
const SEC_CLIP = 26, VICINO = 4.2, LONTANO = 22;
const CANTI = ['Mmh mmh mmh...', 'Che bella la curva... NO.', 'La la la, celeste...', 'Vola... no, non vola niente.', 'Fischietto e basta. Fischietto.'];
// le bombolette, perse dal corriere tra la ferramenta e casa di Rubino
const POSTI = [[-138, 1], [-160, -22], [-159, -55], [-138, -80], [-105, -79], [-80, -58], [-81, -25], [-55, 0], [-24, 1], [0, 24], [1, 58], [-25, 80], [-56, 79], [-80, 45]];
const SEC_BOMB = TOUCH ? 135 : 115, MINIME = 8;

export function creaGren(x) {
  const { sv, sc, cam, rub, gren, citta, studio, stanza, cap2, S, parla, avviso, scrivi, buio, salva, dici } = x;
  let clip = null, giro = null; const v = new THREE.Vector3();

  // telefono in mano
  const tel = new THREE.Mesh(new THREE.BoxGeometry(.075, .15, .012), new THREE.MeshStandardMaterial({ color: 0x111114, roughness: .3 })); tel.position.set(0, -.09, .05); tel.visible = false; gren.o.handR.add(tel);
  // bombolette da raccogliere
  const gb = unisci([[new THREE.CylinderGeometry(.2, .2, .62, 18), 0, '#5fb6ea'], [new THREE.CylinderGeometry(.205, .205, .16, 18), .02, '#f4f8fb'], [new THREE.CylinderGeometry(.1, .2, .1, 18), .36, '#c9ccd0'], [new THREE.CylinderGeometry(.075, .075, .14, 12), .46, '#f4f8fb']].map(([g, y, c]) => { g.translate(0, y, 0); return colora(g, c); }));
  const mb = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .2, emissive: 0x3a86b8, emissiveIntensity: .35 }), bombe = POSTI.map(([a, b]) => { const m = new THREE.Mesh(gb, mb); m.position.set(a, 1, b); m.castShadow = true; m.visible = false; citta.G.add(m); return m; });

  const barra = (tx, k) => { $('#gba').hidden = tx === null; if (tx === null) return; $('#gba u').style.width = clamp(k, 0, 1) * 100 + '%'; $('#gba em').textContent = tx; };
  // niente palazzi in mezzo
  function vedo(a, b) { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / .6); for (let i = 1; i < n; i++) { const X = a.x + (b.x - a.x) * i / n, Z = a.z + (b.z - a.z) * i / n; let c = 0; citta.vicini(X, Z, e => { if (e.length === 5 && e[4] > 2 && X > e[0] && X < e[1] && Z > e[2] && Z < e[3]) c = 1; }); if (c) return false; } return true; }

  // ---------- 1. la clip ----------
  async function iniziaClip() {
    await parla([['GrenBaud', 'Eccolo che esce. Telefono in mano, faccia da turista.'], ['GrenBaud', TOUCH ? 'Lo tengo nel riquadro. Quando si gira, mollo la levetta e non mi muovo.' : 'Lo tengo nel riquadro. Quando si gira, non mi muovo.']]);
    rub.pos.set(-35, .14, 152.1); rub.dir = Math.PI / 2; rub.modo = 'fermo'; rub.vel = 0; rub.g.visible = true; S.rum(.2, 300, .5);
    clip = { t: 0, ok: 0, tappa: 0, sosp: 0, fase: 'va', q: 5, canto: 1.5, addosso: 0 }; gren.filma = 1; tel.visible = true; $('#rec').hidden = false; x.guarda(Math.PI / 2); x.aggHud(); scrivi(['STA FILMANDO', 'zitti tutti', 'ma canta la LAZIO?']);
  }
  function smetti() { clip = null; gren.filma = 0; tel.visible = false; $('#rec').hidden = true; barra(null); rub.vel = 0; x.aggHud(); }
  async function beccato() {
    smetti(); rub.dir = Math.atan2(gren.pos.x - rub.pos.x, gren.pos.z - rub.pos.z); S.no();
    await parla([['Rubino', 'GREN! Ma che mi stai seguendo?'], ['GrenBaud', 'Io? No. Sto cercando... un bancomat.']]); await buio(() => { rub.g.visible = false; gren.pos.set(VIA.x - 3, .14, VIA.z); gren.dir = Math.PI / 2; x.guarda(Math.PI / 2); }); x.aggHud(); avviso('Ti ha visto', 'Riprova: fermo quando si gira, e non stargli addosso.', 4);
  }
  async function clipFatta() {
    smetti(); rub.dir = Math.atan2(gren.pos.x - rub.pos.x, gren.pos.z - rub.pos.z); S.vinci();
    await parla([['GrenBaud', 'Rubi! Bella voce.'], ['Rubino', 'Da quanto stai lì?', 'dispera'], ['GrenBaud', 'Dal ritornello. Ventisei secondi, audio pulito.'], ['Rubino', 'Era un esperimento sociale.'], ['GrenBaud', 'Allora la prossima scommessa la scelgo io.']]);
    sv.gp = 1; salva(); await buio(() => { rub.g.visible = false; }); x.aggHud(); scrivi(['CLIP CLIP CLIP', 'prova schiacciante', 'altro che scommessa']); avviso('Missione compiuta', 'Ora serve la vernice. Tanta. Celeste.', 5);
  }
  function passoClip(dt) {
    const c = clip, d = Math.hypot(rub.pos.x - gren.pos.x, rub.pos.z - gren.pos.z), fermo = x.fermo(); if (fermo) return; c.q -= dt;
    if (c.fase === 'va') {
      const [a, b] = GIRO[c.tappa % 4], dx = a - rub.pos.x, dz = b - rub.pos.z, l = Math.hypot(dx, dz), aspetta = d > LONTANO + 6; rub.modo = 'fermo'; rub.vel = aspetta ? 0 : 1.55; if (l < .3) c.tappa++; else { rub.dir += angDiff(rub.dir, Math.atan2(dx, dz)) * Math.min(1, dt * 6); if (!aspetta) { rub.pos.x += dx / l * 1.55 * dt; rub.pos.z += dz / l * 1.55 * dt; } }
      c.canto -= dt; if (c.canto <= 0) { c.canto = 5; dici(rub, pick(CANTI), 2.6); [392, 440, 523, 440].forEach((f, i) => S.nota(f, .22, 'sine', .05, i * .2)); }
      if (c.q <= 0 && !aspetta) { c.fase = 'sente'; c.q = 1; rub.vel = 0; dici(rub, 'Mh?', 1); S.nota(990, .16, 'square', .08); }
    } else if (c.fase === 'sente') { if (c.q <= 0) { c.fase = 'guarda'; c.q = 1.9; c.visto = 0; } }
    else { rub.dir += angDiff(rub.dir, Math.atan2(gren.pos.x - rub.pos.x, gren.pos.z - rub.pos.z)) * Math.min(1, dt * 8); if (!c.visto && c.q < 1.6 && gren.vel > .5 && d < LONTANO + 4 && vedo(rub.pos, gren.pos)) { c.visto = 1; sospetto('Chi c\'è là?'); } if (c.q <= 0) { c.fase = 'va'; c.q = 5 + Math.random() * 4; } }
    if (!clip) return;
    if (d < VICINO) { c.addosso += dt; if (c.addosso > 1) { c.addosso = -2.5; sospetto('Sento un fiato sul collo.'); } } else c.addosso = Math.min(0, c.addosso + dt); if (!clip) return;
    v.set(rub.pos.x, rub.pos.y + 1.1, rub.pos.z).project(cam); const lx = cam.aspect < 1 ? .62 : .36, dentro = v.z < 1 && Math.abs(v.x) < lx && Math.abs(v.y) < .62 && d < LONTANO && !x.inAuto() && vedo(gren.pos, rub.pos); if (dentro) c.ok += dt; $('#rec').classList.toggle('on', dentro);
    $('#rec b').textContent = dentro ? 'REC' : x.inAuto() ? 'Scendi dall\'auto' : d >= LONTANO ? 'Troppo lontano' : 'Inquadralo'; barra(`Clip ${Math.floor(c.ok / SEC_CLIP * 100)}%. Sospetti: ${c.sosp} su 3`, c.ok / SEC_CLIP); if (c.ok >= SEC_CLIP) clipFatta();
  }
  function sospetto(t) { clip.sosp++; dici(rub, t, 1.8); S.no(); if (clip.sosp >= 3) beccato(); else scrivi([pick(['TI HA VISTO', 'fermooo', 'statua. fai la statua'])]); }

  // ---------- 2. le bombolette ----------
  async function ferramenta() {
    if (sv.gp !== 1 || giro) return cap2.affianca('Sor Nello', [['Sor Nello', 'Gren! La vernice celeste è finita. Chissà perché.'], ['GrenBaud', 'Che città appassionata.']]);
    await cap2.affianca('Sor Nello', [['GrenBaud', 'Mi servono quattordici bombolette celesti.'], ['Sor Nello', 'Ce l\'avevo. Er corriere s\'è perso lo scatolone pe\' strada.'], ['GrenBaud', 'Per strada dove?'], ['Sor Nello', 'Dappertutto. Sbrigate, tra poco passa er camion della monnezza.']]);
    giro = { t: SEC_BOMB, n: 0 }; bombe.forEach(b => b.visible = true); x.aggHud(); avviso('Raccogli le bombolette', `Ne servono almeno ${MINIME}. Più ne prendi, più muro dipingi.`, 4.5); S.ok();
  }
  function fineGiro() {
    const n = giro.n; giro = null; bombe.forEach(b => b.visible = false); barra(null);
    if (n >= MINIME) { sv.bom = n; sv.gp = 2; salva(); S.vinci(); avviso(`${n} bombolette su ${POSTI.length}`, 'Ora tocca al muro di Rubino.', 5); scrivi(['povero muro', 'non oserà', 'OSERÀ']); } else { S.no(); avviso(`Solo ${n} bombolette`, 'Il resto se l\'è preso il camion. Torna dal Sor Nello.', 5); }
    x.aggHud();
  }
  function passoGiro(dt, t) {
    const p = x.dove(), r = x.inAuto() ? 2.6 : 1.4; if (!x.fermo()) giro.t -= dt; bombe.forEach((b, i) => { if (!b.visible) return; b.rotation.y = t * 2 + i; b.position.y = 1 + Math.sin(t * 2.4 + i) * .12; if (Math.hypot(b.position.x - p.x, b.position.z - p.z) < r) { b.visible = false; giro.n++; S.nota(600 + giro.n * 45, .14, 'triangle', .22); S.rum(.25, 3200, .3); if (giro.n === MINIME) avviso('Bastano', 'Ma con più vernice viene meglio.', 2.5); } });
    barra(`Bombolette ${giro.n} su ${POSTI.length}. Restano ${Math.max(0, Math.ceil(giro.t))} s`, giro.t / SEC_BOMB); if (giro.n === POSTI.length || giro.t <= 0) fineGiro();
  }

  // ---------- 3. il murale ----------
  async function dipingi() {
    await parla([['GrenBaud', `${sv.bom} bombolette, un manico di scopa e nessun testimone.`], ['GrenBaud', 'A parte i cinquemila in chat.']]); let c;
    c = await cap2.lavora({ chi: gren, spray: 1, bombole: sv.bom, metri: 5.6, titolo: 'Trascina per spruzzare', sotto: 'Non ripassare dove è già celeste: la vernice finisce.', bottone: 'Firma', dopo: () => { gren.pos.set(studio.o.x + .3, -300, studio.o.z - 1.35); gren.dir = 0; x.guarda(0); } });
    const pc = Math.round((c.resto * .72 + c.aquila * .28) * 100), T = pc >= 90 ? 'Michelangelo della Nord' : pc >= 65 ? 'Artista di quartiere' : 'Arte concettuale';
    await parla([['GrenBaud', pc >= 90 ? 'Capolavoro. Peccato doverlo regalare.' : pc >= 65 ? 'Da lontano è perfetto. Rubino è miope, spero.' : 'È minimalista. Chi capisce, capisce.'], ['GrenBaud', 'Signora, buonasera. Ha visto la foto dell\'aquila?', 'telefono'], ['Mamma', 'L\'ala è storta. Arrivo e te la rifaccio io.'], ['GrenBaud', 'Porti la scala.', 'telefono'], ['GrenBaud', 'E così la mamma di Rubino è entrata nella banda.']]);
    sv.gp = 3; salva(); x.aggHud(); S.vinci(); scrivi([T.toUpperCase(), 'LA MAMMA COMPLICE', 'non lo saprà mai', 'lo saprà domani']); avviso(T, `Muro dipinto al ${pc}%. Missioni di Gren finite: puoi girare libero o tornare da Rubino.`, 8);
  }

  const chiacchiera = () => parla(pick([[['GrenBaud', 'Rubi, tutto bene?'], ['Rubino', 'Quando lo chiedi tu, no.']], [['Rubino', 'Che ci fai qua?'], ['GrenBaud', 'Controllo l\'investimento.'], ['Rubino', 'Sono cinquanta centesimi.']], [['GrenBaud', 'Ti ho cambiato la password della live.'], ['Rubino', 'Qual è?', 'dispera'], ['GrenBaud', 'forzalazio, tutto attaccato.']]]));
  const COSE = {
    murale: () => sv.gp === 2 ? dipingi() : parla([['GrenBaud', 'Bel muro. Un po\' troppo giallo per i miei gusti.']]), frigo: () => { S.rum(.5, 2500, .3); return parla([['GrenBaud', 'Prendo l\'ultima. Lascio un biglietto: "sei tu che te le finisci".']]); }, scaffale: () => parla([['GrenBaud', 'Ne sposto uno di due centimetri. Impazzirà.']]), live: () => rub.g.visible ? chiacchiera() : x.siedi(studio.o.x + studio.sedia[0], studio.o.z + studio.sedia[1] - .02, 0, 'Buonasera a tutti, sono Rubino e tifo Lazio. Clippate.', 'gioca'), sciarpa: () => parla([['GrenBaud', 'Questa maglia un giorno sarà celeste.']]),
    lavagna: () => parla([['GrenBaud', 'L\'ho scritto prima della scommessa. Si chiama fiducia.']]), assegno: () => parla([['GrenBaud', 'Cinquanta centesimi. In tre rate.']]), divano: () => x.siedi(stanza.o.x - 3.6, stanza.o.z - .1, Math.PI / 2, 'Penso. Quando penso io, Rubino si preoccupa.'),
  };

  return {
    COSE, chiacchiera, stato: () => ({ clip, giro, bombe }),
    occupato: () => !!(clip || giro), // con una missione in corso non si cambia personaggio
    ferma() { if (clip) { smetti(); rub.g.visible = false; } if (giro) { giro = null; bombe.forEach(b => b.visible = false); barra(null); } },
    testo() { if (clip) return ['Filma Rubino', 'Tienilo nel riquadro. Se si gira, resta fermo.']; if (giro) return ['Raccogli le bombolette', 'Sono segnate in celeste sulla mappa.']; const p = PASSI[sv.gp]; return sv.gp === 3 ? [p[0], `Figurine: ${sv.fig.length} su 10. Punto arancione: consegne. Punto verde: garage.`] : p; },
    meta(luogo) { if (clip || giro || sv.gp === 3) return null; if (luogo === 'gren') return { x: stanza.o.x + stanza.esce[0], z: stanza.o.z + stanza.esce[1] }; if (luogo === 'rubino') return sv.gp === 2 ? { x: studio.o.x, z: studio.o.z - 1.7 } : { x: studio.o.x + studio.esce[0], z: studio.o.z + studio.esce[1] }; return sv.gp === 0 ? VIA : sv.gp === 1 ? { x: PORTE.ferramenta.rx, z: PORTE.ferramenta.rz } : { x: PORTE.rubino.rx, z: PORTE.rubino.rz }; },
    punti: () => giro ? bombe.filter(b => b.visible).map(b => b.position) : clip ? [rub.pos] : [],
    azione(vicino) { if (clip) return null; if (sv.gp === 0 && vicino(VIA.x, VIA.z, 2.4)) return ['Inizia a filmare', iniziaClip]; if (vicino(PORTE.ferramenta.x, PORTE.ferramenta.z, 2.1)) return ['Parla con Sor Nello', ferramenta]; if (vicino(PORTE.fiori.x, PORTE.fiori.z, 2.1)) return ['Parla con Ines', () => cap2.affianca('Ines', [['Ines', 'Fiori celesti pure a te?'], ['GrenBaud', 'Sono per un amico. Non lo sa ancora.']])]; if (vicino(PORTE.pizza.x, PORTE.pizza.z, 2.1)) return ['Parla con Tonino', () => cap2.affianca('Tonino', [['Tonino', 'Te faccio \'na pizza biancoceleste?'], ['GrenBaud', 'Esiste?'], ['Tonino', 'Mozzarella e rimorsi.']])]; return null; },
    async inizio() { if (sv.gi) return; sv.gi = 1; salva(); await parla([['GrenBaud', 'Rubino dice che sotto la doccia canta solo la Roma.'], ['GrenBaud', 'Bugia. Ho un testimone: il vicino.'], ['GrenBaud', 'Mi serve una clip. Senza che mi veda.']]); x.aggHud(); avviso('Missioni di GrenBaud', 'Prima missione: la clip. La tua auto viola è qui fuori.', 5); },
    passo(dt, t, luogo) { if (luogo !== 'citta') return; if (clip) passoClip(dt); if (giro) passoGiro(dt, t); },
  };
}

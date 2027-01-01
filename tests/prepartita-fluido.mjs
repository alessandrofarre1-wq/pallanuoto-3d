// PREPARTITA FLUIDO (v2.75). Ale: «l'acqua vicino al bordo che sfarfalla», «i tifosi che in un fotogramma ci sono e poi
// spariscono», e i movimenti a scatti. Qui si guarda il filmato intero, un fotogramma dopo l'altro (30 al secondo), perché
// un'immagine ferma questi difetti non li mostra:
//  1. la parete della vasca non sale nel piano del frontale della cimasa (era quello a far lampeggiare la fascia sotto il bordo);
//  2. dentro la stessa inquadratura nessun tifoso compare o sparisce in mezzo allo schermo: cambiano solo agli stacchi e ai
//     margini, e il numero di posti occupati dell'inquadratura non viene mai ridotto a metà strada;
//  3. il modello di un tifoso non va avanti e indietro, e gli atleti non cambiano dettaglio di continuo;
//  4. nessuna mano fa un salto isolato di un fotogramma (un fotogramma lungo fra fotogrammi corti);
//  5. meno di 100 oggetti disegnati e meno di 150.000 triangoli in tutti i fotogrammi disegnati davvero.
// node tests/prepartita-fluido.mjs [--qualita=fluida|bilanciata|alta] [--piscina=<id>]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { DURATA_PREGARA, MONTAGGIO_SENZA_VOCI } from '../src/pregara-tempi.js';
import { CIMA_PARETE, CIMASA, QUOTA_PIANO_VASCA } from '../src/grafica/profilo-bordo.js';

const opzione = nome => process.argv.find(a => a.startsWith(`--${nome}=`))?.slice(nome.length+3);
const qualita = opzione('qualita'), piscina = opzione('piscina');

assert.equal(CIMA_PARETE, CIMASA[0][1], 'La parete finisce dove comincia il frontale della cimasa');
assert.ok(CIMA_PARETE < QUOTA_PIANO_VASCA);

// dentro lo schermo, lontano dai margini (coordinate da -1 a 1): qui un tifoso che compare o sparisce si vede
const DENTRO = .9;
// un salto: un fotogramma in cui la mano fa più di SALTO cm rispetto al bacino e più di ISOLATO volte il fotogramma più
// lungo fra i tre prima e i tre dopo. La frustata di un tiro è svelta ma dura più fotogrammi, e non è un salto
const SALTO = 12, ISOLATO = 4, DOPO_LA_FASE = .35;

const server = await preview({ logLevel:'error', preview:{ host:'127.0.0.1', port:4197 } });
const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport:{ width:844, height:390 }, isMobile:true, hasTouch:true });
  const errori = [];
  page.on('pageerror', e => errori.push(e.message));
  page.on('dialog', d => d.accept());
  await page.addInitScript(() => {
    let ora = 0, prossimo;
    performance.now = () => ora;
    window.requestAnimationFrame = fn => { prossimo = fn; return 1; };
    window.avanzaPrepartita = (disegna, passoMs) => {
      const H = window.__pallanuoto, render = H.renderer.render;
      if (!disegna) H.renderer.render = () => {};
      try { ora += passoMs; prossimo(ora); } finally { H.renderer.render = render; }
    };
  });
  await page.goto(server.resolvedUrls.local[0], { waitUntil:'domcontentloaded', timeout:90000 });
  await page.evaluate(() => document.querySelector('#aperturaFilm[open] #aperturaSalta')?.click());
  await page.waitForFunction(() => window.__pallanuoto?.modelloPronto, null, { polling:100, timeout:90000 });
  if (qualita) await page.evaluate(q => window.__pallanuoto.qualita.imposta(q), qualita);
  if (piscina) await page.evaluate(id => localStorage.setItem('pallanuoto-piscina', id), piscina);
  const clic = s => page.locator(s).first().click({ force:true });
  await clic('#vHome [data-va="squadre"]');
  if (piscina) await page.evaluate(id => { const t = document.querySelector('#selPiscina'); if (t) { t.value = id; t.dispatchEvent(new Event('change', { bubbles:true })); } }, piscina);
  await clic('#vSquadre .m-cta');
  await clic('#giocaConPregara');
  await page.waitForFunction(() => { window.avanzaPrepartita(false, 100); return window.__pallanuoto.pregara.stato()?.secondi > 0; }, null, { polling:100, timeout:60000 });

  const parete = await page.evaluate(() => {
    let scena = window.__pallanuoto.ball3d; while (scena.parent) scena = scena.parent;
    const y = scena.getObjectByName('Pareti della vasca').geometry.attributes.position;
    let cima = -Infinity; for (let i = 0; i < y.count; i++) cima = Math.max(cima, y.getY(i));
    return cima;
  });
  assert.ok(parete <= CIMASA[0][1]+1e-6, `La parete della vasca arriva a ${parete} m: sopra ${CIMASA[0][1]} sta nello stesso piano del frontale della cimasa e lampeggia`);

  // Il filmato a blocchi di due secondi: il confronto fra un fotogramma e il successivo si fa nella pagina.
  const inquadrature = [], mani = {}, disegnati = [];
  let secco = null;
  let stato = { fine:false };
  while (!stato.fine) {
    stato = await page.evaluate(([DENTRO]) => {
      const H = window.__pallanuoto, camera = H.camera;
      let scena = H.ball3d; while (scena.parent) scena = scena.parent;
      const M = (window.__prepartita ??= { v:camera.position.clone(), m:camera.matrixWorld.clone(), prima:null, chiave:undefined, n:0,
        pubblico:scena.getObjectByName('Pubblico 3D — GLB di Ale'), ossa:new Map(), modelli:new Map(), atleti:new Map() });
      const esito = { fine:false, inquadrature:[], mani:[], disegnati:[] };
      const classe = nome => nome.includes('mid') ? 2 : nome.includes('300') ? 1 : 0;
      // v2.83, riscaldamento a secco: distanze fra le braccia tese (segmenti gomito-mano e spalla-gomito), la testa e i vicini
      const OSSA_SECCO = ['pelvis','hand_l','hand_r','head','spine_03','upperarm_l','upperarm_r','lowerarm_l','lowerarm_r'];
      const dove = o => { const e = o.matrixWorld.elements; return [e[12], e[13], e[14]]; };
      const meno = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], per = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], fra = (x, a, b) => Math.max(a, Math.min(b, x));
      const puntoSegmento = (p, a, b) => { const d = meno(b, a), t = fra(per(meno(p, a), d)/per(d, d), 0, 1); return Math.hypot(a[0]+d[0]*t-p[0], a[1]+d[1]*t-p[1], a[2]+d[2]*t-p[2]); };
      const segmenti = (p1, q1, p2, q2) => { const d1 = meno(q1, p1), d2 = meno(q2, p2), r = meno(p1, p2), a = per(d1, d1), e = per(d2, d2), f = per(d2, r), c = per(d1, r), b = per(d1, d2), den = a*e-b*b;
        let u = den > 1e-9 ? fra((b*f-c*e)/den, 0, 1) : 0, t = (b*u+f)/e;
        if (t < 0) { t = 0; u = fra(-c/a, 0, 1); } else if (t > 1) { t = 1; u = fra((b-c)/a, 0, 1); }
        return Math.hypot(p1[0]+d1[0]*u-p2[0]-d2[0]*t, p1[1]+d1[1]*u-p2[1]-d2[1]*t, p1[2]+d1[2]*u-p2[2]-d2[2]*t); };
      const secco = (M.secco ??= { vicini:9, braccia:9, testa:9, quadri:0, atleti:0, alta:0 });
      for (let k = 0; k < 60; k++) {
        // stato() indica il fotogramma che la prossima chiamata disegnerà.
        const s = H.pregara.stato(), sulBordo = [];
        if (!s) { esito.fine = true; break; }
        const disegna = M.n%8 === 4;
        window.avanzaPrepartita(disegna, 1000/30); M.n++;
        if (!H.pregara.stato()) { esito.fine = true; break; }
        if (disegna) esito.disegnati.push({ t:s.secondi, fase:s.fase, chiamate:H.renderer.info.render.calls, triangoli:H.renderer.info.render.triangles });
        camera.updateMatrixWorld(true);
        const folla = H.ambiente().folla, chiave = folla.inquadratura, ora = new Map();
        const metti = (x, y, z, modello) => { M.v.set(x, y+.9, z).project(camera); ora.set(Math.round(x*100)+','+Math.round(y*100)+','+Math.round(z*100), [M.v.x, M.v.y, M.v.z < 1, modello]); };
        for (const o of M.pubblico.children) {
          if (o.isInstancedMesh) {
            if (!o.name.startsWith('Tifosi')) continue;
            const a = o.instanceMatrix.array, modello = classe(o.name);
            for (let i = 0; i < o.count; i++) metti(a[i*16+12], a[i*16+13], a[i*16+14], modello);
          } else if (o.visible) metti(o.position.x, o.position.y, o.position.z, 3);
        }
        if (chiave !== M.chiave) {
          M.chiave = chiave; M.modelli.clear(); M.atleti.clear();
          esito.inquadrature.push(M.conto = { chiave, da:s.secondi, a:s.secondi, soglie:[folla.soglia], tifosi:[ora.size, ora.size], cambi:0, peggiore:0, quando:null,
            modelli:0, ripensamenti:0, forzati:0, atleti:0, ripensamentiAtleti:0 });
        } else {
          const c = M.conto; let cambi = 0;
          for (const [id, f] of ora) {
            const p = M.prima.get(id);
            if (!p) { if (f[2] && Math.abs(f[0]) < DENTRO && Math.abs(f[1]) < DENTRO) cambi++; continue; }
            if (p[3] !== f[3] && Math.abs(f[0]) < 1 && Math.abs(f[1]) < 1) {
              c.modelli++;
              const u = M.modelli.get(id); if (u && s.secondi-u[0] < .5 && u[1] === f[3]) c.ripensamenti++;
              M.modelli.set(id, [s.secondi, p[3]]);
            }
          }
          for (const [id, p] of M.prima) if (!ora.has(id) && p[2] && Math.abs(p[0]) < DENTRO && Math.abs(p[1]) < DENTRO) cambi++;
          c.cambi += cambi; if (cambi > c.peggiore) { c.peggiore = cambi; c.quando = s.secondi; }
          c.a = s.secondi; c.forzati = folla.forzati;
          if (!c.soglie.includes(folla.soglia)) c.soglie.push(folla.soglia);
          c.tifosi[0] = Math.min(c.tifosi[0], ora.size); c.tifosi[1] = Math.max(c.tifosi[1], ora.size);
        }
        M.prima = ora;
        // Atleti: mani rispetto al bacino e triangoli del corpo disegnato.
        const pregara = scena.getObjectByName('Pregara');
        if (pregara) for (const g of pregara.children) {
          if (!g.visible || !g.name.startsWith('Pregara ·')) continue;
          let o = M.ossa.get(g);
          if (!o) { o = { corpi:[] }; g.traverse(x => { if (x.isBone && ['pelvis','hand_l','hand_r'].includes(x.name)) o[x.name] = x; if (x.isSkinnedMesh) o.corpi.push(x); }); M.ossa.set(g, o); }
          if (!o.pelvis || !o.hand_l || !o.hand_r) continue;
          const b = o.pelvis.matrixWorld.elements, riga = [g.name.slice(10), s.secondi, s.fase];
          for (const mano of [o.hand_l, o.hand_r]) { const e = mano.matrixWorld.elements; riga.push(e[12]-b[12], e[13]-b[13], e[14]-b[14]); }
          esito.mani.push(riga);
          const disegnato = s.fase === 'secco' && o.corpi.find(x => x.visible && x.skeleton);
          if (disegnato) {
            g.updateMatrixWorld(true);
            // le ossa sono quelle dello scheletro del corpo che si vede, non le prime trovate nel gruppo
            const scheletri = (M.scheletri ??= new Map());
            let ossa = scheletri.get(disegnato.skeleton);
            if (!ossa) { ossa = {}; for (const x of disegnato.skeleton.bones) if (OSSA_SECCO.includes(x.name)) ossa[x.name] = x; scheletri.set(disegnato.skeleton, ossa); }
            if (OSSA_SECCO.every(n => ossa[n])) {
              const a = {}; for (const n of OSSA_SECCO) a[n] = dove(ossa[n]);
              a.manoL = a.hand_l; a.manoR = a.hand_r; a.bacino = a.pelvis;
              a.nome = g.name.slice(10)+' ('+a.pelvis.map(x => x.toFixed(2)).join(', ')+')';
              a.testa = [a.head[0], a.head[1]+.09, a.head[2]];
              a.arti = [[a.upperarm_l, a.lowerarm_l], [a.lowerarm_l, a.manoL], [a.upperarm_r, a.lowerarm_r], [a.lowerarm_r, a.manoR]];
              // lo stesso atleta può avere due corpi (quello da primo piano e quello normale): ne basta uno
              a.chi = g.name;
              if (!sulBordo.some(b => b.chi === a.chi)) sulBordo.push(a);
            }
          }
          let triangoli = 0; for (const x of o.corpi) if (x.visible && x.geometry.index) triangoli = Math.max(triangoli, x.geometry.index.count/3);
          M.v.set(b[12], b[13]+.4, b[14]).project(camera);
          if (M.v.z < 1 && Math.abs(M.v.x) < 1 && Math.abs(M.v.y) < 1) {
            const u = M.atleti.get(g);
            if (u && u[0] !== triangoli) { M.conto.atleti++; if (u[2] === triangoli && s.secondi-u[1] < .5) M.conto.ripensamentiAtleti++; M.atleti.set(g, [triangoli, s.secondi, u[0]]); }
            else if (!u) M.atleti.set(g, [triangoli, s.secondi, -1]);
          } else M.atleti.delete(g);
        }
        if (sulBordo.length) {
          secco.quadri++; secco.atleti = Math.max(secco.atleti, sulBordo.length);
          for (const a of sulBordo) {
            for (const [da, al] of a.arti) secco.testa = Math.min(secco.testa, puntoSegmento(a.testa, da, al));
            secco.braccia = Math.min(secco.braccia, segmenti(...a.arti[1], ...a.arti[3]), segmenti(...a.arti[1], ...a.arti[2]), segmenti(...a.arti[3], ...a.arti[0]));
            // una mano sopra la testa: chi fa le circonduzioni
            if (Math.max(a.manoL[1], a.manoR[1]) > a.head[1]+.25) secco.alta++;
            for (const b of sulBordo) if (b !== a) for (const [da, al] of [a.arti[1], a.arti[3]]) {
              let d = Math.min(puntoSegmento(b.testa, da, al), segmenti(da, al, b.bacino, b.spine_03));
              for (const [da2, al2] of b.arti) d = Math.min(d, segmenti(da, al, da2, al2));
              if (d < secco.vicini) { secco.vicini = d; secco.chi = `${a.nome} e ${b.nome} a ${s.secondi.toFixed(2)} s`; }
            }
          }
        }
      }
      esito.secco = M.secco;
      return esito;
    }, [DENTRO]);
    if (stato.secco) secco = stato.secco;
    for (const i of stato.inquadrature) inquadrature.push(i);
    // l'ultima inquadratura del blocco continua nel blocco dopo: i conti stanno nella pagina, qui arriva la copia aggiornata
    if (!stato.inquadrature.length && inquadrature.length) Object.assign(inquadrature.at(-1), await page.evaluate(() => window.__prepartita.conto));
    for (const [nome, t, fase, ...p] of stato.mani) (mani[nome] ??= []).push([t, fase, p]);
    disegnati.push(...stato.disegnati);
  }
  Object.assign(inquadrature.at(-1), await page.evaluate(() => window.__prepartita.conto));
  assert.deepEqual(errori, []);

  // 2 e 3. Tifosi e dettaglio.
  assert.ok(inquadrature.length >= 12, `Il filmato ha almeno dodici inquadrature, trovate ${inquadrature.length}`);
  assert.ok(inquadrature.every(i => typeof i.chiave === 'string'), 'Ogni fotogramma del filmato appartiene a un\'inquadratura con la sua tribuna');
  for (const i of inquadrature) {
    const dove = `${i.chiave} (${i.da.toFixed(1)}-${i.a.toFixed(1)} s)`;
    assert.equal(i.cambi, 0, `${dove}: ${i.cambi} tifosi compaiono o spariscono in mezzo allo schermo senza uno stacco (${i.peggiore} in un fotogramma a ${i.quando?.toFixed(2)} s)`);
    assert.equal(i.forzati, 0, `${dove}: la tribuna è stata ridotta a metà inquadratura`);
    assert.equal(i.soglie.length, 1, `${dove}: i posti occupati si decidono una volta sola`);
  }
  const somma = campo => inquadrature.reduce((s, i) => s+i[campo], 0);
  assert.ok(inquadrature.find(i => i.chiave.startsWith('tribuna')).tifosi[0] >= 200, 'La prima inquadratura è sulla tribuna piena');
  // In ogni primo piano con la tribuna alle spalle restano dei tifosi (prima della v2.75 erano fra 60 e 85).
  for (const fase of ['ingresso','presentazione','cinque']) for (const i of inquadrature.filter(i => i.chiave.startsWith(fase)))
    assert.ok(i.tifosi[1] >= (qualita === 'fluida' ? 30 : 40), `${i.chiave}: solo ${i.tifosi[1]} tifosi alle spalle degli atleti`);
  // Misurati: da 22 a 64 ripensamenti dei modelli dei tifosi secondo l'impianto (742 prima) e 8-10 degli atleti.
  assert.ok(somma('ripensamenti') <= 150, `Il modello dei tifosi va avanti e indietro ${somma('ripensamenti')} volte`);
  assert.ok(somma('ripensamentiAtleti') <= 30, `Il dettaglio degli atleti va avanti e indietro ${somma('ripensamentiAtleti')} volte`);

  // 4. Mani.
  const salti = []; let passi = 0;
  for (const [nome, righe] of Object.entries(mani)) for (const m of [0, 3]) {
    const v = righe.map((r, j) => j && r[0]-righe[j-1][0] < .04 && r[1] === righe[j-1][1] ? 100*Math.hypot(r[2][m]-righe[j-1][2][m], r[2][m+1]-righe[j-1][2][m+1], r[2][m+2]-righe[j-1][2][m+2]) : null);
    let inizioFase = -Infinity;
    for (let j = 1; j < righe.length; j++) {
      if (righe[j][1] !== righe[j-1][1] || righe[j][0]-righe[j-1][0] >= .04) inizioFase = righe[j][0];
      const vicini = [v[j-3], v[j-2], v[j-1], v[j+1], v[j+2], v[j+3]];
      if (v[j] === null || vicini.some(x => x === null || x === undefined) || righe[j][0]-inizioFase < DOPO_LA_FASE) continue;
      passi++;
      if (v[j] > SALTO && v[j] > ISOLATO*Math.max(...vicini)) salti.push({ nome, mano:m ? 'destra' : 'sinistra', t:+righe[j][0].toFixed(2), fase:righe[j][1], cm:+v[j].toFixed(1) });
    }
  }
  const durata = MONTAGGIO_SENZA_VOCI.reduce((somma, p) => somma + p.durata, 0);
  assert.ok(passi/durata > 20000/DURATA_PREGARA, `Mani seguite per ${passi} fotogrammi in ${durata} s`);
  assert.deepEqual(salti, [], `${salti.length} salti di una mano in un fotogramma solo`);

  // 4 bis. Riscaldamento a secco (v2.83): esercizi a braccia tese, senza toccare se stessi né i vicini. Misurati sul corpo
  // disegnato: 47 cm fra le braccia di due vicini, 22 fra le due braccia di chi fa gli slanci, 30 fra un braccio e la testa.
  assert.ok(secco && secco.quadri >= 120 && secco.atleti >= 8, `Riscaldamento a secco: ${secco?.atleti} atleti seguiti per ${secco?.quadri} fotogrammi`);
  assert.ok(secco.vicini >= .40, `A secco le braccia di due vicini arrivano a ${(secco.vicini*100).toFixed(0)} cm: ${secco.chi}`);
  assert.ok(secco.braccia >= .15, `A secco un braccio passa a ${(secco.braccia*100).toFixed(0)} cm dall'altro`);
  assert.ok(secco.testa >= .20, `A secco un braccio passa a ${(secco.testa*100).toFixed(0)} cm dal centro della testa`);
  assert.ok(secco.alta >= secco.quadri, `A secco si vedono le circonduzioni: una mano sopra la testa in ${secco.alta} pose su ${secco.quadri} fotogrammi`);

  // 5. Limiti dell'iPhone.
  assert.ok(disegnati.length > 100);
  const peggio = campo => disegnati.reduce((a, b) => b[campo] > a[campo] ? b : a);
  assert.ok(peggio('chiamate').chiamate < 100, `${peggio('chiamate').chiamate} oggetti disegnati a ${peggio('chiamate').t.toFixed(1)} s`);
  assert.ok(peggio('triangoli').triangoli < 150000, `${peggio('triangoli').triangoli} triangoli a ${peggio('triangoli').t.toFixed(1)} s`);

  console.log(JSON.stringify({ prova:'prepartita-fluido', qualita:qualita || 'predefinita', piscina:piscina || 'predefinita', inquadrature:inquadrature.length,
    cimaPareteMetri:parete, tifosiCheCambianoInMezzoAlloSchermo:somma('cambi'), tribunaRidottaAMetaInquadratura:somma('forzati'),
    tifosiPerInquadratura:Object.fromEntries(inquadrature.map(i => [i.chiave+'@'+i.da.toFixed(0), i.tifosi.join('-')])),
    cambiDiModelloDeiTifosi:somma('modelli'), ripensamentiDeiTifosi:somma('ripensamenti'), cambiDiDettaglioDegliAtleti:somma('atleti'), ripensamentiDegliAtleti:somma('ripensamentiAtleti'),
    aSecco:{ atleti:secco.atleti, fotogrammi:secco.quadri, viciniCm:Math.round(secco.vicini*100), bracciaCm:Math.round(secco.braccia*100), testaCm:Math.round(secco.testa*100), maniAlte:secco.alta },
    fotogrammiDelleMani:passi, saltiDelleMani:salti.length, fotogrammiDisegnati:disegnati.length,
    massimoOggetti:peggio('chiamate').chiamate, massimoTriangoli:peggio('triangoli').triangoli }));
} finally { await browser.close(); await server.httpServer.close(); }

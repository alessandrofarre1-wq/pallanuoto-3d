// PREPARTITA: I DUE TIRI DEL RISCALDAMENTO (v2.82). Ale: «anche i tiri e i passaggi nel riscaldamento pre partita non erano
// fluidi… puoi mettere un alza e tiro con gol e poi un passaggio e tiro al volo con parata nell'inquadratura in cui ci sono i
// giocatori che si allenano al tiro». I due tiri sono registrati dal gioco vero (strumenti/registra-tiri-prepartita.mjs) e
// rimessi sugli atleti del filmato (grafica/pregara-tiri.js). Qui si controlla:
//  1. la registrazione: l'alza e tira finisce in porta, il tiro al volo no (passaggio, presa, tiro, parata in quest'ordine);
//  2. i tempi: il gol arriva prima che cominci il secondo tiro, la parata prima della fine della ripresa;
//  3. nel filmato vero, 60 fotogrammi al secondo: chi tira, chi passa, il portiere e la porta sono nel quadro; nessun corpo fa un
//     salto di un fotogramma; il pallone è nella mano di chi lo tiene, entra in porta nel primo tiro e non nel secondo;
//  4. meno di 100 oggetti disegnati e meno di 150.000 triangoli.
// node tests/prepartita-tiri.mjs [--misura]   (usa la build che c'è in dist, come prepartita-fluido)
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { Quaternion, Vector3 } from 'three';
import { FASI_PREGARA } from '../src/pregara-tempi.js';
import { TIRI_PREGARA, durataRipresa, eventiRipresa, figuraRipresa, latoRipresa, pallaRipresa, ruoliRipresa } from '../src/grafica/pregara-tiri.js';

const misura = process.argv.includes('--misura');
const HL = 12.5, PALO = 1.5, TRAVERSA = .9;
const cm = v => (v*100).toFixed(1);

// ---------- 1 e 2: la registrazione e i tempi ----------
const alza = eventiRipresa('alza'), volo = eventiRipresa('volo'), lato = latoRipresa('alza');
assert.equal(latoRipresa('volo'), lato, 'Le due riprese sono registrate verso la stessa porta');
assert.deepEqual(ruoliRipresa('alza').map(r => r.ruolo), ['tira','portiere']);
assert.deepEqual(ruoliRipresa('volo').map(r => r.ruolo), ['passa','tira','portiere']);
assert.ok(alza.comando < alza.tiro && alza.tiro < alza.gol, `Alza e tira: comando, tiro, gol (${JSON.stringify(alza)})`);
assert.ok(volo.comando < volo.passaggio && volo.passaggio < volo.presa && volo.presa < volo.tiro && volo.tiro < volo.parata && volo.gol == null,
  `Tiro al volo: comando, passaggio, presa, tiro, parata e nessun gol (${JSON.stringify(volo)})`);
const palla = { posto:new Vector3(), giro:new Quaternion() };
const inPorta = p => lato*p.x > HL && Math.abs(p.z) < PALO && p.y < TRAVERSA;
pallaRipresa('alza', alza.gol+.03, 1, palla);
assert.ok(inPorta(palla.posto), `Alza e tira: al gol il pallone è in porta (${palla.posto.x.toFixed(2)}, ${palla.posto.y.toFixed(2)}, ${palla.posto.z.toFixed(2)})`);
for (let t = volo.tiro; t <= durataRipresa('volo'); t += 1/60) {
  pallaRipresa('volo', t, 1, palla);
  assert.ok(!inPorta(palla.posto), `Tiro al volo: il pallone non entra (a ${t.toFixed(2)} s è in ${palla.posto.x.toFixed(2)}, ${palla.posto.z.toFixed(2)})`);
}
{ const f = {}; pallaRipresa('volo', volo.parata, 1, palla); figuraRipresa('volo', 2, volo.parata, 1, f);
  const d = Math.hypot(palla.posto.x-f.x, palla.posto.z-f.z);
  assert.ok(d < 1.7, `Tiro al volo: alla parata il pallone è dal portiere (a ${cm(d)} cm)`); }
// nessun atleta registrato si sposta a scatti (30 fotogrammi al secondo: 20 cm sono 6 m/s)
for (const nome of ['alza','volo']) ruoliRipresa(nome).forEach((r, i) => {
  const a = {}, b = {};
  for (let t = 1/30; t <= durataRipresa(nome); t += 1/30) {
    figuraRipresa(nome, i, t-1/30, 1, a); figuraRipresa(nome, i, t, 1, b);
    const passo = Math.hypot(b.x-a.x, b.z-a.z);
    assert.ok(passo < .2, `${nome}, ${r.ruolo}: ${cm(passo)} cm in un fotogramma a ${t.toFixed(2)} s`);
  }
});
const acqua = FASI_PREGARA.find(f => f.fase === 'acqua'), inizioAcqua = FASI_PREGARA.slice(0, FASI_PREGARA.indexOf(acqua)).reduce((s, f) => s+f.durata, 0);
const T = TIRI_PREGARA, stacco = inizioAcqua+T.taglio, durataTiri = acqua.durata-T.taglio;
const quandoGol = 2*alza.comando+alza.gol-alza.comando, quandoParata = T.volo+volo.parata;   // secondi dallo stacco
assert.ok(quandoGol+.3 < T.volo+volo.comando, `Il gol (${quandoGol.toFixed(2)} s) si vede prima che parta il secondo tiro (${(T.volo+volo.comando).toFixed(2)} s)`);
assert.ok(quandoParata+.8 < durataTiri, `Dopo la parata (${quandoParata.toFixed(2)} s) resta quasi un secondo di ripresa (${durataTiri} s)`);
assert.ok(T.volo+durataRipresa('volo') >= durataTiri, 'La registrazione del tiro al volo dura fino alla fine della ripresa');

// ---------- 3 e 4: il filmato vero ----------
const server = await preview({ logLevel:'error', preview:{ host:'127.0.0.1', port:4198 } });
const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  for (const [larghezza, altezza] of [[844, 390], [1024, 768]]) {
    const page = await browser.newPage({ viewport:{ width:larghezza, height:altezza }, isMobile:true, hasTouch:true });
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
    const clic = s => page.locator(s).first().click({ force:true });
    await clic('#vHome [data-va="squadre"]');
    await clic('#vSquadre .m-cta');
    await clic('#giocaConPregara');
    await page.waitForFunction(() => { window.avanzaPrepartita(false, 100); return window.__pallanuoto.pregara.stato()?.secondi > 0; }, null, { polling:100, timeout:60000 });
    // fino a poco prima dello stacco a passi lunghi, poi 60 fotogrammi al secondo
    await page.waitForFunction(fino => { for (let k = 0; k < 20; k++) { if (window.__pallanuoto.pregara.stato().secondi >= fino) return true; window.avanzaPrepartita(false, 1000/30); } return false; }, stacco-.5, { polling:100, timeout:120000 });
    const righe = [], disegni = [];
    let fine = false;
    while (!fine) {
      const r = await page.evaluate(([stacco, fineFase, HL, PALO, TRAVERSA]) => {
        const H = window.__pallanuoto, camera = H.camera; let scena = H.ball3d; while (scena.parent) scena = scena.parent;
        const M = (window.__tiri ??= { ossa:new Map(), v:camera.position.clone(), n:0 });
        const out = { fine:false, righe:[], disegni:[] }, NOMI = ['pelvis','head','hand_l','hand_r'];
        const visto = (x, y, z) => { M.v.set(x, y, z).project(camera); return M.v.z < 1 && Math.abs(M.v.x) < 1 && Math.abs(M.v.y) < 1; };
        for (let k = 0; k < 30; k++) {
          const s0 = H.pregara.stato(); if (!s0 || s0.secondi >= fineFase-.05) { out.fine = true; break; }
          const disegna = s0.secondi > stacco && M.n%15 === 7; M.n++;
          window.avanzaPrepartita(disegna, 1000/60);
          const s = H.pregara.stato(); if (!s || s.fase !== 'acqua') { out.fine = true; break; }
          if (disegna) out.disegni.push([s.secondi, H.renderer.info.render.calls, H.renderer.info.render.triangles]);
          if (s.secondi < stacco+.02) continue;
          camera.updateMatrixWorld(true);
          const pregara = scena.getObjectByName('Pregara'), riga = { t:s.secondi, atleti:{}, palloni:[], porta:true };
          for (const g of pregara.children) {
            const ruolo = g.userData.tiro; if (!ruolo) continue;
            let o = M.ossa.get(g);
            if (!o) { o = {}; g.traverse(x => { if (x.isBone && NOMI.includes(x.name)) o[x.name] = x; }); M.ossa.set(g, o); }
            const e = n => { const m = o[n].matrixWorld.elements; return [m[12], m[13], m[14]]; }, testa = e('head');
            riga.atleti[ruolo] = { bacino:e('pelvis'), testa, manoS:e('hand_l'), manoD:e('hand_r'), visto:g.visible && visto(...testa) };
          }
          const lotto = scena.getObjectByName('Palloni delle stazioni di riscaldamento'), a = lotto.instanceMatrix.array;
          for (let i = 0; i < lotto.count; i++) riga.palloni.push([a[i*16+12], a[i*16+13], a[i*16+14]]);
          const versoPorta = Math.sign(camera.position.x) || -1;
          riga.lato = versoPorta;
          for (const z of [-PALO, PALO]) for (const y of [0, TRAVERSA]) if (!visto(versoPorta*HL, y, z)) riga.porta = false;
          out.righe.push(riga);
        }
        return out;
      }, [stacco, inizioAcqua+acqua.durata, HL, PALO, TRAVERSA]);
      righe.push(...r.righe); disegni.push(...r.disegni); fine = r.fine;
    }
    assert.deepEqual(errori, [], `Nessun errore nella pagina: ${errori.join(' | ')}`);
    assert.ok(righe.length > 60*(durataTiri-.3), `La ripresa dei tiri è stata seguita per intero (${righe.length} fotogrammi)`);
    const porta = righe[0].lato, casa = Object.keys(righe[0].atleti).map(k => k.split(':')).find(([ruolo, squadra]) => ruolo === 'portiere' && righe[0].atleti[ruolo+':'+squadra].visto)?.[1];
    assert.ok(casa != null, 'Il portiere della squadra ripresa è nel quadro allo stacco');
    const di = (riga, ruolo) => riga.atleti[ruolo+':'+casa], sec = riga => riga.t-stacco;
    for (const ruolo of ['alza','passa','volo','portiere']) assert.ok(di(righe[0], ruolo), `Nel filmato c'è chi fa «${ruolo}»`);
    // nel quadro: la porta e il portiere sempre; chi tira dall'inizio a dopo il gol; chi passa e chi tira al volo dal passaggio alla parata
    const fuori = (ruolo, da, a) => righe.filter(r => sec(r) >= da && sec(r) <= a && !di(r, ruolo).visto).length;
    assert.equal(righe.filter(r => !r.porta).length, 0, `${larghezza}×${altezza}: la porta è sempre tutta nel quadro`);
    assert.equal(fuori('portiere', 0, durataTiri), 0, `${larghezza}×${altezza}: il portiere è sempre nel quadro`);
    assert.equal(fuori('alza', 0, quandoGol+.3), 0, `${larghezza}×${altezza}: chi fa l'alza e tira è nel quadro fino al gol`);
    assert.equal(fuori('passa', T.volo, T.volo+volo.passaggio+.2), 0, `${larghezza}×${altezza}: chi passa è nel quadro fino al passaggio`);
    assert.equal(fuori('volo', T.volo, quandoParata+.3), 0, `${larghezza}×${altezza}: chi tira al volo è nel quadro fino alla parata`);
    // nessun salto: un fotogramma in cui il bacino o la testa fanno più di SALTO cm e più di tre volte i sei fotogrammi vicini
    const SALTO = { bacino:.035, testa:.05, manoS:.12, manoD:.12 };
    let peggiore = { v:0 };
    for (const ruolo of ['alza','passa','volo','portiere']) for (const parte of Object.keys(SALTO)) {
      const passi = righe.map((r, n) => n ? Math.hypot(...di(r, ruolo)[parte].map((v, i) => v-di(righe[n-1], ruolo)[parte][i])) : 0);
      for (let n = 4; n < passi.length-4; n++) {
        const vicini = Math.max(...passi.slice(n-3, n), ...passi.slice(n+1, n+4));
        if (passi[n] > peggiore.v && passi[n] > 3*vicini) peggiore = { v:passi[n], ruolo, parte, t:sec(righe[n]), vicini };
        assert.ok(!(passi[n] > SALTO[parte] && passi[n] > 3*vicini),
          `${ruolo}, ${parte}: salto di ${cm(passi[n])} cm in un fotogramma a ${sec(righe[n]).toFixed(2)} s dallo stacco (i vicini ${cm(vicini)} cm)`);
      }
    }
    // il pallone: in mano finché la registrazione lo dice in mano, in porta dopo il gol del primo tiro, mai in porta dopo
    const versoFilm = porta*lato;       // +1 se la porta ripresa è quella della registrazione
    const vicino = (riga, punto) => Math.min(...riga.palloni.map(p => Math.hypot(p[0]-punto[0], p[1]-punto[1], p[2]-punto[2])));
    let manoPeggiore = 0;
    const tieni = (nome, tempo, ruoli) => {
      for (const r of righe) {
        const t = tempo(sec(r)); if (t == null) continue;
        // in mano da un fotogramma della registrazione prima a uno dopo: nell'istante della presa il pallone sta ancora arrivando
        const chi = [-1/30, 1/30, 0].map(d => pallaRipresa(nome, Math.max(0, t+d), versoFilm, palla).tiene);
        if (chi[2] < 0 || chi[0] !== chi[2] || chi[1] !== chi[2]) continue;
        const a = di(r, ruoli[palla.tiene]), mano = ruoliRipresa(nome)[palla.tiene].mano === 'S' ? a.manoS : a.manoD, d = vicino(r, mano);
        manoPeggiore = Math.max(manoPeggiore, d);
        assert.ok(d < .3, `${nome}: a ${sec(r).toFixed(2)} s il pallone è a ${cm(d)} cm dalla mano di chi lo tiene`);
      }
    };
    tieni('alza', s => s > 2*alza.comando && s < durataRipresa('alza')+alza.comando ? s-alza.comando : null, ['alza','portiere']);
    tieni('volo', s => s >= T.volo ? s-T.volo : null, ['passa','volo','portiere']);
    const dentro = r => r.palloni.some(p => porta*p[0] > HL && Math.abs(p[2]) < PALO && p[1] < TRAVERSA);
    assert.ok(righe.some(r => sec(r) > quandoGol && sec(r) < quandoGol+.3 && dentro(r)), 'Nel filmato l\'alza e tira finisce in porta');
    assert.ok(!righe.some(r => sec(r) > T.volo+volo.tiro && dentro(r) && r.palloni.filter(p => porta*p[0] > HL && Math.abs(p[2]) < PALO && p[1] < TRAVERSA).length > 1),
      'Nel filmato il tiro al volo non entra');
    const chiamate = Math.max(...disegni.map(d => d[1])), triangoli = Math.max(...disegni.map(d => d[2]));
    assert.ok(disegni.length >= 10, 'La ripresa dei tiri è stata disegnata');
    assert.ok(chiamate < 100 && triangoli < 150000, `${larghezza}×${altezza}: ${chiamate} oggetti disegnati e ${triangoli} triangoli (limiti 100 e 150.000)`);
    if (misura) console.log(`${larghezza}×${altezza}: ${righe.length} fotogrammi · salto isolato più grande ${cm(peggiore.v)} cm (${peggiore.ruolo} ${peggiore.parte} a ${peggiore.t?.toFixed(2)} s, vicini ${cm(peggiore.vicini ?? 0)}) · pallone dalla mano al massimo ${cm(manoPeggiore)} cm · ${chiamate} oggetti, ${triangoli} triangoli`);
    await page.close();
  }
  console.log(`OK I DUE TIRI DEL RISCALDAMENTO: alza e tira con gol a ${quandoGol.toFixed(2)} s dallo stacco, tiro al volo parato a ${quandoParata.toFixed(2)} s; tutti nel quadro, nessun salto, pallone in mano`);
} finally { await browser.close(); await server.close(); }

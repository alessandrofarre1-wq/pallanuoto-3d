import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { FASI_PREGARA } from '../src/pregara.js';

const cartella = process.argv.find(arg => arg.startsWith('--foto='))?.slice(7);
if (cartella) mkdirSync(cartella, { recursive:true });
const server = await createServer({ logLevel:'error', server:{ host:'127.0.0.1', port:0, hmr:false, watch:null } });
await server.listen();
const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'] });
try {
  const page = await browser.newPage({ viewport:{ width:720, height:440 }, deviceScaleFactor:1 });
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    localStorage.setItem('pallanuoto-qualita', 'fluida');
  });
  const origine=server.resolvedUrls.local[0];
  if (cartella) {
    await page.goto(origine, { waitUntil:'commit',timeout:120000 });
    await page.waitForFunction(() => window.__pallanuoto?.modelloPronto, null, { polling:100,timeout:180000 });
  } else {
    const html=readFileSync(new URL('../index.html',import.meta.url),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
      .replace('</head>','<script type="module" src="/@vite/client"></script></head>');
    await page.route('**/pregara-bordo.html',route=>route.fulfill({ contentType:'text/html', body:html }));
    await page.goto(new URL('pregara-bordo.html',origine).href);
    await page.evaluate(async () => { window.corpoInProva=await import('/src/grafica/corpo.js'); });
    await page.waitForFunction(() => window.corpoInProva.modelloPronto, null, { polling:100, timeout:90000 });
  }
  let inizioFase = 0;
  const sceneBordo = [];
  for (const { fase, durata } of FASI_PREGARA) {
    if (fase === 'tuffo' || fase === 'uscita') sceneBordo.push({ fase, durata, inizio:inizioFase });
    inizioFase += durata;
  }
  // Le due persone hanno gambe di spinta opposte e tempi di preparazione diversi.
  for (const indice of cartella ? [0] : [0,1]) {
    const { fasi, immagini, nome } = await page.evaluate(async ({ conFoto, sceneBordo, indice }) => {
      const { preparaFiguranti, posizionaPregara } = await import('/src/grafica/pregara-coreografia.js');
      const { animaFigurante } = await import('/src/grafica/pregara-animazioni.js');
      const { attaccaCorpo, aggiornaColori } = await import('/src/grafica/corpo.js');
      const { VIS } = await import('/src/scala-grafica.js');
      let squadra, Gruppo, scena;
      if (conFoto) {
        const { newMatch }=await import('/src/menu.js');
        newMatch(false);
        squadra=window.__pallanuoto.teams[0];
        Gruppo=squadra.players[0].mesh.g.constructor;
        scena=await import('/src/grafica/scena.js');
      } else {
        const { rosa, squadra:schedaSquadra }=await import('/src/dati/rose.js');
        const { profiloCostume }=await import('/src/grafica/costumi.js');
        const convocati=rosa('ITA');
        squadra={ ...schedaSquadra('ITA'), idx:0, dir:1, rosa:convocati, players:convocati.slice(0,7).map(scheda=>({ scheda })),
          calottina:{cal:0xfbfbf7,testo:'#222'}, profiloCostume:profiloCostume('ITA') };
        ({ Group:Gruppo }=await import('/node_modules/three/build/three.module.js'));
      }
      const atleta = preparaFiguranti(squadra)[indice];
      atleta.num = atleta.scheda.num;
      const colori = { costume:squadra.costume, profiloCostume:squadra.profiloCostume,
        calottina:atleta.isGK?0xd62828:squadra.calottina.cal, paraorecchie:atleta.isGK?0xf2f2ee:squadra.calottina.cal,
        testo:atleta.isGK?'#fff':squadra.calottina.testo };
      const rig = { g:new Gruppo(), riserva:true, vecchi:[] };
      rig.g.scale.setScalar(VIS);
      attaccaCorpo(rig, colori, atleta.num, indice+1);
      aggiornaColori(rig, colori, atleta.num, atleta.scheda.profilo);
      atleta.mesh = rig;
      if (conFoto) {
        scena.scene.add(rig.g);
        for (const p of window.__pallanuoto.allPlayers) p.mesh.g.visible=false;
        scena.renderer.setPixelRatio(1);
      }
      const C = rig.corpo, O = C.ossa, v = rig.g.position.clone(), normale=v.clone(), scala=v.clone(), q=rig.g.quaternion.clone();
      const punti = { testa:O.testa, torace:C.radice.getObjectByName('spine_03'), bacino:O.bacino,
        ginocchioD:O.gambaD, ginocchioS:O.gambaS, piedeD:O.piedeD, piedeS:O.piedeS,
        puntaD:O.puntaD, puntaS:O.puntaS, palmoD:C.prese.D, palmoS:C.prese.S };
      const fasi = {}, immagini = [];
      function misura(fase, u, t) {
        posizionaPregara(atleta, fase, u, t);
        animaFigurante(atleta, t, 1/60);
        const r = { u, locale:atleta.tuffo??atleta.uscita??u };
        for (const [nome, osso] of Object.entries(punti)) r[nome]=osso.getWorldPosition(v).toArray();
        for (const lato of ['D','S']) {
          const presa=C.prese[lato];
          normale.copy(C.normaliPrese[lato]).applyQuaternion(presa.getWorldQuaternion(q));
          presa.getWorldPosition(v).addScaledVector(normale, -C.distanzeSuperficiePrese[lato]*presa.getWorldScale(scala).x);
          r['superficie'+lato]=v.toArray();
        }
        return r;
      }
      const istanti = { tuffo:[.08,.24,.42,.55,.72,.83], uscita:[.14,.33,.51,.67,.78,.94] };
      for (const { fase, inizio, durata } of sceneBordo) {
        const pose = istanti[fase];
        for (let i=0;i<24;i++) misura(fase,0,inizio);
        const righe = fasi[fase] = [];
        let foto=0;
        for (let frame=0;frame<=60*durata;frame++) {
          const t=inizio+frame/60, r=misura(fase,frame/(60*durata),t);
          righe.push(r);
          if (!conFoto || foto>=pose.length || r.locale<pose[foto]) continue;
          const {camera, renderer, scene, animateWater}=scena;
          camera.fov=35;
          camera.position.set(atleta.x+5.25,2.1,11.38);
          camera.lookAt(atleta.x,.68,11.70);
          camera.updateProjectionMatrix();
          animateWater(t);
          renderer.render(scene,camera);
          immagini.push({ nome:fase+'-'+String(Math.round(pose[foto++]*100)).padStart(2,'0'), jpeg:renderer.domElement.toDataURL('image/jpeg',.9) });
        }
      }
      return {fasi,immagini,nome:atleta.scheda.nome};
    }, { conFoto:Boolean(cartella), sceneBordo, indice });
    const misure=process.argv.find(arg=>arg.startsWith('--dati='))?.slice(7);
    if (misure) writeFileSync(indice===0?misure:misure.replace(/(\.json)?$/,'.'+indice+'.json'),JSON.stringify(fasi));
    if (cartella) {
      for (const {nome,jpeg} of immagini) writeFileSync(join(cartella,nome+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'));
      writeFileSync(join(cartella,'pose.json'),JSON.stringify(fasi));
    }
    const bordo=12.5, coperta=.31;
    const {tuffo,uscita}=fasi;
    const tra=(righe,inizio,fine)=>righe.filter(r=>r.locale>=inizio&&r.locale<=fine);
    const distanza=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
    const escursione=(righe,punto)=>Math.max(...righe.flatMap(r=>righe.map(s=>distanza(r[punto],s[punto]))));
    const ingresso=punto=>tuffo.findIndex(r=>r.locale>.35 && r[punto][1]<0);
    const carico=tra(tuffo,.06,.30), spinta=tra(uscita,.28,.58);
    const primaGinocchio=[],primoPiede=[];
    function altezzaSulCiglio(a,b) {
      if ((a[2]-bordo)*(b[2]-bordo)>0 || a[2]===b[2]) return Infinity;
      const quota=(bordo-a[2])/(b[2]-a[2]);
      return a[1]+quota*(b[1]-a[1]);
    }
    for (const s of ['D','S']) {
      assert.ok(escursione(carico,'punta'+s)<.015, 'Punta '+s+' scivola durante il carico');
      assert.ok(carico.every(r=>Math.abs(r['punta'+s][1]-coperta)<.065 && r['punta'+s][2]>=bordo), 'Punta '+s+' fuori appoggio');
      assert.ok(escursione(spinta,'superficie'+s)<.015, 'Palmo '+s+' scivola sulla coperta');
      assert.ok(spinta.every(r=>Math.abs(r['superficie'+s][1]-coperta)<.03 && r['superficie'+s][2]>=bordo), 'Mano '+s+' fuori appoggio');
      const mano=ingresso('palmo'+s),testa=ingresso('testa'),torace=ingresso('torace'),piede=ingresso('punta'+s);
      assert.ok(mano>=0 && mano<testa && testa<torace && torace<piede, 'Ordine d’ingresso in acqua, lato '+s);
      const raccordo=tra(tuffo,.80,1),palmo='palmo'+s;
      assert.ok(raccordo.slice(1).every((r,i)=>distanza(r[palmo],raccordo[i][palmo])<.12),
        'Il palmo '+s+' scatta nel raccordo tra il tuffo e la prima bracciata');
      for (const [nome,dest] of [['ginocchio',primaGinocchio],['piede',primoPiede]]) {
        const i=uscita.findIndex(r=>r[nome+s][2]>=bordo);
        assert.ok(i>0 && uscita[i][nome+s][1]>=coperta+.04,'In risalita '+nome+' '+s+' attraversa il bordo sotto il piano');
        dest.push(i);
      }
      const tibia=Math.min(...uscita.map(r=>altezzaSulCiglio(r['ginocchio'+s],r['piede'+s])));
      assert.ok(uscita.filter(r=>r['punta'+s][2]>=bordo).every(r=>r['punta'+s][1]>=coperta), 'La punta '+s+' attraversa la coperta');
      assert.ok(tibia>=coperta+.03, 'Durante la risalita la tibia '+s+' interseca la banchina a y='+tibia.toFixed(3));
    }
    assert.ok(Math.min(...primaGinocchio)<Math.min(...primoPiede), 'Un ginocchio deve anticipare il primo piede nella risalita');
    for (const [fase, righe] of Object.entries(fasi)) {
      for (const punto of ['testa','bacino','palmoD','palmoS','puntaD','puntaS']) {
        const passo=Math.max(...righe.slice(1).map((r,i)=>distanza(r[punto],righe[i][punto])));
        assert.ok(passo<.19, fase+' '+punto+' si sposta di '+passo.toFixed(3)+' m in un fotogramma a 60 Hz');
      }
    }
    console.log(nome+' · Carico, ingresso in acqua, appoggi in risalita e continuità verificati su '+(tuffo.length+uscita.length)+' pose del GLB.');
  }
} finally {
  await browser.close();
  await server.close();
}

import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { CIMASA, GRIGLIA, SEMILARGHEZZA_VASCA, QUOTA_PIANO_VASCA, quotaBordo } from '../src/grafica/profilo-bordo.js';
import { FASI_PREGARA } from '../src/pregara.js';

assert.equal(quotaBordo(-.01),-Infinity);
assert.ok(Math.abs(quotaBordo(.0175)-.3475)<1e-8,'Lo smusso unisce le due quote della cimasa');
assert.deepEqual([.20,.41,.52,.70].map(quotaBordo),[CIMASA[3][1],QUOTA_PIANO_VASCA,GRIGLIA.quota,QUOTA_PIANO_VASCA]);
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
      const { SEMILARGHEZZA_VASCA, quotaBordo }=await import('/src/grafica/profilo-bordo.js');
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
      const punti = { spallaD:O.bracD,spallaS:O.bracS,gomitoD:O.avamD,gomitoS:O.avamS,testa:O.testa, torace:C.radice.getObjectByName('spine_03'), bacino:O.bacino,
        ginocchioD:O.gambaD, ginocchioS:O.gambaS, piedeD:O.piedeD, piedeS:O.piedeS,
        puntaD:O.puntaD, puntaS:O.puntaS, palmoD:C.prese.D, palmoS:C.prese.S };
      // Superficie realmente disegnata dal LOD di partita: il centro della
      // caviglia è circa otto centimetri sopra il pavimento e non misura la suola.
      let pelle;C.radice.traverse(mesh=>{if(mesh.isSkinnedMesh)pelle=mesh;});
      const rif=pelle.geometry.getAttribute('position');
      const usati=Array.from(new Set(pelle.geometry.index.array));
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
        {
          rig.g.updateMatrixWorld(true);
          r.suolaD=r.suolaS=r.pelleManoD=r.pelleManoS=r.margineCiglio=Infinity;
          r.distaccoPiedeD=r.distaccoPiedeS=r.distaccoManoD=r.distaccoManoS=10;
          for(const i of usati){
            pelle.localToWorld(pelle.getVertexPosition(i,v));
            const d=v.z-SEMILARGHEZZA_VASCA,dislivello=v.y-quotaBordo(Math.max(0,d));
            r.margineCiglio=Math.min(r.margineCiglio,Math.max(-d,dislivello));
            const x=rif.getX(i), lato=x<0?'D':'S';
            if(rif.getY(i)<.10){
              r['suola'+lato]=Math.min(r['suola'+lato],v.y);
              if(d>=0)r['distaccoPiede'+lato]=Math.min(r['distaccoPiede'+lato],dislivello);
            }
            if(Math.abs(x)>.72){
              r['pelleMano'+lato]=Math.min(r['pelleMano'+lato],v.y);
              if(d>=0)r['distaccoMano'+lato]=Math.min(r['distaccoMano'+lato],dislivello);
            }
          }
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
    const bordo=SEMILARGHEZZA_VASCA, coperta=CIMASA[3][1];
    const {tuffo,uscita}=fasi;
    const tra=(righe,inizio,fine)=>righe.filter(r=>r.locale>=inizio&&r.locale<=fine);
    const distanza=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
    const escursione=(righe,punto)=>Math.max(...righe.flatMap(r=>righe.map(s=>distanza(r[punto],s[punto]))));
    const ingresso=punto=>tuffo.findIndex(r=>r.locale>.35 && r[punto][1]<0);
    const carico=tra(tuffo,.06,.30), spinta=tra(uscita,.29,.78);
    // L'atleta ruota prima di lasciare la sponda. L'ordine di ingresso da
    // solo passava anche con il vecchio volo di quasi sette decimi.
    const alluceLibero = tuffo.findIndex(r=>['D','S'].every(s=>r['distaccoPiede'+s]>.015));
    const primoContatto = Math.min(ingresso('palmoD'),ingresso('palmoS'));
    assert.ok(alluceLibero>0 && primoContatto>alluceLibero);
    const stacco=tuffo[alluceLibero], voloSecondi=(primoContatto-alluceLibero)/60;
    assert.ok(stacco.torace[1]<stacco.bacino[1]-.08 && stacco.testa[1]<stacco.torace[1],
      'Il busto dirige le braccia verso la superficie mentre termina la spinta');
    assert.ok(voloSecondi>=.08 && voloSecondi<=.31,'Volo dalla cimasa: '+voloSecondi.toFixed(3)+' s');
    const ultimaPunta=Math.max(ingresso('puntaD'),ingresso('puntaS'));
    assert.ok((ultimaPunta-primoContatto)/60>.25,'Anche e piedi seguono le braccia nell’acqua');
    function altezzaSulCiglio(a,b) {
      if ((a[2]-bordo)*(b[2]-bordo)>0 || a[2]===b[2]) return Infinity;
      const quota=(bordo-a[2])/(b[2]-a[2]);
      return a[1]+quota*(b[1]-a[1]);
    }
    for (const s of ['D','S']) {
      assert.ok(carico.every(r=>Math.abs(r['distaccoPiede'+s])<.014),'La suola '+s+' deve essere caricata sulla cimasa prima dello stacco');
      assert.ok(escursione(carico,'punta'+s)<.015, 'Punta '+s+' scivola durante il carico');
      assert.ok(carico.every(r=>Math.abs(r['punta'+s][1]-coperta)<.065 && r['punta'+s][2]>=bordo), 'Punta '+s+' fuori appoggio');
      assert.ok(tuffo.every(r=>r['punta'+s][2]<bordo || r['punta'+s][1]>=coperta),
        'La punta '+s+' attraversa la coperta durante lo stacco');
      assert.ok(escursione(spinta,'superficie'+s)<.015, 'Palmo '+s+' scivola sulla coperta');
      assert.ok(spinta.every(r=>Math.abs(r['superficie'+s][1]-coperta)<.03 && r['superficie'+s][2]>=bordo), 'Mano '+s+' fuori appoggio');
      const angoloGomito=r=>{
        const e=r['gomito'+s],a=r['spalla'+s].map((x,i)=>x-e[i]),b=r['palmo'+s].map((x,i)=>x-e[i]);
        return Math.acos(Math.max(-1,Math.min(1,a.reduce((n,x,i)=>n+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)))));
      };
      const flesso=Math.min(...tra(uscita,.30,.62).map(angoloGomito)),esteso=Math.max(...tra(uscita,.74,.85).map(angoloGomito));
      assert.ok(esteso-flesso>.44, 'Il gomito '+s+' deve estendersi mentre il peso passa sul primo piede');
      const mano=ingresso('palmo'+s),testa=ingresso('testa'),torace=ingresso('torace'),piede=ingresso('punta'+s);
      assert.ok(mano>=0 && mano<testa && testa<torace && torace<piede, 'Ordine d’ingresso in acqua, lato '+s);
      const distensione=tra(tuffo,.58,.82),ginocchio='ginocchio'+s;
      assert.ok(distensione.slice(1).every((r,i)=>distanza(r[ginocchio],distensione[i][ginocchio])<.12),
        'Il ginocchio '+s+' cambia lato durante la transizione dall’appoggio alla gamba distesa');
      const raccordo=tra(tuffo,.80,1),palmo='palmo'+s;
      assert.ok(raccordo.slice(1).every((r,i)=>distanza(r[palmo],raccordo[i][palmo])<.12),
        'Il palmo '+s+' scatta nel raccordo tra il tuffo e la prima bracciata');
      for (const nome of ['ginocchio','piede']) {
        const i=uscita.findIndex(r=>r[nome+s][2]>=bordo);
        assert.ok(i>0 && uscita[i][nome+s][1]>=coperta+.04,'In risalita '+nome+' '+s+' attraversa il bordo sotto il piano');
      }
      const tibia=Math.min(...uscita.map(r=>altezzaSulCiglio(r['ginocchio'+s],r['piede'+s])));
      assert.ok(uscita.filter(r=>r['punta'+s][2]>=bordo).every(r=>r['punta'+s][1]>=coperta), 'La punta '+s+' attraversa la coperta');
      assert.ok(tibia>=coperta+.03, 'Durante la risalita la tibia '+s+' interseca la banchina a y='+tibia.toFixed(3));
    }
    const suPiastrella=distacco=>Math.abs(distacco)<.018;
    function piedeTraLeMani(r,lato){
      const punta=r['punta'+lato], mani=[r.superficieD,r.superficieS];
      const [sinistra,destra]=mani.map(p=>p[0]).sort((a,b)=>a-b);
      return suPiastrella(r['distaccoPiede'+lato]) && punta[2]>bordo+.10 &&
        punta[0]>sinistra+.055 && punta[0]<destra-.055 &&
        mani.every(p=>Math.abs(p[2]-punta[2])<.075);
    }
    const inAppoggio=lato=>uscita.findIndex(r=>r.locale>.55 && piedeTraLeMani(r,lato));
    const davanti=inAppoggio('D')>=0?'D':'S',dietro=davanti==='D'?'S':'D';
    const primo=inAppoggio(davanti);
    assert.ok(primo>0,'Il piede deve entrare sul bordo fra i palmi');
    const treAppoggi=uscita.slice(primo).filter(r=>piedeTraLeMani(r,davanti) &&
      suPiastrella(r.distaccoManoD) && suPiastrella(r.distaccoManoS));
    assert.ok(treAppoggi.length>=9,'La spinta delle due mani si sovrappone al carico del primo piede');
    const secondo=uscita.findIndex((r,i)=>i>primo && r['punta'+dietro][2]>bordo+.40 && suPiastrella(r['distaccoPiede'+dietro]));
    assert.ok(secondo>primo,'L’altra gamba deve raggiungere la piastrella dopo il trasferimento');
    assert.ok(uscita.slice(primo).every(r=>['D','S'].some(s=>r['punta'+s][2]>bordo && suPiastrella(r['distaccoPiede'+s]))),
      'Almeno una pianta sostiene il corpo fino alla posizione eretta');
    assert.ok(escursione(uscita.slice(primo+2,secondo),'punta'+davanti)<.020, 'Il primo piede scivola prima del cambio di carico');
    for(const fase of [tuffo,uscita])assert.ok(Math.min(...fase.map(r=>r.margineCiglio))>-.003,'La pelle del GLB penetra la cimasa, lo smusso o la griglia');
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

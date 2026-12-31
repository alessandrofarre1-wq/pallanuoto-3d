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
const args=cartella?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-gpu'];
const browser=await chromium.launch({args:[...args,'--mute-audio']});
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
    if (fase === 'tuffo' || fase === 'rientro') sceneBordo.push({ fase, durata, inizio:inizioFase });
    inizioFase += durata;
  }
  const piediAvanti=new Set();
  // Le due persone hanno gambe di spinta opposte e tempi di preparazione diversi.
  for (const indice of cartella ? [0] : [0,1]) {
    const { fasi, immagini, nome, regia } = await page.evaluate(async ({ conFoto, sceneBordo, indice }) => {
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
        squadra={ ...schedaSquadra('ITA'), idx:indice, dir:indice===0?1:-1, rosa:convocati, players:convocati.slice(0,7).map(scheda=>({ scheda })),
          calottina:{cal:0xfbfbf7,testo:'#222'}, profiloCostume:profiloCostume('ITA') };
        ({ Group:Gruppo }=await import('/node_modules/three/build/three.module.js'));
      }
      const atleta = preparaFiguranti(squadra)[indice];
      // Limiti di statura supportati da src/aspetto.js; le due squadre
      // coprono anche gli estremi di ritmo e lunghezza dell’ingresso.
      if(!conFoto)atleta.scheda={...atleta.scheda,profilo:{...atleta.scheda.profilo,heightScale:indice?1.15:.85}};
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
      const { creaCorde }=await import('/src/grafica/arena.js');
      const corde=creaCorde(new Gruppo(),15,SEMILARGHEZZA_VASCA);
      const matrice=corde.matrix.clone();
      corde.geometry.computeBoundingBox();
      const rotelle=corde.geometry.boundingBox;
      let laterale,fondo;
      for(let i=0;i<corde.count;i++){
        corde.getMatrixAt(i,matrice);
        const m=matrice.elements;
        if(Math.abs(m[0])>1 && m[14]>0)laterale={z:m[14],y:m[13]};
        if(Math.abs(m[2])>1 && m[14]>0 && m[12]>0)fondo={x:m[12],y:m[13]};
      }
      if(!laterale||!fondo)throw Error('Mancano le corde del campo');
      function margineFune(trasversale,verticale){
        // Anche gli spazi liberi fra rulli sono trattati come rulli pieni.
        return Math.hypot(Math.max(0,Math.abs(trasversale)-rotelle.max.z),
          Math.max(0,Math.abs(verticale)-rotelle.max.y));
      }
      for(const idx of [0,1]){
        const team={...squadra,idx,dir:idx===0?1:-1};
        for(const p of preparaFiguranti(team))for(const {fase} of sceneBordo){
          for(let fotogramma=0;fotogramma<=180;fotogramma+=6){
            posizionaPregara(p,fase,fotogramma/180,fotogramma/60);
            if(!p.visibile){
              if(fase!=='rientro'||p.titolare)throw Error('Manca un tuffatore in campo');
              continue; // le riserve sono già sulle sedie della panchina
            }
            if(fondo.x-Math.abs(p.x)<.90)throw Error('Traiettoria troppo vicina alla fune di fondo: '+p.scheda.nome);
            if(p.tuffo===null && laterale.z-p.z<1.38)throw Error('Nuotatore a pelo d’acqua nella corsia');
          }
        }
      }
      const C = rig.corpo, O = C.ossa, v = rig.g.position.clone();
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
        const r = { u, locale:atleta.tempoTuffo, bracciata:atleta.primaBracciata, margineLaterale:Infinity, margineFondo:Infinity,
          sottoCalotta:10, calottaSullaFune:false };
        for (const [nome, osso] of Object.entries(punti)) r[nome]=osso.getWorldPosition(v).toArray();
        {
          rig.g.updateMatrixWorld(true);
          r.margineCiglio=Infinity;
          r.distaccoPiedeD=r.distaccoPiedeS=10;
          for(const i of usati){
            pelle.getVertexPosition(i,v).applyMatrix4(pelle.matrixWorld);
            const d=v.z-SEMILARGHEZZA_VASCA,dislivello=v.y-quotaBordo(Math.max(0,d));
            r.margineCiglio=Math.min(r.margineCiglio,Math.max(-d,dislivello));
            r.margineLaterale=Math.min(r.margineLaterale,margineFune(v.z-laterale.z,v.y-laterale.y));
            r.margineFondo=Math.min(r.margineFondo,margineFune(Math.abs(v.x)-fondo.x,v.y-fondo.y));
            if(rif.getY(i)>1.65 && Math.abs(v.z-laterale.z)<rotelle.max.z){
              r.calottaSullaFune=true;
              r.sottoCalotta=Math.min(r.sottoCalotta,laterale.y-rotelle.max.y-v.y);
            }
            const x=rif.getX(i), lato=x<0?'D':'S';
            if(rif.getY(i)<.10 && d>=0)r['distaccoPiede'+lato]=Math.min(r['distaccoPiede'+lato],dislivello);
          }
        }
        return r;
      }
      const istanti=[.08,.24,.42,.55,.72,.83,1.05,1.60,1.9];
      for (const { fase, inizio, durata } of sceneBordo) {
        const pose=istanti;
        // I compagni partono sfalsati. Seguiamo anche chi ha iniziato prima
        // dello stacco TV, fino alla prima bracciata completamente in superficie.
        let primoFrame;
        for(let frame=-180;frame<=180;frame++){
          posizionaPregara(atleta,fase,frame/(60*durata),inizio);
          if(atleta.tempoTuffo>0){primoFrame=frame-1;break;}
        }
        if(primoFrame===undefined)throw Error('Manca lo stacco del '+fase);
        for (let i=0;i<12;i++) animaFigurante(atleta,inizio,1/60);

        const righe = fasi[fase] = [];
        let foto=0;
        for (let frame=primoFrame;frame<=primoFrame+6*60;frame++) {
          const t=inizio+frame/60, r=misura(fase,frame/(60*durata),t);
          righe.push(r);
          if(r.bracciata===1)break;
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
      const { PerspectiveCamera }=await import('/node_modules/three/build/three.module.js');
      const { inquadraPregara }=await import('/src/grafica/pregara-camera.js');
      const cameraProva=new PerspectiveCamera(), vertice=v.clone();
      const pesi=pelle.geometry.getAttribute('skinWeight'), ossa=pelle.geometry.getAttribute('skinIndex');
      const ossaCapo=pelle.skeleton.bones.map(osso=>{
        for(let o=osso;o;o=o.parent)if(o===O.testa)return true;
        return false;
      });
      const capo=usati.filter(i=>{
        let peso=0;
        for(let j=0;j<4;j++)if(ossaCapo[ossa.getComponent(i,j)])peso+=pesi.getComponent(i,j);
        return peso>.35;
      });
      if(capo.length<10)throw Error('Manca la superficie della testa con calotta e paraorecchie');
      // Lo stesso soggetto tuffa verso -Z dalle due metà della vasca. La sua
      // posizione X cambia segno, le coordinate di naso e orecchie restano
      // quelle del modello indossato. Il resto della fila parte sfalsato.
      const primo=preparaFiguranti({...squadra,idx:0,dir:1})[0];
      primo.scheda=atleta.scheda;primo.mesh=rig;
      const formato=[4/3,16/10,19.5/9],regia=[];
      const misure=()=>({margine:10,inquadratura:0});
      const raggio=Math.hypot(rotelle.max.z,rotelle.max.y),puntiCapo=capo.map(()=>v.clone());
      for(const {fase,durata,inizio} of sceneBordo){
        const prove=formato.flatMap(aspect=>[1,-1].map(segno=>({aspect,segno,...misure()})));
        for(let frame=0;frame<=60*durata;frame++){
          const u=frame/(60*durata);
          posizionaPregara(primo,fase,u,inizio+frame/60);
          animaFigurante(primo,inizio+frame/60,1/60);
          rig.g.updateMatrixWorld(true);
          for(let i=0;i<capo.length;i++)pelle.getVertexPosition(capo[i],puntiCapo[i]).applyMatrix4(pelle.matrixWorld);
          for(const prova of prove){
            cameraProva.aspect=prova.aspect;
            inquadraPregara(cameraProva,fase,u,false,primo.x*prova.segno,1,primo.scheda.profilo.heightScale);
            for(const p of puntiCapo){
              vertice.copy(p);vertice.x+=primo.x*(prova.segno-1);
              vertice.project(cameraProva);
              prova.inquadratura=Math.max(prova.inquadratura,Math.abs(vertice.x),Math.abs(vertice.y));
            }
            // Ogni corda si trova su una retta. Nel piano trasversale, i
            // raggi dalla lente ai bordi estremi del rullo formano un cono.
            // La prova considera pieno anche lo spazio tra rulli consecutivi.
            for(const [asse,centro,livello] of [['z',laterale.z,laterale.y],['x',fondo.x,fondo.y],['x',-fondo.x,fondo.y]]){
              const occhi=cameraProva.position,l=centro-occhi[asse],h=livello-occhi.y,d=Math.hypot(l,h);
              let basso=Infinity,alto=-Infinity,profMax=0;
              for(const p of puntiCapo){
                const x=p[asse]+(asse==='x'?primo.x*(prova.segno-1):0)-occhi[asse],y=p.y-occhi.y;
                const profondita=(x*l+y*h)/d;
                profMax=Math.max(profMax,profondita);
                const normale=(y*l-x*h)/d;
                basso=Math.min(basso,normale);alto=Math.max(alto,normale);
              }
              if(profMax<d-raggio)continue; // la testa è interamente davanti ai rulli
              const distanza=Math.max(0,basso,-alto);
              const margine=distanza-raggio*profMax/Math.sqrt(d*d-raggio*raggio);
              prova.margine=Math.min(prova.margine,margine);
            }
          }
        }
        regia.push({fase,prove});
      }
      if(!conFoto){
        // Dopo la presa del servizio il braccio resta sulla stessa mano
        // all'innesto della clip. Misuriamo i palmi veri, una volta per lato.
        const { preparaScambi }=await import('/src/grafica/pregara-coreografia.js');
        const { DURATA_RISCALDAMENTO }=await import('/src/grafica/pregara-esercizi.js');
        const gruppo=preparaFiguranti({...squadra,idx:0,dir:1});
        function inAcqua(t){
          for(const p of gruppo)posizionaPregara(p,'acqua',t/DURATA_RISCALDAMENTO,19+t);
          return preparaScambi([gruppo],t)[1];
        }
        // v2.82: dallo stacco sui tiri (5 s) si vedono i due tiri registrati dalla partita; presa del servizio e tiro della
        // coreografia si misurano nel primo giro di tiri, agli stessi istanti di prima meno un giro (4,60 s).
        const GIRO=4.60;
        const tiratore=inAcqua(7.5-GIRO).da;
        tiratore.mesh=rig;tiratore.num=tiratore.scheda.num;tiratore.mano=indice?'S':'D';
        const palmo=rig.corpo.prese[tiratore.mano],prima=v.clone();
        let raccordo=0,frusta=0,preso=false;
        for(let frame=0;frame<=114;frame++){
          const t=6.25-GIRO+frame/60,scambio=inAcqua(t),giro=t+GIRO;
          animaFigurante(tiratore,19+t,1/60);
          palmo.getWorldPosition(v);
          const d=v.distanceTo(prima);
          if(giro>7.23&&giro<7.30)raccordo=Math.max(raccordo,d);
          if(giro>7.77&&giro<=7.95)frusta+=d;
          if(giro>7.01&&giro<7.12)preso ||= scambio.aChi===tiratore&&scambio.volo===1&&tiratore.tiene;
          prima.copy(v);
        }
        if(!preso||raccordo>.10||frusta<.55||frusta>1.65)throw Error('Presa e rilascio del tiro con '+tiratore.mano+': '+JSON.stringify({preso,raccordo,frusta}));
      }
      if(!conFoto){
        const { leggiCorpo, misuraGiunture, fuoriGiunture }=await import('/src/grafica/giunture.js');
        const { FASI_PREGARA }=await import('/src/pregara-tempi.js');
        const { QUOTA_PIANO_VASCA }=await import('/src/grafica/profilo-bordo.js');
        const indiciPiedi=usati.filter(i=>rif.getY(i)<.12);
        for(const esercizio of ['ingresso','secco','presentazione']){
          for(const atleta of preparaFiguranti(squadra).slice(0,3)){
            atleta.mesh=rig;
            for(let f=0;f<=60;f++){
              const u=f/60, t=11+5*u;
              posizionaPregara(atleta,esercizio,u,t);
              animaFigurante(atleta,t,1/12);rig.g.updateMatrixWorld(true);
              let basso=Infinity;
              for(const i of indiciPiedi){
                pelle.getVertexPosition(i,v).applyMatrix4(pelle.matrixWorld);
                if(v.z<SEMILARGHEZZA_VASCA+1.05)throw Error('Piede sopra la tavoletta del campo');
                basso=Math.min(basso,v.y);
              }
              if(Math.abs(basso-QUOTA_PIANO_VASCA)>.015)throw Error('Piede lontano dal piano vasca: '+esercizio);
              if(esercizio==='secco'&&f>3){
                const fuori=fuoriGiunture(misuraGiunture(leggiCorpo(rig.corpo)));
                if(fuori.length)throw Error('Giunture nel riscaldamento '+atleta.gesto+': '+JSON.stringify(fuori));
              }
            }
          }
        }
        const durata=FASI_PREGARA.find(s=>s.fase==='presentazione').durata;
        const saluta=preparaFiguranti(squadra)[6],mano=indice?'S':'D';
        saluta.mesh=rig;saluta.mano=mano;
        const osso=rig.corpo.ossa['mano'+mano],presa=rig.corpo.prese[mano];
        let prima=null,tenuta=0;
        for(let f=0;f<=durata*30;f++){
          const t=indice*durata/2+f/60;
          posizionaPregara(saluta,'presentazione',t/durata,t);
          animaFigurante(saluta,t,1/60);
          const misure=misuraGiunture(leggiCorpo(rig.corpo));
          const errori=fuoriGiunture(misure).filter(v=>v.quale.endsWith(mano)&&/^(polso|avambraccio|gomito|spalla)/.test(v.quale));
          if(errori.length)throw Error('Saluto al pubblico, '+mano+' a '+t+' s: '+JSON.stringify(errori));
          const q=osso.getWorldQuaternion(osso.quaternion.clone());
          if(prima&&prima.angleTo(q)>9*Math.PI/180)throw Error('Scatto nella rotazione della mano '+mano+' a '+t+' s');
          prima=q;
          if(saluta.saluto<.99)continue;
          const palmo=rig.corpo.normaliPrese[mano].clone().applyQuaternion(presa.getWorldQuaternion(q.clone()));
          if(palmo.x*saluta.fx+palmo.z*saluta.fz<.85)throw Error('Il palmo non guarda la tribuna');
          if(misure['gomito'+mano]<50||misure['gomito'+mano]>105)throw Error('Saluto a braccio rigido');
          tenuta++;
        }
        if(tenuta<45)throw Error('Il cenno non resta leggibile durante la presentazione');
      }
      return {fasi,immagini,nome:atleta.scheda.nome,regia};
    }, { conFoto:Boolean(cartella), sceneBordo, indice });
    const misure=process.argv.find(arg=>arg.startsWith('--dati='))?.slice(7);
    if (misure) writeFileSync(indice===0?misure:misure.replace(/(\.json)?$/,'.'+indice+'.json'),JSON.stringify(fasi));
    if (cartella) {
      for (const {nome,jpeg} of immagini) writeFileSync(join(cartella,nome+'.jpg'),Buffer.from(jpeg.split(',')[1],'base64'));
      writeFileSync(join(cartella,'pose.json'),JSON.stringify(fasi));
    }
    for(const {fase,prove} of regia){
      for(const prova of prove){
        assert.ok(prova.inquadratura<1, 'La calotta esce dal quadro durante '+fase+' '+JSON.stringify(prova));
        assert.ok(prova.margine>.025, 'Una corda copre il volto durante '+fase+' '+JSON.stringify(prova));
      }
      const m=Math.min(...prove.map(p=>p.margine));
      console.log(nome+' · '+fase+' · volto e paraorecchie nel quadro sui due lati a 4:3, 16:10 e 19,5:9; margine ottico minimo '+m.toFixed(3)+' m al livello del volto');
    }
    const bordo=SEMILARGHEZZA_VASCA, coperta=CIMASA[3][1];
    const tra=(righe,inizio,fine)=>righe.filter(r=>r.locale>=inizio&&r.locale<=fine);
    const distanza=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
    const escursione=(righe,punto)=>Math.max(...righe.flatMap(r=>righe.map(s=>distanza(r[punto],s[punto]))));
    const angolo=(a,e,b)=>{
      const u=a.map((x,i)=>x-e[i]), v=b.map((x,i)=>x-e[i]);
      return Math.acos(Math.max(-1,Math.min(1,u.reduce((n,x,i)=>n+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v)))));
    };
    for(const [fase,righe] of Object.entries(fasi)){
      const iniziale=righe[0];
      piediAvanti.add(iniziale.puntaD[2]<iniziale.puntaS[2]?'D':'S');
      const carico=tra(righe,.06,.30),ingresso=punto=>righe.findIndex(r=>r.locale>.35 && r[punto][1]<0);
      const stacco=righe.findIndex(r=>['D','S'].every(s=>r['distaccoPiede'+s]>.015));
      const mani=Math.min(ingresso('palmoD'),ingresso('palmoS')),volo=(mani-stacco)/60;
      const margine=Math.min(...righe.map(r=>r.margineLaterale)), sotto=Math.min(...righe.map(r=>r.sottoCalotta));
      assert.ok(stacco>0 && volo>=.08 && volo<=.31,'Durata del volo dopo la spinta '+volo);
      assert.ok(margine>.11,'Pelle del GLB troppo vicina ai rulli della corsia laterale: '+margine);
      assert.ok(righe.some(r=>r.calottaSullaFune) && sotto>.18,'La calotta deve passare sotto la vera fune: '+sotto);
      assert.ok(righe.every(r=>r.margineFondo>.25),'La pelle tocca la corsia di fondo');
      assert.ok(righe.at(-1).bracciata===1 && righe.at(-1).testa[1]>-.18,'La bracciata deve riprendere oltre la corsia');
      assert.ok(righe.every(r=>r.margineCiglio>-.003),'La pelle attraversa la cimasa');
      for(const lato of ['D','S']){
        const punta='punta'+lato;
        assert.ok(carico.every(r=>Math.abs(r['distaccoPiede'+lato])<.014),'La suola perde il contatto');
        assert.ok(escursione(carico,punta)<.015 && carico.every(r=>r[punta][2]>=bordo && Math.abs(r[punta][1]-coperta)<.065),
          'La punta scivola prima della spinta');
        const mano=ingresso('palmo'+lato),testa=ingresso('testa'),torace=ingresso('torace'),piede=ingresso(punta);
        assert.ok(mano>=0 && mano<testa && testa<torace && torace<piede && (piede-mano)/60>.25,'Sequenza di ingresso');
        const gomito=r=>angolo(r['spalla'+lato],r['gomito'+lato],r['palmo'+lato]);
        const carica=Math.min(...tra(righe,.30,.48).map(gomito)),estende=Math.max(...tra(righe,.58,.82).map(gomito));
        assert.ok(estende-carica>.40,'Il gomito segue un pendolo rigido: '+(estende-carica));
      }
      for(const punto of ['testa','bacino','palmoD','palmoS','ginocchioD','ginocchioS','puntaD','puntaS']){
        const passo=Math.max(...righe.slice(1).map((r,i)=>distanza(r[punto],righe[i][punto])));
        assert.ok(passo<.15,fase+' '+punto+' si sposta di '+passo.toFixed(3)+' m in un fotogramma a 60 Hz');
      }
      console.log(nome+' · '+fase+' · '+righe.length+' pose a 60 Hz; volo '+volo.toFixed(2)+' s, distanza minima della pelle dai rulli '+margine.toFixed(2)+' m, calotta sotto la fune di '+sotto.toFixed(2)+' m');
    }
  }
  if(!cartella)assert.equal(piediAvanti.size,2,'La prova copre il piede avanzato destro e sinistro');
} finally {
  await browser.close();
  await server.close();
}

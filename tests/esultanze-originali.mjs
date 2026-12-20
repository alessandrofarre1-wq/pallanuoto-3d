// Gol su disposizione preparata. Il punteggio e il marcatore fanno scegliere il gesto al gioco.
// --foto=cartella salva i primi piani reali dei destri a 15 fps, con l’interfaccia di partita.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { NOMI_CLIP_ESULTANZA, sceltaEsultanza } from '../src/grafica/esultanza-registrata.js';

const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3);
const dir=arg('dist')||'dist',foto=arg('foto'),scelte=arg('clip')?.split(',');
if(foto)await mkdir(foto,{recursive:true});
const gesti=[
  ['celebrate_heart_taps','ordinario'],
  ['celebrate_listen_crowd','decisivo'],
  ['celebrate_call_team','pareggio'],
  ['celebrate_water_slap','pareggio'],
  ['celebrate_water_throw','pareggio'],
  ['celebrate_lift_crowd','decisivo'],
];

const daVerificare=scelte?scelte.map(n=>{
  const gesto=gesti.find(([nome])=>nome===n);
  if(!gesto)throw Error('Clip sconosciuta: '+n);
  return gesto;
}):gesti;

function situazione(rosa,nome,contesto,mano){
  // Su una squadra reale il tiratore mancino può essere un'ala. Cerca anche nell'altra nazionale.
  const indice=NOMI_CLIP_ESULTANZA.indexOf(nome);
  assert(indice>=0,'clip disponibile: '+nome);
  for(let n=1;n<16;n++)for(const p of rosa.filter(q=>q.mano===mano)){
    const rivale=contesto==='pareggio'?n+1:contesto==='decisivo'?n:n+2;
    if(sceltaEsultanza(p,n+rivale+1,contesto)===indice)return {uid:p.uid,n,rivale,indice,contesto,mano,nome};
  }
  assert.fail('Nessuna occasione naturale per '+nome+' '+mano);
}

function installa(){
  const H=window.__pallanuoto, {game,ball,renderer}=H;
  let p,nomeGesto,manoGesto,pad,pelleViso,mostra=false,parte=false,stato,passo=0;
  let frameOsservati=0,velocitaPolso=0,quotaGambe=-Infinity,bordo=0,ultimaMano=[];
  const budget=[],misure=[],colpi=[],ultimiColpi=[null,null];
  function superficiParaorecchie(pelle){
    // Isola i vertici della cupola secondo gli attributi del materiale (corpo.js).
    // Ogni fotogramma usa poi la geometria deformata e la scala effettiva del marcatore.
    const {position,_zona,_numero}=pelle.geometry.attributes;
    return [-1,1].map(segno=>{
      const fuori=[];
      for(let i=0;i<position.count;i++){
        if(_zona.getZ(i)>.5&&_numero.getX(i)<.15&&position.getY(i)>1.56&&segno*position.getX(i)>.065)fuori.push(i);
      }
      const bordo=Math.max(...fuori.map(i=>segno*position.getX(i)));
      const cupola=fuori.filter(i=>segno*position.getX(i)>=bordo-.012);
      if(cupola.length<3)throw Error('Superficie del paraorecchi mancante');
      return {cupola,bordo:fuori};
    });
  }
  function misuraAscolto(c,polso,spalla,laterale,palmo){
    const C=p.mesh.corpo,O=C.ossa,segno=manoGesto==='D'?1:-1;
    const osso=n=>C.radice.getObjectByName((manoGesto==='D'?'right':'left')+'Hand'+n);
    const pos=o=>o.getWorldPosition(c.position.clone()), gomito=pos(O['avam'+manoGesto]);
    const dito=n=>pos(osso(n)),medio1=dito('Middle1'),medio3=dito('Middle3');
    const vertice=i=>pelleViso.getVertexPosition(i,c.position.clone()).applyMatrix4(pelleViso.matrixWorld);
    const due=pad.map(gruppo=>{
      const centro=c.position.clone().set(0,0,0);
      for(const i of gruppo.cupola)centro.add(vertice(i));
      return {centro:centro.divideScalar(gruppo.cupola.length),gruppo};
    });
    const latoVicino=due.sort((a,b)=>b.centro.clone().sub(a.centro).dot(laterale)*segno)[0];
    const padVicino=latoVicino.centro;
    const falangi=[dito('Index3'),medio3,dito('Ring3')];
    const distanzaBordo=Math.min(...latoVicino.gruppo.bordo.map(i=>{
      const v=vertice(i);return Math.min(...falangi.map(f=>f.distanceTo(v)));
    }));
    const v=c.position.clone();
    const lato=pt=>pt.clone().sub(padVicino).dot(laterale)*segno;
    const schermo=pt=>{const ndc=pt.clone().project(c);return v.clone().set(ndc.x*c.aspect,ndc.y,0);};
    const omero=schermo(gomito).distanceTo(schermo(spalla));
    const avambraccio=schermo(polso).distanceTo(schermo(gomito));
    const grado=180/Math.PI;
    const piegaPolso=medio1.clone().sub(polso).angleTo(polso.clone().sub(gomito))*grado;
    const assiMedio=[1,2,3].map(i=>v.clone().set(0,1,0).transformDirection(osso('Middle'+i).matrixWorld));
    const flessioneMedio=(assiMedio[0].angleTo(assiMedio[1])+assiMedio[1].angleTo(assiMedio[2]))*grado;
    return {palmoPad:palmo.distanceTo(padVicino),distanzaBordo,gomitoSpalla:gomito.y-spalla.y,altezzaPalmo:palmo.y-padVicino.y,
      altezzaMedio:medio3.y-padVicino.y,latoMedio:lato(medio3),
      gomitoSotto:polso.y-gomito.y,piegaPolso,flessioneMedio,
      aperturaPollice:dito('Thumb3').distanceTo(dito('Index3')),rapportoBracciaSchermo:avambraccio/omero};
  }
  const draw=renderer.render.bind(renderer);
  renderer.render=(s,c)=>{
    if(mostra)draw(s,c);
    const replay=H.replay.statoReplay();
    if(!parte||!replay?.esultanza)return;
    const es=p.mesh.corpo.esultanzaRegistrata;
    if(!es.attivo||!es.chiave)return;
    const O=p.mesh.corpo.ossa;
    const pos=o=>o.getWorldPosition(c.position.clone());
    const testa=pos(O.testa),spallaD=pos(O.bracD),spallaS=pos(O.bracS);
    const spalle=spallaD.clone().lerp(spallaS,.5),laterale=spallaD.clone().sub(spallaS).normalize();
    const centro=spalle.clone();centro.y-=.10;
    const lati=['D','S'].map(l=>pos(O['mano'+l]));
    const iMano=manoGesto==='D'?0:1,polso=lati[iMano];
    // Centro del palmo: fra radice del medio e polso, non la punta delle dita.
    const palmo=pos(p.mesh.corpo.radice.getObjectByName((manoGesto==='D'?'right':'left')+'HandMiddle1')).lerp(polso,.4);
    const viso={}, D=pelleViso.morphTargetDictionary, pesi=pelleViso.morphTargetInfluences;
    for(const nome of ['bocca_aperta','sorriso_d','sorriso_s','occhi_stretti','sopracciglia_su','sopracciglia_aggrottate','occhio_chiuso_d','guance_su']){
      if(!(nome in D))throw Error('Forma del viso mancante sul modello: '+nome);
      viso[nome]=pesi[D[nome]];
    }
    let palmi;
    if(['celebrate_water_slap','celebrate_water_throw','celebrate_lift_crowd'].includes(nomeGesto)){
      palmi=['right','left'].map((l,i)=>{
        const dito=n=>pos(p.mesh.corpo.radice.getObjectByName(l+'Hand'+n));
        const M=dito('Middle1'), P=lati[i], centro=M.clone().lerp(P,.4);
        const normale=dito('Index1').sub(dito('Pinky1')).cross(M.clone().sub(P)).normalize();
        const impatto=es.colpiAcqua?.[i];
        if(impatto&&impatto!==ultimiColpi[i]){
          colpi.push({mano:i,...impatto});ultimiColpi[i]=impatto;
        }
        const gomito=pos(O[i===0?'avamD':'avamS']);
        const flessione=M.clone().sub(P).angleTo(P.clone().sub(gomito))*180/Math.PI;
        return {xyz:centro.toArray(),normaleY:normale.y*(i===0?1:-1),flessione};
      });
    }
    const puntoViso=testa.clone();puntoViso.y+=.08;puntoViso.project(c);
    misure.push({frame:passo+1,viso,palmi,faseViso:p.mesh.corpo.viso.attuale,visoUV:[(1+puntoViso.x)/2,(1-puntoViso.y)/2],t:+es.tempo.toFixed(3),petto:palmo.distanceTo(centro),testa:palmo.distanceTo(testa),
      lato:palmo.clone().sub(spalle).dot(laterale),camera:c.position.clone().sub(testa).normalize().dot(laterale),apertura:lati[0].distanceTo(lati[1]),alzata:polso.y-spalle.y,
      ascolto:pad?misuraAscolto(c,polso,iMano?spallaS:spallaD,laterale,palmo):undefined});
    frameOsservati++;
    for(const [i,o] of lati.entries()){
      // Velocità rispetto alle spalle per lasciare fuori l’oscillazione del galleggiamento.
      const m=o.clone().sub(spalle);
      if(ultimaMano[i])velocitaPolso=Math.max(velocitaPolso,m.distanceTo(ultimaMano[i])*60);
      ultimaMano[i]=m;
    }
    for(const osso of [O.bacino,O.gambaD,O.gambaS,O.piedeD,O.piedeS])quotaGambe=Math.max(quotaGambe,pos(osso).y);
    for(const osso of [O.manoD,O.manoS,O.testa]){
      const ndc=pos(osso).project(c);
      bordo=Math.max(bordo,Math.abs(ndc.x),Math.abs(ndc.y));
    }
    if(mostra){
      const gpu=renderer.info.render;
      budget.push({frame:passo,draw:gpu.calls,tri:gpu.triangles});
    }
    stato={clip:es.clip,nome:document.querySelector('#replayNome').textContent};
  };
  H.qualita.imposta('alta');H.replay.forzaRegistrazione=true;
  const avanza=(disegna=false)=>{
    mostra=disegna;H.senzaDisegno=!disegna;window.__frame();passo++;
  };
  window.__esultanzeQA={
    rosa:H.allPlayers.filter(x=>!x.isGK).map(x=>({uid:x.uid,mano:x.mano,scheda:{id:x.scheda?.id},name:x.name,num:x.num})),
    prepara(caso){
      p=H.allPlayers.find(q=>q.uid===caso.uid);nomeGesto=caso.nome;
      manoGesto=caso.nome==='celebrate_heart_taps'?'D':p.mano;
      p.mesh.corpo.radice.traverse(o=>{if(o.isSkinnedMesh)pelleViso=o;});
      pad=caso.nome==='celebrate_listen_crowd'?superficiParaorecchie(pelleViso):null;
      const t=p.team,o=H.teams[1-t.idx],dir=t.dir;
      Object.assign(game,{state:'play',time:200,clock:caso.contesto==='decisivo'?18:130,period:caso.contesto==='decisivo'?4:2,
        penalty:null,fermoFallo:null,after:null,menuTempi:null,scattando:false,possTeam:t,shot:28,autoplay:false});
      for(const q of H.allPlayers){
        const dist=q.isGK?11.8:(q.team===t?3:6),lato=q.i<4?-1:1;
        Object.assign(q,{x:q.isGK?-q.team.dir*dist:dir*dist,z:q.isGK?0:lato*(3+q.i%3),vx:0,vz:0,fx:q.team.dir,fz:0,
          excluded:false,uscendo:false,stunUntil:game.time+8,charging:false,act:null,oriz:0,stamina:1,decideT:99});
      }
      t.score=caso.n;o.score=caso.rivale;
      for(const squadra of H.teams)Object.assign(squadra,{cambio:null,coda:[],timeouts:0,prossimoControllo:Infinity,contro:null});
      H.fight.active=false;H.regole.giveBall(p);H.__setCtrl(p);
      Object.assign(p,{x:dir*7.8,z:0,fx:dir,fz:0,stunUntil:0,freeThrow:false});
      Object.assign(ball,{holdTime:.5,inRete:false,inUscita:false,daTiro:false});
      for(let i=0;i<60;i++)avanza();
      Object.assign(o.players[0],{x:dir*12,z:2.3,vz:0});
      H.prova.startAct(p,'shot',.10,()=>H.prova.doShoot(p,.7,false,-.7));
      for(let i=0;i<100&&!H.replay.statoReplay();i++)avanza();
      const info=H.replay.statoReplay()?.info;
      if(!ball.inRete||info?.uid!==p.uid)throw Error('Il tiro predisposto di '+p.name+' non ha segnato: '+ball.state);
      parte=true;passo=0;
      return {marcatore:p.name,contesto:info.contestoGol,punteggio:info.punteggio,mano:p.mano,corpi:H.allPlayers.filter(q=>q.mesh.corpo).length};
    },
    fino(frame){
      while(passo+1<frame)avanza();
      avanza(true);
    },
    visteAscolto(){
      // Due viste di ispezione dello stesso istante, dopo aver acquisito la vera camera del replay.
      // L'angolo di profilo è sul lato della mano attiva. Le due immagini non avanzano il gioco.
      const C=p.mesh.corpo,c=H.camera.clone(),O=C.ossa,v=c.position.clone();
      const spallaD=O.bracD.getWorldPosition(v.clone()),spallaS=O.bracS.getWorldPosition(v.clone());
      const lato=spallaD.clone().sub(spallaS).normalize().multiplyScalar(manoGesto==='D'?1:-1);
      const fronte=p.mesh.g.localToWorld(v.clone().set(1,0,0)).sub(p.mesh.g.getWorldPosition(v.clone()));
      fronte.y=0;fronte.normalize();lato.y=0;lato.normalize();
      const centro=C.ossa.testa.getWorldPosition(v.clone());centro.y-=.10;
      const foto={};
      for(const [nome,gradi] of [['fronte',0],['profilo',78]]){
        const angolo=gradi*Math.PI/180;
        c.position.copy(centro).addScaledVector(fronte,1.9*Math.cos(angolo)).addScaledVector(lato,1.9*Math.sin(angolo));
        c.position.y=centro.y+.14;c.fov=31;c.lookAt(centro);c.updateProjectionMatrix();c.updateMatrixWorld(true);
        draw(H.ball3d.parent,c);foto[nome]=renderer.domElement.toDataURL('image/webp',.9).split(',')[1];
      }
      return foto;
    },
    chiudi(){
      const st=H.replay.statoReplay(),avversaria=H.teams[1-p.team.idx];
      if(!st?.esultanza)throw Error('Il comando Salta deve essere provato durante l’esultanza');
      document.querySelector('#replaySalta').click();avanza();avanza();
      for(let i=0;i<12;i++)avanza(i===0||i===11);
      return {stato,frameOsservati,velocitaPolso,quotaGambe,bordo,misure,budget,colpi,fermata:!H.replay.statoReplay(),
        ripresa:ball.holder?.team===avversaria,visoDopoRipresa:p.mesh.corpo.viso.attuale,pesoFinale:p.mesh.corpo.esultanzaRegistrata.peso};
    },
  };
}

const server=await preview({logLevel:'warn',build:{outDir:dir},preview:{host:'127.0.0.1',port:0}});
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const risultati=[],errori=[];
  for(const [nome,contesto] of daVerificare)for(const mano of ['D','S']){
    const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1.5});
    page.on('pageerror',e=>errori.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errori.push(m.text());});
    await page.addInitScript(()=>{
      let seme=135,tempo=0,raf;
      window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
      performance.now=()=>tempo;window.requestAnimationFrame=fn=>{raf=fn;return 1;};
      window.__frame=()=>{tempo+=1000/60;raf(tempo);};
    });
    try{
      await page.goto(server.resolvedUrls.local[0]);
      await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:90000});
      await page.evaluate(()=>{window.__pallanuoto.scegliSquadre('ITA','USA');document.querySelector('#goBtn').click();});
      await page.evaluate(installa);
      const rosa=await page.evaluate(()=>window.__esultanzeQA.rosa);
      const caso=situazione(rosa,nome,contesto,mano);
      const evento=await page.evaluate(c=>window.__esultanzeQA.prepara(c),caso);
      assert.equal(evento.contesto,contesto);assert.equal(evento.mano,mano);assert.equal(evento.corpi,14);
      const filmato=foto&&mano==='D'&&!process.argv.includes('--scatti');
      const fotogrammi=filmato?Array.from({length:26},(_,i)=>38+i*4):[38,66,92,114,138];
      const cdp=foto?await page.context().newCDPSession(page):null;
      for(const frame of fotogrammi){
        await page.evaluate(n=>window.__esultanzeQA.fino(n),frame);
        if(cdp&&(filmato||frame===92)){
          const {data}=await cdp.send('Page.captureScreenshot',{format:'webp',quality:84,fromSurface:true});
          await writeFile(path.join(foto,nome+'-'+mano+'-'+String(frame).padStart(3,'0')+'.webp'),Buffer.from(data,'base64'));
          if(nome==='celebrate_listen_crowd'&&frame===(filmato?86:92)){
            const viste=await page.evaluate(()=>window.__esultanzeQA.visteAscolto());
            for(const [vista,immagine] of Object.entries(viste))await writeFile(path.join(foto,'ascolto-'+mano+'-'+vista+'.webp'),Buffer.from(immagine,'base64'));
          }
        }
      }
      const r=await page.evaluate(()=>window.__esultanzeQA.chiudi());
      risultati.push({nome,mano,evento,...r});
      if(foto)await writeFile(path.join(foto,'misure.json'),JSON.stringify(risultati));
      assert.equal(r.stato?.clip,caso.indice);
      assert.equal(r.stato.nome,evento.marcatore);
      assert(r.fermata&&r.ripresa&&r.pesoFinale<.001,'Salta e ritorno al possesso');
      assert(r.visoDopoRipresa!==nome&&!r.misure.some(m=>m.faseViso!==nome),'il volto segue il gesto e lo lascia dopo Salta');
      assert(r.frameOsservati>=90&&r.budget.length>=4,'campioni durante il primo piano');
      assert(r.quotaGambe<0,'gambe e bacino sott’acqua');
      assert(r.bordo<1,'testa e polsi dentro il primo piano');
      assert(r.velocitaPolso<5,'continuità fra pose adiacenti');
      const al=t=>r.misure.reduce((a,b)=>Math.abs(a.t-t)<=Math.abs(b.t-t)?a:b);
      const sorriso=t=>Math.max(al(t).viso.sorriso_d,al(t).viso.sorriso_s);
      const bocca=t=>al(t).viso.bocca_aperta;
      if(nome==='celebrate_heart_taps'){
        assert(sorriso(1.16)>sorriso(.90)+.12&&sorriso(1.88)>sorriso(1.47)+.12,'accenno del sorriso dopo entrambe le battute');
        const primo=al(.88),rientro=al(1.13),secondo=al(1.46);
        assert(primo.lato<0&&secondo.lato<0,'i due colpi arrivano sul pettorale sinistro');
        assert(rientro.petto>Math.max(primo.petto,secondo.petto)+.055,'il pugno si stacca dopo il primo colpo');
      }else if(nome==='celebrate_listen_crowd'){
        assert(al(1.05).viso.sopracciglia_su>.34&&bocca(1.05)<.05&&sorriso(1.05)<.06,'viso in ascolto');
        const apice=al(1.3);
        for(const m of r.misure.filter(x=>x.t>=1.15&&x.t<=1.62).map(x=>x.ascolto)){
          assert(m.distanzaBordo<.08&&Math.abs(m.altezzaPalmo)<.08,'la mano arriva subito dietro il bordo del paraorecchie');
          assert(m.altezzaMedio>-.02&&m.latoMedio>-.012,'il medio arriva alla cuffia, all’esterno della testa');
          assert(m.gomitoSpalla<.05&&m.gomitoSotto>.13&&m.piegaPolso<42,'avambraccio ascendente, polso senza angolo brusco');
          assert(m.flessioneMedio>8&&m.flessioneMedio<35&&m.aperturaPollice>.035,'mano a coppa aperta senza pinza');
          assert(m.rapportoBracciaSchermo>.42,'il polso e il gomito restano distinguibili in primo piano');
        }
        assert(apice.lato*(mano==='D'?1:-1)>.11,'il palmo resta sul lato esterno del capo');
        assert(apice.camera*(mano==='D'?1:-1)>.10,'la camera vede il lato con la mano alla calottina');
      }else if(nome==='celebrate_water_throw'){
        assert.equal(r.colpi.length,2,'un solo getto per mano, anche durante il rientro');
        assert.equal(new Set(r.colpi.map(q=>q.mano)).size,2);
        for(const q of r.colpi){
          const prima=al(q.tempo-.1).palmi[q.mano], dopo=al(q.tempo+.15).palmi[q.mano];
          assert(prima.xyz[1]<q.y && dopo.xyz[1]>q.y+.12 && q.velocita>1,'l’acqua esce insieme alla palma in salita');
          assert(q.gocce>0 && prima.flessione<35 && dopo.flessione<35,'presa senza polso piegato e spruzzo visibile');
        }
        assert(al(1.13).apertura-al(.65).apertura>.27,'le mani raccolgono e aprono il lancio in due archi');
      }else if(nome==='celebrate_lift_crowd'){
        const manoAttiva=mano==='D'?0:1, primo=al(.95),intervallo=al(1.25),secondo=al(1.72);
        assert(primo.alzata-intervallo.alzata>.1 && secondo.alzata-primo.alzata>.08,'due levate distinte, più ampia la seconda');
        for(const m of r.misure.filter(x=>x.t>=.70&&x.t<=1.90)){
          assert(m.palmi[manoAttiva].normaleY>.52 && m.palmi[manoAttiva].flessione<40,'il palmo invita dal basso con il polso in asse');
          assert(m.palmi[1-manoAttiva].normaleY<-.55,'l’altra mano continua a remare in acqua');
        }
        assert(bocca(1.72)>bocca(.95)+.24 && sorriso(2.02)>sorriso(1.72)+.15,'cenno, richiamo e sorriso di ritorno');
      }else if(nome==='celebrate_call_team'){
        assert(bocca(1.38)>.32&&bocca(2.03)<.12,'la mascella si apre durante il richiamo e poi si richiude');
        assert(al(.95).apertura>1.10&&al(.95).apertura-al(1.54).apertura>.18,'apertura delle braccia e richiamo');
      }else if(nome==='celebrate_water_slap'){
        assert.equal(r.colpi.length,2,'due eventi di schizzo dopo il gol');
        const dominante=mano==='D'?0:1;
        assert.deepEqual(r.colpi.map(q=>q.mano),[dominante,1-dominante],'prima la mano dominante, poi l’appoggio');
        const intervallo=r.colpi[1].tempo-r.colpi[0].tempo;
        assert(intervallo>.30&&intervallo<.55,'colpi alternati e distinguibili');
        for(const q of r.colpi){
          const j=r.misure.findIndex(m=>m.t>=q.tempo);
          assert(j>0,'campioni prima e dopo lo spruzzo');
          const a=r.misure[j-1],b=r.misure[j],A=a.palmi[q.mano],B=b.palmi[q.mano];
          const k=(q.tempo-a.t)/(b.t-a.t);
          const [x,y,z]=A.xyz.map((v,i)=>v+k*(B.xyz[i]-v));
          assert(Math.hypot(x-q.x,y-q.y,z-q.z)<.02,'spruzzo nel punto in cui il vero palmo scende in acqua');
          const carica=r.misure.filter(m=>m.t>q.tempo-.27&&m.t<q.tempo-.08).map(m=>m.palmi[q.mano].xyz[1]);
          assert(Math.max(...carica)-q.y>.28,'la palma si solleva prima di colpire');
          assert(A.xyz[1]>B.xyz[1]&&q.velocita>2.65&&Math.abs(q.y)<.025,'impatto deciso lungo la normale dell’onda');
          assert(Number.isInteger(q.gocce)&&q.gocce>0&&q.gocce<=24,'ogni contatto emette un ventaglio nel pool reale');
          assert(A.normaleY<-.55&&B.normaleY<-.55,'ai due contatti il palmo guarda l’acqua');
          const campioni=(da,a)=>r.misure.filter(m=>q.tempo+da<=m.t&&m.t<=q.tempo+a).map(m=>m.palmi[q.mano].xyz);
          const frenata=campioni(0,.35),appoggio=campioni(.35,.70);
          const fondo=Math.min(...frenata.map(x=>x[1]));
          const quote=appoggio.map(x=>x[1]).sort((a,b)=>a-b);
          const quotaAppoggio=quote[Math.floor(quote.length/2)];
          const primo=appoggio[0];
          const spostamento=Math.max(...appoggio.map(x=>Math.hypot(x[0]-primo[0],x[2]-primo[2])));
          assert(fondo>-.21&&quotaAppoggio>-.15&&quotaAppoggio>fondo+.03,
            'il palmo frena sott’acqua e risale in appoggio senza pendere all’altezza del costume');
          assert(spostamento>.04,'il palmo lavora anche in orizzontale durante il recupero');
          assert(bocca(q.tempo+.035)>.20&&al(q.tempo+.035).viso.occhio_chiuso_d>.20&&sorriso(q.tempo+.035)<.08,'espirazione sul contatto');
        }
        const mezzo=(r.colpi[0].tempo+r.colpi[1].tempo)/2;
        assert(bocca(mezzo)<.13&&al(mezzo).viso.occhio_chiuso_d<.15,'tra i due colpi il volto si distende');
      }
      assert(r.budget.every(x=>x.draw>0&&x.draw<100&&x.tri>0&&x.tri<150000),'budget iPhone');
      console.log(nome,mano,evento.marcatore,evento.punteggio,r.frameOsservati,'pose',r.budget.length,'draw verificati',Math.max(...r.budget.map(x=>x.tri)),'triangoli');
    }finally{await page.context().close();}
  }
  assert.deepEqual(errori,[]);
  console.log('PASS nuove esultanze dopo il gol, destro e mancino, inquadratura, limiti grafici e Salta');
}finally{await browser?.close();await server.close();}

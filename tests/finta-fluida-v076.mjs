// Controller reale → RAF della partita → updateRig → ossa del modello esistente.
// --root=checkout oppure --dist=build, --misure=file.json, --foto=directory; --solo-foto evita di ripetere le misure.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {GESTO} from '../src/ritmo.js';
import {CARICHE} from '../src/taratura.js';

const arg=n=>process.argv.find(a=>a.startsWith('--'+n+'='))?.slice(n.length+3);
const soloFoto=process.argv.includes('--solo-foto');
if(soloFoto&&!arg('foto'))throw new Error('--solo-foto richiede --foto=directory');
const checkout=path.resolve(arg('root')||path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
const root=arg('dist')?path.resolve(arg('dist')):checkout;
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await server.listen();
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errori=[],violazioni=[],scene=[],rilasciPrecoci=[],serieLibere=[];
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{
    window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
    let seme=47;
    window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return seme/4294967296;};
    let ora=0;
    performance.now=()=>ora;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__pad={buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0]};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[window.__pad]});
    window.__avanza=n=>{
      const H=window.__pallanuoto,draw=H.renderer.render;H.renderer.render=()=>{};
      try{for(let i=0;i<n;i++){
        const prima=H.ball.revisioneTiro||0,portatore=H.ball.holder;
        const centroPrima=portatore?.act&&!portatore.act.done?H.ball3d.position.clone():null;
        ora+=1000/60;window.__raf(ora);
        if((H.ball.revisioneTiro||0)!==prima&&portatore&&H.ball.shooter===portatore&&H.ball.holder!==portatore){
          // Il primo frame in volo comprende già un tratto di traiettoria.
          // Misuriamo lo scarto in più rispetto a quel tratto fisico.
          let scartoPartenza=null;
          const origine=H.ball.raccordoVista?.origine;
          if(centroPrima&&origine){
            const dx=H.ball.x-origine[0],dy=H.ball.y-origine[1],dz=H.ball.z-origine[2];
            const centro=H.ball3d.position;
            scartoPartenza=Math.hypot(centro.x-centroPrima.x-dx,centro.y-centroPrima.y-dy,centro.z-centroPrima.z-dz);
          }
          window.__finta?.lanci.push({uid:portatore.uid,kind:H.ball.kind,potenza:H.ball.shotPower,tempo:H.game.time,
            velocita:Math.hypot(H.ball.vx,H.ball.vy,H.ball.vz),libera:H.ball.holder===null,scartoPartenza});
        }
      }}finally{H.renderer.render=draw;}
    };
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:60000,polling:100});
  await page.evaluate(()=>{
    const H=window.__pallanuoto;
    let scena=0;
    const angolo=(a,b)=>2*Math.acos(Math.min(1,Math.abs(a.reduce((s,x,i)=>s+x*b[i],0))));
    const distanza=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
    window.__finta={lanci:[],prepara(stile,mano,dir){
      window.dispatchEvent(new Event('blur'));H.replay.interrompiReplay();
      window.__pad.buttons.forEach(b=>{b.pressed=false;b.value=0;});window.__pad.axes=[0,0];
      document.activeElement?.blur();document.querySelector('#menu').style.display='none';
      const time=100+ ++scena*20;
      // Le quattro forme forzate coprono il comportamento storico dei primi sei stili.
      // Mista, dietro la testa e solo polso devono invece usare il gesto personale reale.
      const personale=['mista','dietro','polsoTeso'].includes(stile);
      window.__formaFinta=personale?{stile}:{stile,
        ...[{largo:.9,piegato:false},{largo:.1,piegato:true},{largo:.1,piegato:false},{largo:.9,piegato:true}][scena%4],
        lato:((scena-1)>>2)%2};
      Object.assign(H.game,{state:'play',autoplay:false,time,clock:180,shot:28,period:1,after:null,
        fermoFallo:null,penalty:null,rigoriFinali:null,possTeam:H.teams[0],possT:time,passaggi:0,cambiLiberi:false});
      H.fight.active=false;
      for(const t of H.teams){t.human=t.idx===0;t.dir=t.idx===0?dir:-dir;t.atkPlay=0;t.coda=[];t.cambio=null;}
      for(const q of H.allPlayers)Object.assign(q,{x:(-9+q.i*.1)*dir,z:q.team.idx?8:-8,vx:0,vz:0,
        fx:q.team.dir,fz:0,act:null,cut:null,girata:null,charging:false,chargeT:0,oriz:0,orizPrec:0,
        phase:0,J:null,palmi:null,spina:null,giuntiVista:null,bracciaVista:null,ballW:null,ballVistaW:null,
        excluded:false,uscendo:false,stamina:1,pressatoUntil:0,stunUntil:time+100,tackleCD:100,colpi:[],
        contactT:0,turnedUntil:0,freeThrow:false,fakeCount:0,ultimoLatoFinta:0,fintaLatoGesto:0,
        fintaLato:null,voloPronto:false,voloTocco:-9,qte:null,qteDopo:time+100,
        ricevutoPassaggio:false,shootNext:false});
      const p=H.teams[0].players[4];
      Object.assign(p,{x:4*dir,z:0,fx:dir,fz:0,stunUntil:0,mano,scheda:{...p.scheda,finta:stile}});
      H.teams[1].players[0].x=11.8*dir;H.teams[1].players[0].z=0;
      H.regole.giveBall(p);H.__setCtrl(p);
      Object.assign(H.ball,{kind:null,shooter:null,afterShot:false,inRete:false,vx:0,vy:0,vz:0});
      window.__avanza(30);this.lanci=[];return p;
    },campiona(p){
      const R=p.mesh,C=R.corpo,O=C.ossa,s=p.mano==='S'?'S':'D';
      R.g.updateWorldMatrix(true,true);
      const Q=O.bacino.quaternion.constructor,V=O.bacino.position.constructor;
      const rig=R.g.getWorldQuaternion(new Q()).invert();
      const bones={anca:O.bacino,torso:C.schiena.at(-1),braccio:O['brac'+s],avambraccio:O['avam'+s],mano:O['mano'+s]};
      const rot={};
      for(const [n,o] of Object.entries(bones))rot[n]=o.getWorldQuaternion(new Q()).premultiply(rig).normalize().toArray();
      const v=O['mano'+s].getWorldPosition(new V());R.g.worldToLocal(v);
      const dita=C.mani?.find(m=>m.lato===s)?.dita.flatMap(d=>d.ossa.map(o=>o.quaternion.toArray()))||[];
      const presa=C.prese[s], palmo=C.normaliPrese[s].clone().applyQuaternion(presa.getWorldQuaternion(new Q())).normalize();
      const medio=O['mano'+s].getObjectByName(s==='D'?'rightHandMiddle1':'leftHandMiddle1');
      const avanti=medio.getWorldPosition(new V()).sub(O['mano'+s].getWorldPosition(new V())).normalize();
      const avam=O['mano'+s].getWorldPosition(new V()).sub(O['avam'+s].getWorldPosition(new V())).normalize();
      const flessione=Math.atan2(-avam.dot(palmo),avam.dot(avanti))*180/Math.PI;
      const appoggio=presa.getWorldPosition(new V()),dx=12.5*p.team.dir-appoggio.x,dz=-appoggio.z;
      const miraPorta=Math.atan2(Math.abs(palmo.x*dz-palmo.z*dx),palmo.x*dx+palmo.z*dz)*180/Math.PI;
      return {rot,mano:v.toArray(),dita,palmoY:palmo.y,flessione,miraPorta,heading:Math.atan2(p.fz,p.fx),carica:p.chargeT};
    },ciclo(campioni){
      const maxPasso={anca:0,torso:0,braccio:0,avambraccio:0,mano:0},percorso={anca:0,torso:0};
      let passoMano=0,escursioneMano=0,escursioneBraccio=0,ditaMaxDelta=0,ditaMaxPasso=0;
      const primo=campioni[0],ultimo=campioni.at(-1);
      for(let i=0;i<campioni.length;i++){
        const a=campioni[i];
        escursioneMano=Math.max(escursioneMano,distanza(a.mano,primo.mano));
        escursioneBraccio=Math.max(escursioneBraccio,angolo(a.rot.braccio,primo.rot.braccio));
        for(let d=0;d<a.dita.length;d++){
          ditaMaxDelta=Math.max(ditaMaxDelta,angolo(a.dita[d],primo.dita[d]));
          if(i)ditaMaxPasso=Math.max(ditaMaxPasso,angolo(a.dita[d],campioni[i-1].dita[d]));
        }
        if(!i)continue;
        for(const n of Object.keys(maxPasso)){
          const d=angolo(a.rot[n],campioni[i-1].rot[n]);maxPasso[n]=Math.max(maxPasso[n],d);
          if(n in percorso)percorso[n]+=d;
        }
        passoMano=Math.max(passoMano,distanza(a.mano,campioni[i-1].mano));
      }
      const altezzePalmo=campioni.map(f=>f.palmoY);
      const giroPalmo=Math.max(...altezzePalmo)-Math.min(...altezzePalmo);
      const angoli=campioni.map(f=>f.flessione);
      return {frames:campioni.length,giroPalmo,erroreMiraMax:Math.max(...campioni.map(f=>f.miraPorta)),flessioneMin:Math.min(...angoli),flessioneMax:Math.max(...angoli),maxPasso,percorso,passoMano,escursioneMano,escursioneBraccio,
        falangi:primo.dita.length,ditaMaxDelta,ditaMaxPasso,
        derivaAnca:angolo(primo.rot.anca,ultimo.rot.anca),derivaTorso:angolo(primo.rot.torso,ultimo.rot.torso)};
    },esegui(stile,mano,dir,fase){
      const p=this.prepara(stile,mano,dir),inizio=H.game.time,cicli=[];
      const iniziale=this.campiona(p),campioniAvvio=[iniziale],profiloAvvio=[{t:0,carica:p.chargeT,gesto:null,
        maxPasso:{anca:0,torso:0,braccio:0,avambraccio:0,mano:0},passoMano:0}];
      window.__pad.buttons[2]={pressed:true,value:1};
      let corrente=null,campioni=[],coda=0,carica09=null,maxCarica=0,prima=iniziale,frames=0;
      // L'avvio parte dalla posa realmente visibile prima della pressione.
      // I due cicli dopo piena carica restano misurati separatamente.
      for(;frames<420&&cicli.length<2;frames++){
        window.__avanza(1);const a=p.act,campione=this.campiona(p);
        const t=H.game.time-inizio;
        if(t<=1.2+1e-6){
          campioniAvvio.push(campione);
          profiloAvvio.push({t,flessione:campione.flessione,carica:p.chargeT,gesto:a?.kind||'carica',attoT:a?.t??null,done:a?.done||false,miraPorta:campione.miraPorta,
            maxPasso:Object.fromEntries(Object.keys(campione.rot).map(n=>[n,angolo(campione.rot[n],prima.rot[n])])),
            passoMano:distanza(campione.mano,prima.mano)});
        }
        maxCarica=Math.max(maxCarica,p.chargeT);
        if(carica09===null&&H.game.time-inizio>=.9+1e-6)carica09=p.chargeT;
        if(corrente){
          campioni.push(campione);
          if(a!==corrente)coda++;
          // Comprende anche il raccordo dopo la scadenza dell'atto: qui il
          // precedente disegno riaccendeva la clip e cambiava ancora posa.
          if(coda>=8||(a?.kind==='fake'&&a!==corrente)){
            cicli.push(this.ciclo(campioni));corrente=null;campioni=[];
          }
        }
        if(!corrente&&a?.kind==='fake'&&a.t<.04&&p.chargeT>=.9-1e-6){
          corrente=a;coda=0;campioni=[prima,campione];
        }
        prima=campione;
      }
      const tenuta={finte:p.fakeCount,carica:p.chargeT,tiene:H.ball.holder===p,lanci:this.lanci.length};
      let trovata=false;
      for(let i=0;i<180;i++){
        const a=p.act;
        if(a?.kind==='fake'&&(fase==='frusta'
          ? !a.done&&a.t>=a.wind+a.frusta*.35&&a.t<a.wind+a.frusta*.85
          : a.done&&a.t>=a.wind+a.frusta+.10)) {trovata=true;break;}
        window.__avanza(1);
      }
      const da=p.act?{kind:p.act.kind,done:p.act.done,t:p.act.t,wind:p.act.wind,frusta:p.act.frusta}:null;
      // Il primo intervallo attraversa il cambio di atto dal finto al vero tiro.
      const raccordo=[this.campiona(p)];
      window.__pad.buttons[2]={pressed:false,value:0};window.__avanza(1);
      const rilascio={gesto:p.act?.kind,potenza:p.act?.potenza};
      raccordo.push(this.campiona(p));
      const innesto=this.ciclo(raccordo);
      for(let f=0;f<32;f++){window.__avanza(1);if(H.ball.holder===p&&!this.lanci.length)raccordo.push(this.campiona(p));}
      const finoAlLancio=this.ciclo(raccordo);

      const avvio={...this.ciclo(campioniAvvio),durata:profiloAvvio.at(-1).t,profilo:profiloAvvio};
      return {stile,mano,dir,fase,frames,carica09,maxCarica,avvio,cicli,tenuta,trovata,da,rilascio,innesto,finoAlLancio,
        lanci:this.lanci.filter(x=>x.uid===p.uid)};
    },serieLibera(mano){
      const p=this.prepara('larga',mano,1);
      window.__formaFinta=undefined;
      const atti=[],stili=[],cambi=[];
      let prima=this.campiona(p);
      window.__pad.buttons[2]={pressed:true,value:1};
      for(let f=0;f<360&&atti.length<3;f++){
        window.__avanza(1);
        const ora=this.campiona(p),a=p.act;
        if(a?.kind==='fake'&&a!==atti.at(-1)){
          atti.push(a);stili.push(a.stileFinta);
          cambi.push(this.ciclo([prima,ora]));
        }
        prima=ora;
      }
      window.__pad.buttons[2]={pressed:false,value:0};window.__avanza(35);
      return {mano,stili,cambi,lanci:this.lanci.filter(x=>x.uid===p.uid).length};
    },rilasciaPresto(mano,dir){
      const p=this.prepara('larga',mano,dir),inizio=H.game.time;
      window.__pad.buttons[2]={pressed:true,value:1};window.__avanza(24);
      const tenuta=H.game.time-inizio,carica=p.chargeT,rilasciato=H.game.time;
      window.__pad.buttons[2]={pressed:false,value:0};window.__avanza(1);
      const a=p.act,rilascio={gesto:a?.kind,potenza:a?.potenza,wind:a?.wind,frusta:a?.frusta,t:a?.t};
      window.__avanza(32);
      return {mano,dir,tenuta,carica,rilasciato,rilascio,lanci:this.lanci.filter(x=>x.uid===p.uid)};
    }};
  });
  const verifica=(ok,messaggio)=>{if(!ok)violazioni.push(messaggio);};
  for(const stile of soloFoto?[]:['larga','raffica','polso','mezza','bomba','spalla','mista','dietro','polsoTeso'])for(const mano of ['D','S'])for(const dir of [1,-1]){
    const m=await page.evaluate(({stile,mano,dir})=>window.__finta.esegui(stile,mano,dir,dir===1?'frusta':'recupero'),{stile,mano,dir});
    scene.push(m);const id=[stile,mano,dir].join('/');
    verifica(m.cicli.length===2,id+': due cicli completi dopo la piena carica');
    verifica(Math.abs(m.carica09-.9)<1e-6&&Math.abs(m.maxCarica-.9)<1e-6,id+': carica massima a .9s');
    verifica(m.tenuta.tiene&&m.tenuta.lanci===0&&m.tenuta.finte>=2,id+': tenuta ripetuta senza lancio');
    verifica(m.avvio.frames===73&&Math.abs(m.avvio.durata-1.2)<1e-6,id+': avvio completo dalla pressione a 1.2s');
    verifica(m.avvio.maxPasso.anca<.12&&m.avvio.maxPasso.torso<.12,id+': continuità anca/torso fin dalla prima pressione');
    verifica(m.avvio.passoMano<.16,id+': mano senza scatto durante avvio');
    // v1.90: la palla tenuta è quella del video (mano sotto la palla, polso piegato all'indietro). La finta deve portare il polso nel suo
    // intervallo entro 0,06 s dal suo inizio, senza passare oltre la presa e senza scatti; da lì in poi non ne esce più.
    if(stile==='polsoTeso'){
      const prova=m.avvio.profilo.slice(1),parte=prova.findIndex(f=>f.gesto==='fake'),dopo=prova.slice(parte+4),angoli=prova.map(f=>f.flessione);
      verifica(parte>0&&dopo.every(f=>f.flessione>-40&&f.flessione<35),
        id+': la prima frusta e le pause mantengono il polso entro la flessione prevista');
      verifica(angoli.slice(0,parte+4).every((v,i)=>v>-80&&v<35&&(!i||Math.abs(v-angoli[i-1])<12)),id+': il polso lascia la presa del video senza scatti');
    }
    m.avvio.limitiBraccio={};m.avvio.rapportiBraccio={};
    for(const n of ['braccio','avambraccio','mano']){
      const steady=Math.max(...m.cicli.map(c=>c.maxPasso[n]));
      // v2.57: la mano nelle finte caricate è più morbida (il picco scende fino a .08 rad) e il limite relativo si stringeva da solo, con l'avvio identico a prima
      // (.195 contro .196). Il minimo della mano è fisso a .20: in tutte le scene di prima il limite applicato era .26
      const limite=Math.max(n==='mano'?.20:.15,1.5*steady);
      m.avvio.limitiBraccio[n]=limite;m.avvio.rapportiBraccio[n]=steady>0?m.avvio.maxPasso[n]/steady:null;
      verifica(m.avvio.maxPasso[n]<=limite,id+': picco '+n+' avvio entro max('+(n==='mano'?'.20':'.15')+'rad, 1.5×picco cicli caricati)');
    }
    for(const [i,c] of m.cicli.entries()){
      const nome=id+' ciclo '+(i+1);
      if(stile==='polsoTeso'){
        verifica(c.flessioneMin < -8 && c.flessioneMax > 14 && c.flessioneMax-c.flessioneMin < 45,
          nome+': il polso si estende e flette rispetto all’avambraccio entro un arco anatomico');
        verifica(c.erroreMiraMax<10,nome+': il palmo guarda la porta durante preparazione, accenno, richiamo e tenuta');
      }
      else verifica(c.escursioneMano>.035&&c.escursioneBraccio>.06,nome+': movimento reale del braccio dominante');
      // In verticale un accenno non deve ruotare il bacino di un quarto di
      // giro in un frame, né aggiungere un giro completo durante un ciclo.
      verifica(c.maxPasso.anca<.25&&c.maxPasso.torso<.30,nome+': continuità torso/anca');
      verifica(c.percorso.anca<1.5&&c.percorso.torso<3.5,nome+': niente avvitamento');
      verifica(c.derivaAnca<.30&&c.derivaTorso<.40,nome+': ritorno continuo alla carica');
      verifica(c.passoMano<.16,nome+': mano senza scatto');
      // v1.57: .16 rad per fotogramma di gesto; qui un fotogramma vale 1/60 di partita, cioè GESTO/60 di gesto. Sullo schermo la
      // rotazione in un fotogramma vero è la stessa della v1.56
      verifica(Math.max(c.maxPasso.braccio,c.maxPasso.avambraccio,c.maxPasso.mano)<.16*GESTO,nome+': spalla, gomito e polso continui a 60 Hz');
      verifica(c.falangi===15&&c.ditaMaxDelta<.55&&c.ditaMaxPasso<.35,nome+': dita coerenti con la presa, senza inversione');
    }
    verifica(m.innesto.passoMano<.09&&m.innesto.maxPasso.torso<.16&&m.innesto.maxPasso.mano<.40,
      id+': la prima posa di tiro continua la finta visibile al rilascio');
    verifica(m.finoAlLancio.maxPasso.mano<.65,id+': il raccordo resta continuo fino al lancio');
    verifica(m.trovata,id+': rilascio durante '+m.fase);
    verifica(['shot','torsione'].includes(m.rilascio.gesto)&&m.rilascio.potenza===1,id+': il rilascio avvia subito il tiro carico');
    verifica(m.lanci.length===1&&m.lanci[0].kind==='shot'&&m.lanci[0].libera&&m.lanci[0].potenza===1&&m.lanci[0].velocita>10,id+': un tiro reale senza residui');
    if(stile==='polsoTeso'||stile==='polso'){
      const d=m.lanci[0]?.scartoPartenza;
      verifica(Number.isFinite(d)&&d<.04,id+': al distacco il centro segue la palla disegnata, scarto '+d+' m oltre il tratto di volo');
    }
  }
  if(!soloFoto)for(const mano of ['D','S'])for(const dir of [1,-1]){
    const m=await page.evaluate(({mano,dir})=>window.__finta.rilasciaPresto(mano,dir),{mano,dir});
    rilasciPrecoci.push(m);const id='rilascio precoce/'+mano+'/'+dir,potenza=.4*GESTO/.9;   // v1.57: la carica corre con i gesti
    verifica(Math.abs(m.tenuta-.4)<1e-6&&Math.abs(m.carica-.4*GESTO)<1e-6,id+': pressione mantenuta .4s');
    verifica(['shot','torsione'].includes(m.rilascio.gesto)&&m.rilascio.wind===CARICHE.tenuta&&Math.abs(m.rilascio.potenza-potenza)<1e-6,
      id+': rilascio avvia subito il tiro con potenza .4 × GESTO/.9');
    verifica(m.lanci.length===1&&m.lanci[0].kind==='shot'&&m.lanci[0].libera&&Math.abs(m.lanci[0].potenza-potenza)<1e-6,
      id+': un tiro reale alla potenza prevista');
    verifica(m.lanci.length===1&&m.lanci[0].tempo-m.rilasciato<=m.rilascio.wind+m.rilascio.frusta+1/30+1e-6,
      id+': lancio entro carica (v2.26: la palla va dietro la testa) e frusta, senza attendere il completamento ingresso');
  }
  if(!soloFoto)for(const mano of ['D','S']){
    const s=await page.evaluate(m=>window.__finta.serieLibera(m),mano);
    serieLibere.push(s);
    verifica(s.stili.length===3&&new Set(s.stili).size>=2,'tenuta '+mano+': il portatore usa il suo repertorio');
    verifica(s.cambi.every(c=>c.passoMano<.09&&c.maxPasso.torso<.16&&c.maxPasso.mano<.40),
      'tenuta '+mano+': raccordo nei cambi di stile');
    verifica(s.lanci===1,'tenuta '+mano+': un tiro al rilascio dopo il cambio di stile');
  }
  // Sulle ossa del GLB due accenni possono finire a tempi diversi ma restare
  // quasi identici a video. A parità di mano e verso del campo la larga deve
  // spostare la mano chiaramente più della sola pronazione del polso.
  for(const larga of scene.filter(m=>m.stile==='larga')){
    const polso=scene.find(m=>m.stile==='polsoTeso'&&m.mano===larga.mano&&m.dir===larga.dir);
    const menoAmpia=Math.min(...larga.cicli.map(c=>c.escursioneMano));
    const piuAmpio=Math.max(...polso.cicli.map(c=>c.escursioneMano));
    verifica(menoAmpia>piuAmpio+.08,'ampiezza distinta sul GLB, larga e solo polso '+larga.mano+'/'+larga.dir);
  }
  verifica(errori.length===0,'errori browser: '+errori.join('; '));
  const massimi={};
  for(const m of scene)for(const c of m.cicli)for(const [k,v] of Object.entries({anca:c.maxPasso.anca,torso:c.maxPasso.torso,
    passoMano:c.passoMano,percorsoAnca:c.percorso.anca,percorsoTorso:c.percorso.torso,derivaAnca:c.derivaAnca,derivaTorso:c.derivaTorso,
    ditaMaxDelta:c.ditaMaxDelta,ditaMaxPasso:c.ditaMaxPasso}))massimi[k]=Math.max(massimi[k]||0,v);
  const massimiAvvio={};
  for(const m of scene)for(const [k,v] of Object.entries({anca:m.avvio.maxPasso.anca,torso:m.avvio.maxPasso.torso,
    braccio:m.avvio.maxPasso.braccio,avambraccio:m.avvio.maxPasso.avambraccio,mano:m.avvio.maxPasso.mano,
    passoMano:m.avvio.passoMano}))massimiAvvio[k]=Math.max(massimiAvvio[k]||0,v);
  const misure={root,scene,serieLibere,rilasciPrecoci,limiti:{passoAnca:.25,passoTorso:.30,percorsoAnca:1.5,percorsoTorso:3.5,
    derivaAnca:.30,derivaTorso:.40,passoMano:.16,passoBraccio:.16,ditaMaxDelta:.55,ditaMaxPasso:.35,
    avvio:{durata:1.2,passoAnca:.12,passoTorso:.12,passoMano:.16,rapportoBraccio:1.5,minimoLimiteBraccio:.15}},
    massimi,massimiAvvio,violazioni,errori};
  if(arg('misure')){const dest=path.resolve(arg('misure'));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(misure,null,2)+'\n');}
  if(arg('foto')){
    const dir=path.resolve(arg('foto'));fs.mkdirSync(dir,{recursive:true});
    const pose=await page.evaluate(()=>{
      const H=window.__pallanuoto,p=window.__finta.prepara('larga','D',1);
      const camera={pos:[p.x+3.8,2.2,p.z+3.2],look:[p.x,.5,p.z],fov:35};H.vista=camera;
      // La camera viene applicata dal RAF: prepararla prima del campione t=0.
      window.__avanza(1);
      const inizio=H.game.time,tempi=[0,.10,.20,.35,.5,.7,.9,1.15],pose=[];
      window.__pad.buttons[2]={pressed:true,value:1};
      for(const t of tempi){
        while(H.game.time-inizio<t-1e-6)window.__avanza(1);
        H.__ridisegna();pose.push({tRichiesto:t,t:H.game.time-inizio,primaDellaPressione:t===0,carica:p.chargeT,
          gesto:p.act?.kind||(p.charging?'carica':null),done:p.act?.done||false,camera,
          png:H.renderer.domElement.toDataURL('image/png')});
      }
      H.vista=null;return pose;
    });
    for(const [i,p] of pose.entries()){
      fs.writeFileSync(path.join(dir,'finta-'+String(i+1).padStart(2,'0')+'.png'),Buffer.from(p.png.split(',')[1],'base64'));delete p.png;
    }
    fs.writeFileSync(path.join(dir,'pose.json'),JSON.stringify(pose,null,2)+'\n');
  }
  console.log('Finta v0.76: '+JSON.stringify({scene:scene.length,rilasciPrecoci:rilasciPrecoci.length,massimi,massimiAvvio,violazioni:violazioni.length}));
  assert.equal(violazioni.length,0,'finte complete, continuità e rilascio: '+JSON.stringify(violazioni.slice(0,8))+
    (violazioni.length>8?' (elenco completo nel file --misure)':''));
}finally{await browser.close();await server.close();}

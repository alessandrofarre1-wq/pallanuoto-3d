// PASSA toccato poco prima della presa: eventi touch reali, ciclo della partita
// e ricezioni della fisica. Nessuna scrittura nei comandi o nella loro coda.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const root=arg('root')||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
await server.listen();
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const browser=await chromium.launch({executablePath,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true}),errori=[];
  page.on('pageerror',e=>errori.push(e.message));
  page.on('console',m=>{
    // CDP invia touchcancel non cancellabile; input.js tenta preventDefault.
    // Si conserva il controllo di tutti gli altri errori del ciclo di gioco.
    if(m.type()==='error'&&!m.text().startsWith('Ignored attempt to cancel a touchcancel event with cancelable=false'))errori.push(m.text());
  });
  await page.addInitScript(()=>{
    window.__ritmo=1; // v1.56: qui un fotogramma vale 1/60 di secondo di gioco; il ritmo vero lo misura `npm run ritmo`
    let ora=0,seme=97;
    window.__seme=()=>{seme=97;};
    window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
    performance.now=()=>ora;window.requestAnimationFrame=fn=>{window.__raf=fn;return 1;};
    window.__avanza=n=>{
      const H=window.__pallanuoto,R=H.renderer,disegna=R.render;R.render=()=>{};
      try{for(let i=0;i<n;i++){
        const B=H.ball,rev=B.revisioneTiro||0,prima=B.holder,verso=B.state==='flight'&&B.kind==='pass'?B.target:null,tipo=B.tipoPassaggio;
        ora+=1000/60;window.__raf(ora);
        const T=window.__ricezione;
        if(T&&verso&&B.holder===verso)T.prese.push({uid:verso.uid,t:H.game.time,
          fisica:B.raccordoPresa?.t===H.game.time,passaggio:verso.ricevutoPassaggio,tipo,y:B.raccordoPresa?.y});
        if(T&&prima&&(B.revisioneTiro||0)!==rev&&B.shooter===prima&&!B.holder)
          T.lanci.push({uid:prima.uid,target:B.target?.uid,kind:B.kind,tipo:B.tipoPassaggio,t:H.game.time});
      }}finally{R.render=disegna;}
    };
    window.__tocchi=[];
    document.addEventListener('touchstart',e=>window.__tocchi.push({vero:e.isTrusted,tasto:e.target.closest?.('[data-b]')?.dataset.b}));
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:60000,polling:100});
  await page.evaluate(async()=>{
    const [I,C,T,E,Q]=await Promise.all(['input','controllo','tiri','entrate','schemi'].map(n=>import('/src/'+n+'.js')));
    const H=window.__pallanuoto,G=H.game,B=H.ball;let scena=0;
    H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();
    window.__ricezione={prese:[],lanci:[],prepara(dir=1,mano='D',tipo='teso'){
      I.resetInput();C.resetTap();H.replay.interrompiReplay();window.__seme();
      Object.assign(G,{state:'play',autoplay:false,time:100+ ++scena*10,clock:120,shot:28,period:1,
        after:null,fermoFallo:null,penalty:null,rigoriFinali:null,possTeam:H.teams[0],possT:100+scena*10,passaggi:0,scattando:false});
      H.fight.active=false;document.getElementById('menu').style.display='none';
      for(const t of H.teams){E.resetDisposizioneTattica(t);Q.applicaSchema(t,Q.copiaSchema('arco'));
        Object.assign(t,{human:t.idx===0,dir:t.idx===0?dir:-dir,timeouts:0,cambio:null,coda:[],prossimoControllo:Infinity,contro:null});}
      for(const q of H.allPlayers)Object.assign(q,{x:-8*dir,z:(q.i-3)*2,vx:0,vz:0,fx:q.team.dir,fz:0,
        act:null,cut:null,girata:null,charging:false,chargeT:0,oriz:0,orizPrec:0,excluded:false,uscendo:false,stamina:1,
        pressatoUntil:0,stunUntil:G.time+100,tackleCD:99,colpi:[],contactT:0,freeThrow:false,autobattuta:null,
        qte:null,qteDopo:G.time+100,fakeCount:0,fintaPronto:0,shootNext:false,voloPronto:false,voloTocco:-9,lunge:0});
      const t=H.teams[0],p=t.players[4],h=t.players[6],a=t.players[2],b=t.players[3];
      Object.assign(h,{x:1*dir,z:0,stunUntil:0});Object.assign(p,{x:6*dir,z:0,stunUntil:0,mano});
      Object.assign(a,{x:6*dir,z:4*dir});Object.assign(b,{x:6*dir,z:-4*dir});
      if(tipo==='morbido'){
        // Circolazione schierata: passatore entro10m dalla porta, ricevente
        // oltre6,5m,4m di servizio, nessuna pressione/cambio lato/urgenza.
        Object.assign(h,{x:5.5*dir,z:-4*dir});Object.assign(p,{x:5.5*dir,z:0});
        Object.assign(a,{x:8*dir,z:4*dir});Object.assign(b,{x:3*dir,z:-4*dir});
      }
      H.regole.giveBall(h);H.__setCtrl(h);B.holdTime=.5;
      Object.assign(B,{kind:null,shooter:null,afterShot:false,inRete:false,vx:0,vy:0,vz:0});
      window.__avanza(3);delete h.ballW;delete h.ballVistaW;
      window.__seme();T.doPass(h,p);this.p=p;this.h=h;this.a=a;this.b=b;this.t0=G.time;
      this.tipo=B.tipoPassaggio;
      this.prese=[];this.lanci=[];this.tocco=null;return this.stato();
    },stato(){
      const p=this.p;
      return {p:p.uid,a:this.a.uid,b:this.b.uid,t:G.time,inizio:this.t0,tocco:this.tocco,tipo:this.tipo,
        tiene:B.holder===p,holder:B.holder?.uid,gesto:p.act?.kind,flight:B.state==='flight',target:B.target?.uid,
        prese:this.prese.slice(),lanci:this.lanci.slice(),colpi:H.allPlayers.reduce((n,q)=>n+q.colpi.length,0)};
    },ricevi(){
      let n=0;while(B.holder!==this.p&&n<120){window.__avanza(1);n++;}
      return {fotogrammi:n,...this.stato()};
    },mira(nome){
      const p=this.p,m=this[nome],camera=H.camera,e=camera.matrixWorld.elements,L=Math.hypot(e[0],e[2])||1;
      const a=H.ball3d.position.clone().set(p.x,.2,p.z).project(camera),b=a.clone().set(m.x,.2,m.z).project(camera);
      const sx=(b.x-a.x)*camera.aspect,sz=a.y-b.y,sl=Math.hypot(sx,sz),R=document.getElementById('joy').offsetWidth/2+6;
      // La direzione nasce dai pixel e attraversa il normale joystick touch.
      return {x:90,y:innerHeight*.6,dx:sx/sl*R*.9,dy:sz/sl*R*.9,rx:e[0]/L,rz:e[2]/L};
    },annulla(caso){
      if(caso==='blur')window.dispatchEvent(new Event('blur'));
      if(caso==='reset')C.resetTap();
      if(caso==='controllo'){H.__setCtrl(this.a);window.__avanza(1);H.__setCtrl(this.p);}
      if(caso==='numero'){const n=this.p.num;this.p.num=n===13?12:13;window.__avanza(1);this.p.num=n;}
      if(caso==='scheda'){const s=this.p.scheda;this.p.scheda={...s};window.__avanza(1);this.p.scheda=s;}
      if(caso==='possesso')G.possT+=1;
      if(caso==='revisione')B.revisioneTiro+=1;
      if(caso==='tiratore')B.shooter=this.a;
      if(caso==='destinatario'){B.target=this.a;window.__avanza(1);B.target=this.p;}
      if(caso==='libera'){B.state='free';window.__avanza(1);B.state='flight';B.kind='pass';B.target=this.p;}
      // Isola la scadenza senza cambiare identità/revisione del passaggio:
      // il successivo arrivo resta affidato alla fisica ordinaria.
      if(caso==='scadenza')G.time+=.3;
    }};
  });
  const cdp=await page.context().newCDPSession(page);let attivi=[],joy=null;
  async function invia(tipo,punti){
    if(tipo==='touchEnd'&&!attivi.length)return;
    await cdp.send('Input.dispatchTouchEvent',{type:tipo,touchPoints:punti});
    attivi=tipo==='touchEnd'?(punti.length?attivi.filter(p=>!punti.some(q=>q.id===p.id)):[]):tipo==='touchCancel'?[]:punti.map(p=>({...p}));
  }
  const avanza=n=>page.evaluate(n=>window.__avanza(n),n);
  const stato=()=>page.evaluate(()=>window.__ricezione.stato());
  async function prepara(dir=1,mano='D',tipo='teso'){
    await invia('touchEnd',[]);joy=null;
    const s=await page.evaluate(({dir,mano,tipo})=>window.__ricezione.prepara(dir,mano,tipo),{dir,mano,tipo});
    assert.equal(s.tipo,tipo,'il tipo viene scelto dal gioco al lancio, senza forzarlo');return s;
  }
  async function mira(nome){
    const m=await page.evaluate(nome=>window.__ricezione.mira(nome),nome);
    if(!joy)await invia('touchStart',[{id:1,x:m.x,y:m.y}]);
    joy={id:1,x:m.x+m.dx,y:m.y+m.dy};await invia('touchMove',[joy,...attivi.filter(p=>p.id!==1)]);
  }
  async function premi(tasto='pass'){
    const box=await page.locator(`.tb[data-b="${tasto}"]`).boundingBox();assert.ok(box,'comando touch visibile '+tasto);
    await invia('touchStart',[...attivi.filter(p=>p.id!==2),{id:2,x:box.x+box.width/2,y:box.y+box.height/2}]);
    await page.evaluate(()=>{window.__ricezione.tocco=window.__pallanuoto.game.time;});
  }
  async function rilascia(tutto=true){
    if(tutto){await invia('touchEnd',[]);joy=null;}
    else {const dito=attivi.find(p=>p.id===2);if(dito)await invia('touchEnd',[dito]);}
  }
  const ricevi=()=>page.evaluate(()=>window.__ricezione.ricevi());
  const risultati=[],calibrazioni=[];
  function presaVera(s){
    const presa=s.prese.find(x=>x.uid===s.p);assert.ok(presa?.fisica&&presa.passaggio,'presa reale del passaggio '+JSON.stringify(s));
    assert.equal(presa.tipo,s.tipo,'la presa conserva il tipo reale del passaggio in arrivo');
    if(s.tipo==='morbido')assert.ok(presa.y<.65,'passaggio morbido raccolto basso sull’acqua '+JSON.stringify(presa));return presa;
  }
  function nessunPassaggio(s,nome){
    assert.equal(s.lanci.filter(x=>x.uid===s.p&&x.kind==='pass').length,0,nome+': nessun passaggio residuo '+JSON.stringify(s));
    assert.equal(s.colpi,0,nome+': nessun contrasto involontario');
  }
  for(const tipo of ['teso','morbido'])for(const dir of [1,-1])for(const mano of ['D','S']){
    await prepara(dir,mano,tipo);const base=await ricevi(),presaBase=presaVera(base);
    calibrazioni.push({tipo:base.tipo,dir,mano,fotogrammi:base.fotogrammi,presaY:presaBase.y});
    assert.ok(base.fotogrammi>=16,'il passaggio lascia una vera finestra anticipata '+JSON.stringify(base));
    for(const caso of ['tocco','tenuto','nuova-direzione','troppo-presto']){
      await prepara(dir,mano,tipo);
      if(caso!=='troppo-presto')await avanza(base.fotogrammi-4);
      await mira('a');await premi();await avanza(1);
      if(caso!=='tenuto'&&caso!=='troppo-presto')await rilascia();
      const arrivo=await ricevi(),presa=presaVera(arrivo),anticipo=presa.t-arrivo.tocco;
      if(caso==='troppo-presto')assert.ok(anticipo>.2,'tocco realmente fuori dalla finestra');
      else assert.ok(anticipo>0&&anticipo<=.2,'tocco realmente prima della presa e vicino '+JSON.stringify(arrivo));
      if(caso==='nuova-direzione'){await mira('b');await premi();await avanza(1);await rilascia();}
      await avanza(90);const dopo=await stato(),lanci=dopo.lanci.filter(x=>x.uid===dopo.p&&x.kind==='pass');
      if(caso==='troppo-presto')nessunPassaggio(dopo,caso);
      else {
        assert.equal(lanci.length,1,caso+': un solo passaggio concreto '+JSON.stringify(dopo));
        assert.equal(lanci[0].target,caso==='nuova-direzione'?dopo.b:dopo.a,caso+': direzione intenzionale');
        assert.ok(dopo.prese.some(x=>x.uid===lanci[0].target&&x.fisica),caso+': anche il passaggio seguente viene preso realmente');
        assert.equal(dopo.lanci.length,1,caso+': tenere PASSA non crea una catena alla prossima presa');
        assert.equal(dopo.colpi,0,'nessun contrasto involontario');
      }
      risultati.push({tipo:arrivo.tipo,dir,mano,caso,anticipo,presaY:presa.y,lanci:lanci.length,tipiUscita:lanci.map(x=>x.tipo)});
    }
  }
  const n=calibrazioni[0].fotogrammi;
  for(const caso of ['blur','pausa','touchcancel','reset','controllo','numero','scheda','possesso','revisione','tiratore','destinatario','libera','scadenza','tiro','lob','cmd']){
    await prepara();await avanza(n-4);await mira('a');await premi();await avanza(1);
    if(caso!=='touchcancel')await rilascia();
    if(caso==='pausa'){
      await page.keyboard.press('p');await avanza(1);await page.keyboard.press('p');await avanza(1);
    }else if(caso==='touchcancel'){
      await invia('touchCancel',[]);joy=null;
    }else if(caso==='tiro'){
      await premi('shoot');await avanza(1);await rilascia();
    }else if(caso==='lob'||caso==='cmd'){
      const key=caso==='lob'?'l':'f';await page.keyboard.down(key);await avanza(1);await page.keyboard.up(key);
    }else await page.evaluate(caso=>window.__ricezione.annulla(caso),caso);
    const arrivo=await ricevi();presaVera(arrivo);await avanza(90);const dopo=await stato();nessunPassaggio(dopo,caso);
    if(caso==='tiro')assert.equal(dopo.lanci.filter(x=>x.uid===dopo.p&&x.kind==='shot').length,1,'TIRO nuovo prevale sul passaggio anticipato');
    risultati.push({tipo:dopo.tipo,dir:1,mano:'D',caso,lanci:dopo.lanci.filter(x=>x.uid===dopo.p&&x.kind==='pass').length});
  }
  await prepara();await avanza(n-4);await mira('a');await premi();await avanza(1);
  const intercetto=await page.evaluate(()=>{
    const H=window.__pallanuoto,T=window.__ricezione,B=H.ball,o=H.teams[1].players[4];
    Object.assign(o,{x:T.p.x,z:T.p.z,stunUntil:0,decideT:100});T.p.z+=2;B.target=o;
    for(let i=0;i<45&&B.holder!==o;i++)window.__avanza(1);
    return {preso:B.holder===o,uid:o.uid,...T.stato()};
  });
  assert.ok(intercetto.preso&&intercetto.prese.some(x=>x.uid===intercetto.uid&&x.fisica),'avversario prende realmente il passaggio');
  await avanza(2);nessunPassaggio(await stato(),'intercetto-con-PASSA-ancora-premuto');
  risultati.push({tipo:intercetto.tipo,dir:1,mano:'D',caso:'intercetto-con-PASSA-ancora-premuto',lanci:0});await rilascia();
  const tocchi=await page.evaluate(()=>window.__tocchi);
  assert.ok(tocchi.some(x=>x.vero&&x.tasto==='pass'),'PASSA usa veri eventi touch del browser');
  assert.ok(tocchi.some(x=>x.vero&&x.tasto==='shoot'),'TIRO sostitutivo usa veri eventi touch del browser');
  assert.deepEqual(errori,[]);
  if(arg('salva'))fs.writeFileSync(arg('salva'),JSON.stringify({calibrazioni,risultati,errori},null,2)+'\n');
  console.log(`PASS passaggio-ricezione v0.96: ${risultati.length} scene,${calibrazioni.length} prese di controllo,teso/morbido reali,2versi/2mani,touch vero e annullamenti`);
}finally{await browser.close();await server.close();}

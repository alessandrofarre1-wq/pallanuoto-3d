// v2.33 (Ale: «si possa fare un retro passaggio al portiere»; «per il controfallo la palla venga passata principalmente al portiere e non a un compagno»;
// «i giocatori, tutti, sia attacco sia difesa, già si muovono per impostare l'azione successiva»; «almeno un giocatore … deve battere il fallo»).
// Nella pagina vera, senza disegno: passaggio indietro di chi gioca e del computer, controfallo sotto porta e lontano dal portiere, nei due versi.
// Uso: node tests/controfallo-portiere-v233.mjs [--dettagli]
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[];
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});await server.listen();let browser=null;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:640,height:360}});page.setDefaultTimeout(120000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ window.__caso=null;let seed=31;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return window.__caso??(seed+.5)/4294967296;};window.__ritmo=1;let ora=0;performance.now=()=>ora;
    window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{ora+=1000/60;window.__raf(ora);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}?telecronaca=0`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,G=H.game,B=H.ball,R=await import('/src/regole.js'),{setCtrl}=await import('/src/stato.js'),T=await import('/src/tiri.js');
    H.renderer.render=()=>{};H.senzaDisegno=true;H.senzaCorpi=true;H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();
    G.autoplay=true;setCtrl(null);for(const t of H.teams)t.human=false;for(let i=0;i<200;i++)window.__passo();
    const pulisci=()=>{ H.replay.interrompiReplay();H.cronaca.svuota();Object.assign(G,{state:'play',after:null,penalty:null,rimessaLaterale:null,fermoFallo:null,clock:400,shot:20});Object.assign(H.fight,{active:false,boa:null,def:null});
      for(const t of H.teams)Object.assign(t,{contro:null,cambio:null,coda:[],blocco:null,retroT:null,apre:null,entrataAzione:null,atkPlay:0,defPlay:2});
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,cut:null,excluded:false,uscendo:false,stunUntil:0,vx:0,vz:0,oriz:0,stamina:1,pressatoUntil:0,freeThrow:false,fakedUntil:0,tackleCD:9,allontanaFallo:null}); };
    // attacco schierato di A davanti alla porta di D: i sei al loro posto, ognuno con il suo uomo a un metro dalla parte della porta
    const POSTI=[[2.3,6],[5.5,4.4],[7,0],[5.5,-4.4],[2.3,-6],[2.4,.4]];
    const schiera=A=>{ const D=H.teams[1-A.idx],g=12.5*A.dir;Object.assign(A.players[0],{x:-11.8*A.dir,z:0});Object.assign(D.players[0],{x:g-A.dir*.7,z:0});
      POSTI.forEach(([d,z],i)=>{ const x=g-A.dir*d;Object.assign(A.players[i+1],{x,z,fx:A.dir,fz:0});const u=Math.hypot(g-x,z);Object.assign(D.players[i+1],{x:x+(g-x)/u*.95,z:z-z/u*.95,fx:-A.dir,fz:0}); });return D; };
    const fallo=(idx,chi,dove,palla=chi)=>{ pulisci();const A=H.teams[idx],D=schiera(A),c=A.players[chi],d=D.players[chi];R.giveBall(A.players[palla]);if(dove){Object.assign(c,{x:12.5*A.dir-A.dir*dove,z:1});Object.assign(d,{x:c.x+A.dir*.9,z:1});if(palla===chi)Object.assign(B,{x:c.x,z:c.z,y:.3});}
      for(let i=0;i<4;i++)window.__passo();const campo=t=>t.players.filter(p=>!p.isGK);
      R.sfondamento(c,d);const r=G.rimessaLaterale,inizio=new Map(H.allPlayers.map(p=>[p,{x:p.x,z:p.z}])),o={portiere:r.battitore.isGK,batte:r.battitore.num,fasi:[],dueD:0,passo:0,vicini:0};let f=0,prima=null;
      const media=(t,k)=>campo(t).filter(p=>p!==r.battitore&&p!==r.raccoglitore).map(p=>(p.x-inizio.get(p).x)*k).reduce((a,b)=>a+b,0)/campo(t).length;
      while(G.state==='stop'&&f<900){ f++;if(!o.fasi.includes(r.fase))o.fasi.push(r.fase);const b=[B.x,B.y,B.z];if(prima)o.passo=Math.max(o.passo,Math.hypot(b[0]-prima[0],b[1]-prima[1],b[2]-prima[2]));prima=b;
        if(f===50){o.attacco50=+media(D,D.dir).toFixed(2);o.difesa50=+media(A,D.dir).toFixed(2);o.fermi=campo(D).concat(campo(A)).filter(p=>p!==r.battitore&&p!==r.raccoglitore&&Math.hypot(p.x-inizio.get(p).x,p.z-inizio.get(p).z)<.25).length;}
        if(f>30)o.vicini=Math.max(o.vicini,campo(D).filter(p=>p!==r.battitore&&Math.hypot(p.x-B.x,p.z-B.z)<.7).length);
        window.__passo(); }
      Object.assign(o,{secondi:+(f/60).toFixed(2),attacco:+media(D,D.dir).toFixed(2),difesa:+media(A,D.dir).toFixed(2),palla:B.holder===r.battitore,libero:!!B.holder?.freeThrow,contro:!!D.contro,possesso:G.possTeam===D});
      const h=B.holder;let g=0;while(B.holder===h&&G.state==='play'&&g++<420)window.__passo();o.rilancia=+(g/60).toFixed(2);o.a=B.kind==='pass'&&!!B.target&&B.target.team===D&&!B.target.isGK;return o; };
    // Passaggio indietro di chi gioca: la levetta punta il portiere, un compagno è spostato di «gradi»
    const indietro=(idx,metà,gradi)=>{ pulisci();const t=H.teams[idx],o=H.teams[1-idx],p=t.players[3],k=t.players[0],c=t.players[4];t.players.forEach((q,i)=>Object.assign(q,{x:t.dir*(8+i*.3),z:-7+i*2.3}));o.players.forEach((q,i)=>Object.assign(q,{x:t.dir*11,z:-7+i*2.3}));
      Object.assign(p,{x:metà?-t.dir*3:t.dir*2.5,z:2,fx:-t.dir,fz:0});Object.assign(k,{x:-t.dir*11.6,z:0});const a=Math.atan2(k.z-p.z,k.x-p.x),b=a+gradi*Math.PI/180;if(gradi!==null)Object.assign(c,{x:p.x+Math.cos(b)*5,z:p.z+Math.sin(b)*5});
      R.giveBall(p);return T.humanPassTarget(p,Math.cos(a),Math.sin(a))===k?'portiere':T.humanPassTarget(p,Math.cos(a),Math.sin(a))===c?'compagno':'altro'; };
    const arriva=idx=>{ indietro(idx,true,40);const p=B.holder,k=p.team.players[0],prima=H.teams.map(t=>t.score);T.startAct(p,'pass',.23,()=>T.doPass(p,k));let f=0;while(B.holder!==k&&f++<240)window.__passo();return [B.holder===k,+(f/60).toFixed(2),H.teams.every((t,i)=>t.score===prima[i])]; };
    // Computer: marcato stretto nella propria metà, compagni tutti coperti, portiere libero
    const computer=(idx,caso,libero)=>{ pulisci();const t=H.teams[idx],o=H.teams[1-idx],p=t.players[3],k=t.players[0];const posa=()=>{ Object.assign(p,{x:-t.dir*4.5,z:1});Object.assign(o.players[3],{x:p.x+t.dir*.95,z:1});Object.assign(k,{x:-t.dir*11.6,z:0});
        [1,2,4,5,6].forEach((i,n)=>{Object.assign(t.players[i],{x:t.dir*(1+n*.4),z:-7+n*3.4});Object.assign(o.players[i],{x:t.players[i].x-t.dir*(libero&&i===2?6:.8),z:t.players[i].z});});for(const q of H.allPlayers){q.tackleCD=9;if(q!==k)q.vx=q.vz=0;} };
      posa();R.giveBall(p);t.contro=null;window.__caso=caso;let esito='tiene';for(let f=0;f<75;f++){posa();G.shot=20;window.__passo();if(B.kind==='pass'){esito=B.target===k?'portiere':'compagno';break;}if(B.holder!==p){esito='altro';break;}}window.__caso=null;return esito; };
    return {sotto:[0,1].map(i=>fallo(i,6,null)),lontano:[0,1].map(i=>fallo(i,3,20)),fuoriPalla:[0,1].map(i=>fallo(i,6,null,2)),
      indietro:[0,1].map(i=>[indietro(i,true,null),indietro(i,true,40),indietro(i,true,15),indietro(i,true,3),indietro(i,false,null),indietro(i,false,15)]),arriva:[0,1].map(arriva),computer:[0,1].map(i=>[computer(i,.29,false),computer(i,.6,false),computer(i,.29,true)])};
  });
  if(process.argv.includes('--dettagli'))console.log(JSON.stringify(r,null,1).replace(/\n\s+/g,' '));
  for(const [caso,elenco] of [['sotto porta',r.sotto],['fuori palla',r.fuoriPalla]])for(const o of elenco){ const n=caso+' '+JSON.stringify(o);
    assert.ok(o.portiere&&o.palla&&o.possesso,'la palla va al portiere: '+n);assert.ok(!o.fasi.includes('volo')||!o.libero,'chi raccoglie batte il fallo passandola: '+n);
    assert.ok(o.attacco>1.2,'chi ha preso palla riparte al fischio: '+n);assert.ok(o.difesa>1.2,'chi l’ha persa torna subito a difendere: '+n);assert.ok(o.vicini<=1,'sulla palla ci va uno solo: '+n);
    assert.ok(o.contro,'la controfuga continua dopo la ripresa: '+n);assert.ok(o.secondi<4,'ripresa svelta: '+n);assert.ok(o.passo<.48,'la palla non salta: '+n);assert.ok(o.a&&o.rilancia<5,'poi il portiere serve un compagno: '+n); }
  for(const o of r.lontano)assert.ok(!o.portiere&&o.palla&&o.libero&&o.difesa>.8,'lontano dal portiere la batte chi ha subito il fallo: '+JSON.stringify(o));
  assert.deepEqual(r.indietro,[0,1].map(()=>['portiere','portiere','portiere','compagno','portiere','compagno']),'si punta il portiere come un compagno; oltre metà campo solo se dietro non c’è nessun altro');
  for(const [preso,secondi,porta] of r.arriva)assert.ok(preso&&secondi<2.5&&porta,'il portiere la riceve: '+r.arriva);
  assert.deepEqual(r.computer,[0,1].map(()=>['portiere','tiene','compagno']),'il computer marcato torna dal portiere, ma solo ogni tanto e mai se un compagno è libero');
  assert.deepEqual(errori,[]);
  console.log(`PASS controfallo e retropassaggio: palla al portiere in ${r.sotto[0].secondi} s, intanto chi attacca avanza di ${r.sotto[0].attacco} m e chi difende torna di ${r.sotto[0].difesa} m`);
}finally{ await browser?.close();await server.close(); }

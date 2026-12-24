// v1.79 TIRO FINO AL COSTUME (Ale, con una sua foto del 2013: «il giocatore per tirare sale fino al costume»). Sul modello disegnato, per il
// tiro tenuto di chi gioca e per quello del computer, destri e mancini, verso entrambe le porte:
//  - il bacino arriva al pelo dell'acqua, ginocchia e piedi restano sotto;
//  - il braccio che tira si apre indietro quasi teso con la palla, la mano libera sta avanti sul pelo dell'acqua;
//  - la salita e la discesa sono continue; chi è marcato, stanco, vicino alla porta o tira di polso resta basso come prima;
//  - è solo disegno: palla del gioco, partenza e tempi sono gli stessi con e senza.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390}}),errori=[];page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{let s=106;window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};window.__seme=x=>{s=x;};window.requestAnimationFrame=()=>1;});
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:60000});
  const casi=await page.evaluate(async()=>{
    const [S,P,A,R,F]=await Promise.all(['stato','grafica/pose','tiri','regole','fisica'].map(n=>import('/src/'+n+'.js')));
    window.__pallanuoto.renderer.render=()=>{};const dt=1/60,deg=a=>a*180/Math.PI;let numero=0;
    const gioca=(c,dir,mano,spento)=>{
      window.__seme(4000+numero);const t=S.teams[0],o=S.teams[1];t.dir=dir;o.dir=-dir;S.fight.active=false;
      for(const q of S.allPlayers) Object.assign(q,{x:-8*dir+q.i*.4,z:q.team===t?-8:8,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,charging:false,chargeT:0,oriz:0,orizPrec:0,phase:0,J:null,palmi:null,spina:null,
        giuntiVista:null,bracciaVista:null,ballW:null,ballVistaW:null,excluded:false,uscendo:false,freeThrow:false,pressatoUntil:0,stunUntil:0,contactT:0,turnedUntil:0,pesca:null,pescaDi:null,ricevutoPassaggio:false,
        fintaPronto:0,fakeUntil:0,autobattuta:null,pressatoDa:null,voloPronto:false,scivolaAI:false,dopoTiro:null,stamina:1});
      Object.assign(S.game,{state:'play',time:300+ ++numero*10,possT:1,possTeam:t,penalty:null,rigoriFinali:null,autoplay:false});
      const p=t.players[4],gx=12.5*dir,d=o.players[4];Object.assign(p,{x:gx-dir*(c.dist??7),z:.8*dir,mano,fx:dir,fz:0,stamina:c.fiato??1});
      if(c.marcato) Object.assign(d,{x:p.x+dir*.9,z:p.z});
      R.giveBall(p);S.ball.holdTime=.5;
      const passo=atti=>{S.game.time+=dt;if(atti)A.updateActs(dt);F.movePlayer(p,0,0,false,dt);P.updateRig(p,dt,S.game.time);};
      for(let n=0;n<30;n++)passo(false);
      if(c.tenuta){for(let n=0;n<60;n++){p.charging=true;p.chargeT=Math.min(.9,p.chargeT+dt*1.2);passo(false);}}
      const ok=A.startAct(p,c.kind||'shot',c.wind??.12,()=>A.doShoot(p,.9,false,0));if(spento&&p.act)p.act.costume=0;
      const O=p.mesh.corpo.ossa,v=q=>{const e=q.matrixWorld.elements;return[e[12],e[13],e[14]];},m=mano==='S'?'S':'D',l=mano==='S'?'D':'S',serie=[];let lancio=null;
      for(let n=0;n<70;n++){passo(true);p.mesh.g.updateWorldMatrix(true,true);
        const sd=v(O['brac'+m]),el=v(O['avam'+m]),mn=v(O['mano'+m]),sl=v(O['brac'+l]),ml=v(O['mano'+l]),a=sd.map((x,i)=>x-el[i]),b=mn.map((x,i)=>x-el[i]);
        serie.push({tiene:S.ball.holder===p,bacino:v(O.bacino)[1],spalle:(sd[1]+sl[1])/2,ginocchio:Math.max(v(O.gambaD)[1],v(O.gambaS)[1]),piede:Math.max(v(O.piedeD)[1],v(O.piedeS)[1]),
          gomito:deg(Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/Math.hypot(...a)/Math.hypot(...b))))),dietro:-((mn[0]-(sd[0]+sl[0])/2)*p.fx+(mn[2]-(sd[2]+sl[2])/2)*p.fz),
          libera:ml[1],avanti:(ml[0]-sl[0])*p.fx+(ml[2]-sl[2])*p.fz,palla:p.ballW?[...p.ballW]:null,distanza:p.ballVistaW?Math.hypot(...p.ballVistaW.map((x,i)=>x-mn[i])):0});
        if(!lancio&&S.ball.holder!==p)lancio=[n,S.ball.x,S.ball.y,S.ball.z,S.ball.vx,S.ball.vy,S.ball.vz].map(x=>+x.toFixed(9)); }
      return {ok:ok!==false,serie,lancio};
    };
    const scene=[{nome:'tenuto',tenuta:true,alto:true},{nome:'computer',wind:.3,alto:true},{nome:'computer rapido',alto:true},{nome:'marcato',marcato:true},{nome:'stanco',fiato:.25},{nome:'vicino',dist:4},{nome:'polso',kind:'polso',wind:.04}];
    const esiti=[];
    for(const c of scene)for(const dir of [1,-1])for(const mano of ['D','S']){ const n=numero,a=gioca(c,dir,mano,false);numero=n;const b=gioca(c,dir,mano,true);
      const prese=a.serie.filter(x=>x.tiene),cima=prese.reduce((x,y)=>y.bacino>x.bacino?y:x,prese[0]),teso=prese.reduce((x,y)=>y.dietro>x.dietro?y:x,prese[0]);
      const scatto=s=>s.reduce((m,x,i)=>i?Math.max(m,Math.abs(x.bacino-s[i-1].bacino)/dt):m,0),velocita=scatto(a.serie),normale=scatto(b.serie);
      esiti.push({nome:c.nome,alto:!!c.alto,dir,mano,ok:a.ok,bacino:cima.bacino,spalle:Math.max(...prese.map(x=>x.spalle)),ginocchio:Math.max(...a.serie.map(x=>x.ginocchio)),piede:Math.max(...a.serie.map(x=>x.piede)),gomito:teso.gomito,dietro:teso.dietro,
        libera:cima.libera,avanti:cima.avanti,velocita,normale,distanza:Math.max(...prese.map(x=>x.distanza)),fine:a.serie.at(-1).bacino,
        uguale:JSON.stringify([a.lancio,a.serie.map(x=>x.palla)])===JSON.stringify([b.lancio,b.serie.map(x=>x.palla)]),lancio:!!a.lancio}); }
    return esiti;
  });
  const tondo=c=>Object.fromEntries(Object.entries(c).map(([k,v])=>[k,typeof v==='number'?+v.toFixed(3):v]));
  if(process.argv.includes('--tutto'))for(const c of casi)console.log(JSON.stringify(tondo(c)));
  for(const c of casi){ const n=`${c.nome} ${c.mano} verso ${c.dir>0?'destra':'sinistra'}: ${JSON.stringify(tondo(c))}`;
    assert.ok(c.ok&&c.lancio,'il tiro parte · '+n);assert.ok(c.uguale,'solo disegno: palla e lancio identici · '+n);
    assert.ok(c.ginocchio<-.3&&c.piede<-.5,'ginocchia e piedi sott’acqua · '+n);assert.ok(c.velocita<Math.max(3.4,c.normale+.6),'salita e discesa senza scatti in più rispetto al tiro normale · '+n);
    if(c.alto){ assert.ok(c.bacino>-.06&&c.bacino<.03,'bacino al pelo dell’acqua · '+n);assert.ok(c.spalle>.33,'busto tutto fuori · '+n);
      assert.ok(c.gomito>=125&&c.gomito<=172,'braccio quasi teso · '+n);assert.ok(c.dietro>.3,'palla dietro le spalle · '+n);
      assert.ok(c.libera>-.06&&c.libera<.2&&c.avanti>.2,'mano libera avanti sul pelo dell’acqua · '+n);assert.ok(c.distanza<.2,'palla in mano · '+n);assert.ok(c.fine<-.2,'poi torna giù · '+n); }
    else assert.ok(c.bacino<-.14,'resta basso come prima · '+n); }
  assert.deepEqual(errori,[]);
  const alti=casi.filter(c=>c.alto),m=(k,f)=>f(...alti.map(c=>c[k])).toFixed(2);
  console.log(`PASS tiro fino al costume: ${casi.length} tiri; bacino ${m('bacino',Math.min)}…${m('bacino',Math.max)} m (prima −0,16), spalle fino a ${m('spalle',Math.max)} m, palla ${m('dietro',Math.min)}-${m('dietro',Math.max)} m dietro le spalle, palla e lancio del gioco identici`);
}finally{await browser.close();await server.close();}

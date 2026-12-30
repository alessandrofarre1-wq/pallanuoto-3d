// v2.64, settimo video del portiere (Ale, 29/12): il portiere del computer con un avversario addosso e nessuno da servire nuota con la palla verso l'acqua
// libera, torna dritto e solo allora passa. Prima restava fermo con la palla in mano. Quattro scene (avversario dai due lati e davanti) più quella senza
// avversari, in cui passa dal posto come sempre. Uso: npm run nuota-passa
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(300000);const errori=[];page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{let s=5;window.__rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}?telecronaca=0`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),R=await import('/src/regole.js');H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();const G=H.game,B=H.ball,A=H.teams[0],k=A.players[0];
    G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;for(let i=0;i<240;i++)window.__passo();
    const d=A.dir,gx=-12.5*d,D=H.teams[1].players.filter(q=>!q.isGK),C=A.players.filter(q=>!q.isGK);
    // compagni coperti dal loro avversario fino al momento di passare: è proprio il caso in cui non c'è nessuno da servire subito
    const scena=(nome,z,ox,oz)=>{
      Object.assign(G,{penalty:null,after:null,state:'play',possTeam:A,possT:G.time});H.fight.active=false;for(const t of H.teams)t.contro=null;
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,scappaPortiere:null});
      Object.assign(k,{x:gx+d*.9,z,fx:d,fz:0});R.giveBall(k);if(ox!==null)Object.assign(D[0],{x:gx+d*ox,z:oz,fx:-d,fz:0});
      const o={nome,nuota:0,partenze:0,metri:0,passa:null,oriz:0,vicino0:null,vicino1:null,porta:[9,0],lato:0,x0:k.x,z0:k.z};let prima=null;
      for(let f=0;f<300&&!o.passa;f++){
        C.forEach((q,i)=>{q.x=gx+d*(9+i*.6);q.z=-7+i*2.8;q.vx=q.vz=0;q.act=null;});
        D.forEach((q,i)=>{if(i===0&&ox!==null)return;q.x=gx+d*(9.8+i*.6);q.z=-9+i*2.8;q.vx=q.vz=0;q.act=null;});
        if(ox!==null)D[0].act=null;G.shot=25;G.clock=200;window.__passo();H.replay.interrompiReplay();
        const s=k.scappaPortiere,v=Math.hypot(D[0].x-k.x,D[0].z-k.z),m=(k.x-gx)*d;
        if(s&&s!==prima){o.partenze++;o.vicino0=v;prima=s;}if(s&&s.fineT===null)o.nuota=Math.max(o.nuota,k.oriz);
        o.porta=[Math.min(o.porta[0],m),Math.max(o.porta[1],m)];o.lato=Math.max(o.lato,Math.abs(k.z));
        if(k.act?.kind==='pass'&&!o.passa){o.passa=+(f/60).toFixed(2);o.oriz=k.oriz;o.vicino1=v;o.metri=Math.hypot(k.x-o.x0,k.z-o.z0);}
        if(B.state!=='held'&&!o.passa){o.passa=-1;}
      }
      return o;
    };
    return [scena('da destra',.8,2.6,1.3),scena('da sinistra',-.8,2.6,-1.3),scena('davanti',0,2.5,.05),scena('di lato, stretto',.2,1.6,1.5),scena('nessuno addosso',.3,null,null)];
  });
  assert.deepEqual(errori,[],'nessun errore nella pagina');
}finally{await browser.close();await server.close();}
for(const o of r)console.log(`${o.nome}: ${o.partenze?`nuota ${o.metri.toFixed(1)} m, avversario da ${o.vicino0.toFixed(1)} a ${o.vicino1?.toFixed(1)} m, `:''}passa dopo ${o.passa} s con il corpo inclinato ${o.oriz.toFixed(2)}, fra ${o.porta.map(v=>v.toFixed(1)).join(' e ')} m dalla linea`);
for(const o of r){
  assert.ok(o.passa>0,`${o.nome}: alla fine passa la palla`);
  if(o.nome==='nessuno addosso'){assert.equal(o.partenze,0,'senza avversari vicini passa dal posto');assert.ok(o.metri<.8,'e non si sposta');continue;}
  assert.equal(o.partenze,1,`${o.nome}: nuota via una volta sola`);
  assert.ok(o.nuota>.85,`${o.nome}: nuota davvero, disteso (${o.nuota.toFixed(2)})`);
  assert.ok(o.metri>1.8&&o.metri<4,`${o.nome}: si sposta di qualche metro (${o.metri.toFixed(1)})`);
  assert.ok(o.vicino1>o.vicino0+.6,`${o.nome}: guadagna acqua dall'avversario`);
  assert.ok(o.oriz<=.3,`${o.nome}: quando passa è tornato dritto (${o.oriz.toFixed(2)})`);
  assert.ok(o.passa<4.5,`${o.nome}: non ci mette troppo (${o.passa} s)`);
  assert.ok(o.porta[0]>.5&&o.porta[1]<5.8&&o.lato<6.6,`${o.nome}: resta davanti alla sua porta`);
}
console.log("PASS il portiere del computer nuota verso l'acqua libera, torna dritto e poi passa");

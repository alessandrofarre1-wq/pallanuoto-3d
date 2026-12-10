// Sonda (v1.19, punto 04 della consegna: «forza, tecnica ed equilibrio nelle fasi del duello centroboa–marcatore»): mette il
// centroboa e il suo marcatore in scene ferme e misura, al variare della Forza dei due (60 o 96), come finisce il duello:
// 1. con la palla al centroboa e il marcatore dietro (lotta.js boaHold): espulsione, fallo, fallo in attacco, palla rubata, tiro,
//    girata, scarico;
// 2. senza palla, con la palla sul perimetro (lottaSenzaPalla): espulsioni, falli e falli in attacco al secondo;
// 3. la lotta per la posizione: il centroboa nuota verso il suo posto, il marcatore in pressing cerca l'anticipo; quanto tempo il
//    centroboa resta servibile.
// Uso: node strumenti/sonda-duello-boa.mjs [--prove=300] [--porta=4391]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const prove=+(arg('prove')||300), porta=+(arg('porta')||4391);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:porta,strictPort:true}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390}});
  const errori=[];page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{
    let s=19;window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    window.requestAnimationFrame=()=>1;
  });
  await page.goto(`http://127.0.0.1:${porta}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto,null,{polling:100,timeout:60000});
  const out=await page.evaluate(async prove=>{
    const [C,F,L,S]=await Promise.all([import('/src/centroboa.js'),import('/src/fisica.js'),import('/src/lotta.js'),import('/src/stato.js')]);
    const {game:G,ball:B,teams,allPlayers}=S,dt=1/60;let scena=0;
    const annuncia=[];
    function prepara(fb,fd){
      Object.assign(G,{state:'play',autoplay:true,time:200+(++scena)*20,possT:scena,possTeam:teams[0],penalty:null,shot:20,clock:300,period:2,after:null});
      for(const q of allPlayers){
        Object.assign(q,{x:-9+q.i*2.7,z:q.team.idx?9:-9,vx:0,vz:0,fx:q.team.dir,fz:0,act:null,oriz:0,girata:null,turnedUntil:0,stamina:1,excluded:false,uscendo:false,freeThrow:false,pressatoUntil:0,stunUntil:0,contactT:0,charging:false,chargeT:0,cut:null});
        q.team.human=false;
      }
      const t=teams[0],b=t.players[1],d=C.difensoreCentro(b),h=t.players[4],dir=t.dir;
      b.s={...b.s,frz:fb};d.s={...d.s,frz:fd};
      b.x=S.goalX(t)-dir*3;b.z=0;b.fx=-dir;b.fz=0;d.x=b.x+dir*.9;d.z=0;d.fx=-dir;d.fz=0;h.x=b.x-dir*4;h.z=2;
      B.state='held';B.holder=h;B.x=h.x;B.z=h.z;B.holdTime=0;S.setCtrl(t.players[3]);S.fight.active=false;S.fight.possT=-1;
      for(const q of t.players)q.team.defPlay=1;
      return {b,d,h,t,dir};
    }
    const esitoConPalla=(b,d,t)=>d.excluded?'espulsione':G.penalty?'rigore':B.holder&&B.holder.team!==t?(B.holder.freeThrow?'fallo in attacco':'rubata'):
      b.freeThrow?'fallo':b.girata?'girata':b.act?(b.act.kind==='pass'?'scarico':'tiro'):B.state!=='held'||B.holder!==b?'altro':null;
    const risultati={conPalla:{},senzaPalla:{},posizione:{}};
    for(const [fb,fd] of [[96,60],[78,78],[60,96]]){
      const chiave=`boa ${fb} · marcatore ${fd}`;
      // 1. con la palla
      const c={};
      for(let k=0;k<prove;k++){
        const {b,d,t}=prepara(fb,fd);B.holder=b;B.x=b.x;B.z=b.z;
        let e=null;
        for(let i=0;i<60*6&&!e;i++){G.time+=dt;B.holdTime+=dt;L.updateFight(dt);e=esitoConPalla(b,d,t);}
        c[e||'ancora in lotta']=(c[e||'ancora in lotta']||0)+1;
      }
      risultati.conPalla[chiave]=c;
      // 2. senza palla: eventi al secondo con la palla ferma sul perimetro
      const s={espulsione:0,fallo:0,'fallo in attacco':0,secondi:0};
      for(let k=0;k<prove;k++){
        const {b,d,h,t}=prepara(fb,fd);
        for(let i=0;i<60*4;i++){
          G.time+=dt;s.secondi+=dt;L.updateFight(dt);
          if(d.excluded){s.espulsione++;break;}
          if(h.freeThrow){s.fallo++;break;}
          if(B.holder&&B.holder.team!==t){s['fallo in attacco']++;break;}
        }
      }
      risultati.senzaPalla[chiave]=s;
      // 3. posizione: il marcatore in pressing cerca l'anticipo, il centroboa tiene il suo posto
      const p={servibile:0,tempo:0,anticipo:0,finali:{}};
      for(let k=0;k<Math.max(20,prove/10);k++){
        const {b,d,h,t,dir}=prepara(fb,fd);d.team.defPlay=2;d.x=b.x+dir*.9;d.z=(k%2?1:-1)*.3;
        for(let i=0;i<60*3;i++){
          G.time+=dt;
          // il duello come lo legge updateFight, senza i suoi eventi arbitrali (qui conta solo il movimento)
          Object.assign(S.fight,{active:true,boa:b,def:d,forza:L.forzaDuello?L.forzaDuello(b,d):0});
          const tb=C.centroTarget(b),td=C.anticipoTarget(d,b);
          for(const [q,tg] of [[b,tb],[d,td]]){const dx=tg.x-q.x,dz=tg.z-q.z,l=Math.hypot(dx,dz);F.movePlayer(q,l>.05?dx/l:0,l>.05?dz/l:0,false,dt);}
          F.separate();
          const l=C.leggiCentro(b,d,h);p.tempo+=dt;if(l.ricevibile)p.servibile+=dt;if(l.tipo==='anticipo')p.anticipo+=dt;
        }
        const l=C.leggiCentro(b,d,h);p.finali[l.tipo]=(p.finali[l.tipo]||0)+1;
      }
      risultati.posizione[chiave]=p;S.fight.active=false;
      risultati.forza=risultati.forza||{};{const {b,d}=prepara(fb,fd);risultati.forza[chiave]=L.forzaDuello?+L.forzaDuello(b,d).toFixed(2):null;}
    }
    return risultati;
  },prove);
  const pc=(a,b)=>(100*a/Math.max(1,b)).toFixed(0)+'%';
  console.log('1. palla al centroboa, marcatore dietro (prime conclusioni entro 6 s):');
  for(const [k,c] of Object.entries(out.conPalla)){ const n=Object.values(c).reduce((a,b)=>a+b,0); console.log(`  ${k}: `+Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([e,v])=>`${e} ${pc(v,n)}`).join(' · ')); }
  console.log('2. senza palla, palla sul perimetro (eventi al minuto di lotta):');
  for(const [k,s] of Object.entries(out.senzaPalla)) console.log(`  ${k}: espulsioni ${(s.espulsione/s.secondi*60).toFixed(1)} · falli ${(s.fallo/s.secondi*60).toFixed(1)} · falli in attacco ${(s['fallo in attacco']/s.secondi*60).toFixed(1)}`);
  console.log('3. lotta per la posizione, marcatore in pressing (3 s):');
  for(const [k,p] of Object.entries(out.posizione)) console.log(`  ${k}: servibile ${pc(p.servibile,p.tempo)} del tempo, in anticipo ${pc(p.anticipo,p.tempo)}; alla fine ${JSON.stringify(p.finali)}`);
  console.log('vantaggio di forza del centroboa (−1…1): '+JSON.stringify(out.forza));
  if(errori.length) console.log('ERRORI',errori);
}finally{ await browser.close(); await server.close(); }

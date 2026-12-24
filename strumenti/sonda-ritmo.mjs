// Sonda (v1.85, Ale: «sto giocando con il Barceloneta e il Ferencvaros ma il gioco ora mi sembra molto frenetico»): quanto corre una partita.
// Partite computer contro computer, tempi da 8 minuti. In secondi veri (SPEED): metri al minuto a testa, velocità, quanto si scatta, quante
// cose succedono in un minuto (passaggi, tiri, cambi di possesso). In secondi di gioco: transizione e attacco schierato, e come finiscono.
// Uso: node strumenti/sonda-ritmo.mjs [--squadre=BAR,FTC] [--dist=dist] [--porta=4490] [--partite=2] [--seme=33] [--tempo=480] [--dettagli]
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPEED } from '../src/ritmo.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const [A,B]=arg('squadre','BAR,FTC').split(','),N=+arg('partite',2),seme0=+arg('seme',33);
const server=await preview({root,logLevel:'warn',build:{outDir:arg('dist','dist')},preview:{port:+arg('porta',4490),host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const giocate=await Promise.all(Array.from({length:N},async(_,k)=>{
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  await pg.addInitScript(seme=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme0+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(([A,B,LEN])=>{
    const H=window.__pallanuoto; H.scegliSquadre(A,B); H.imposta('len',LEN); document.getElementById('goBtn').click();
    H.game.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const out={ vivo:0, metri:0, scatto:0, campioni:0, vel:Array(40).fill(0), passaggi:0, tiri:0, cambi:0, azioni:[], stat:H.teams.map(t=>t.players.filter(p=>!p.isGK).reduce((s,p)=>s+p.s.vel,0)/6) };
    window.__logTiri=[]; let detto=[]; H.cronaca.ascoltatori.push((...a)=>{ const e=a[0]; detto.push([H.game.time,e?.testo||e?.text||(typeof a[1]==='string'?a[1]:'')||JSON.stringify(e).slice(0,60)]); if(detto.length>12)detto.shift(); });
    let prima=null, ultimo={}, poss=null, volo=null, cur=null, rec=null, tempo=H.game.time;
    for(let i=0;i<60*60*45&&H.game.state!=='over';i++){
      window.__passo(); const ball0=H.ball; const G=H.game,ball=H.ball,dt=G.time-tempo; tempo=G.time;
      if(G.state==='play'&&dt>0&&dt<.1){
        out.vivo+=dt;
        if(prima)H.allPlayers.forEach((p,j)=>{ if(p.isGK||p.excluded||p.uscendo)return; const d=Math.hypot(p.x-prima[j][0],p.z-prima[j][1]); if(d>.3)return;
          out.metri+=d; out.campioni+=dt; if(p.sprinting)out.scatto+=dt; out.vel[Math.min(39,Math.floor(d/dt*10))]+=dt; });
        prima=H.allPlayers.map(p=>[p.x,p.z]);
        if(ball.state==='flight'&&ball!==volo&&(ball.kind==='pass'||ball.kind==='shot')){ if(ball.kind==='pass')out.passaggi++; else out.tiri++; volo=ball; }
        if(ball.state!=='flight')volo=null;
        if(ball.holder&&ball.holder.team!==poss){ if(poss)out.cambi++; poss=ball.holder.team; }
      } else prima=null;
      if(window.__logTiri.length){ ultimo.motivo=window.__logTiri.at(-1).m; window.__logTiri.length=0; }
      const az=H.v046.azioneAperta();
      if(az!==cur||rec&&!az){
        if(rec){ rec.durata=G.time-rec.t0; const u=H.v046.ultimaAzioneChiusa(); rec.fine=u&&u.a.t0===rec.t0?u.esito:'annullata';
          rec.come=ultimo.volo&&G.time-ultimo.t<1.6?'passaggio '+(ultimo.contro?'in transizione':'ad attacco schierato'):'in mano '+(ultimo.contro?'in transizione':'ad attacco schierato'); rec.motivo=ultimo.motivo; rec.chi=ultimo.chi; rec.stato=ultimo.stati; rec.detto=detto.filter(x=>G.time-x[0]<1).map(x=>x[1]).join(' | '); out.azioni.push(rec); }
        cur=az; rec=az?{tipo:az.tipo,t0:az.t0,arrivo:null,x0:null,dopo:out.azioni.at(-1)?.fine}:null;
      }
      if(rec&&az){ rec.tipo=az.tipo; const h=ball.holder; if(h?.team===az.t){ const dx=Math.abs(az.t.dir*12.5-h.x); rec.x0??=dx; if(rec.arrivo===null&&dx<10)rec.arrivo=G.time-rec.t0; rec.tiratore=dx; ultimo={volo:false,t:G.time,contro:!!az.t.contro,chi:h.idx===1||h===az.t.players[1]?'centroboa':h.isGK?'portiere':'esterno',stati:'mano'}; }
        else if(ball.state==='flight'&&ball.kind==='pass'&&ball.shooter?.team!==az.t.other)ultimo={...ultimo,volo:true,t:G.time,stati:'passaggio'};
        else if(ball.state==='free'&&!/libera$/.test(ultimo.stati||''))ultimo={...ultimo,stati:(ultimo.stati||'')+' > libera'};
 }
    }
    return out;
  },[A,B,arg('tempo','480')]);
  await pg.close(); return r;
}));
await browser.close(); server.httpServer.close();
const somma=k=>giocate.reduce((s,r)=>s+r[k],0), media=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0, f=(x,d=1)=>x.toFixed(d).replace('.',',');
const veri=somma('vivo')/SPEED/60, corpi=somma('campioni')/SPEED;      // minuti veri di gioco vivo; secondi veri per giocatore
console.log(`${A}–${B}, ${N} partite, SPEED ${SPEED} · Velocità media delle due squadre ${giocate[0].stat.map(x=>f(x,0)).join(' e ')}`);
console.log(`a testa: ${f(somma('metri')/corpi*60,0)} m al minuto · scatto ${f(somma('scatto')/somma('campioni')*100,0)}% del tempo`);
const ist=giocate[0].vel.map((_,i)=>giocate.reduce((s,r)=>s+r.vel[i],0)), tot=ist.reduce((a,b)=>a+b,0), oltre=v=>ist.slice(Math.round(v*10)).reduce((a,b)=>a+b,0)/tot*100;
let c=0,p95=0; for(let i=0;i<40&&c<.95*tot;i++){ c+=ist[i]; p95=i/10+.1; }
console.log(`velocità vera: 95% del tempo sotto ${f(p95*SPEED)} m/s · oltre 2,4 m/s di gioco ${f(oltre(2.4),0)}% del tempo`);
console.log(`in un minuto vero: ${f(somma('passaggi')/veri)} passaggi · ${f(somma('tiri')/veri)} tiri · ${f(somma('cambi')/veri)} cambi di possesso`);
const az=giocate.flatMap(r=>r.azioni).filter(a=>a.durata>.3), par=az.filter(a=>a.tipo==='parita'), lunghe=par.filter(a=>a.x0>=10&&a.arrivo!==null);
console.log(`parità: ${f(par.length/N/2)} azioni a squadra, ${f(media(par.map(a=>a.durata)))} s · arrivo in attacco dopo ${f(media(lunghe.map(a=>a.arrivo)))} s, poi ${f(media(lunghe.map(a=>a.durata-a.arrivo)))} s · mai arrivate ${f(par.filter(a=>a.arrivo===null).length/par.length*100,0)}%`);
for(const [nome,da,a] of [['meno di 8 s',0,8],['8-16 s',8,16],['16-22 s',16,22],['oltre 22 s',22,99]]){
  const v=par.filter(x=>x.durata>=da&&x.durata<a), fini={}; for(const x of v)fini[x.fine]=(fini[x.fine]||0)+1;
  console.log(`   ${nome}: ${f(v.length/par.length*100,0)}% · `+Object.entries(fini).sort((x,y)=>y[1]-x[1]).map(([k,n])=>`${k} ${f(n/par.length*100,0)}%`).join(' · '));
}
const conta=(v,k)=>Object.entries(v.reduce((o,x)=>(o[x[k]]=(o[x[k]]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]).map(([n,q])=>`${n} ${f(q/par.length*100)}%`).join(' · ');
console.log('palle perse: '+conta(par.filter(a=>a.fine==='persa'),'come'));
console.log('   entro 8 s: '+conta(par.filter(a=>a.fine==='persa'&&a.durata<8),'come')+' · l’azione prima finiva con: '+conta(par.filter(a=>a.fine==='persa'&&a.durata<8),'dopo'));
if(process.argv.includes('--dettagli')){ const u=par.filter(a=>a.fine==='persa'); for(const x of u)x.tutto=`${x.chi} · ${x.stato} · ${x.come.replace('passaggio ','').replace('in mano ','')} · ${x.detto||'-'}`; console.log(conta(u,'tutto').split(' · ').join(' · ').replace(/%( ·|$)/g,'%\n')); }
console.log('tiri entro 8 s: '+conta(par.filter(a=>a.fine==='tiro'&&a.durata<8),'motivo'));
console.log('tiri fra 8 e 18 s: '+conta(par.filter(a=>a.fine==='tiro'&&a.durata>=8&&a.durata<18),'motivo'));

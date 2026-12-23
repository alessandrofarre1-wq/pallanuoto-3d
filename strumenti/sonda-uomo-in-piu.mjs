// Sonda (v1.77, David Hart «Power up your power play»): come si muove chi attacca con l'uomo in più. Gioca partite computer contro
// computer e, dai 2 secondi di superiorità in poi con la palla entro 9 m dalla porta, misura:
//  - chi ha la palla: metri fatti dal punto di ricezione, quota di tocchi con almeno 1 m, secondi in mano, difensore più vicino al rilascio;
//  - chi non ce l'ha: velocità media, spazio dai difensori, quota di tempo con la linea dalla palla aperta (pali a parte);
//  - i passaggi ai due davanti alla porta e i tiri che ne nascono; tiri, gol e superiorità trasformate.
// Con --scene=N, invece delle partite, N superiorità intere una dopo l'altra (la sfida «Uomo in più» giocata dal computer): più veloce.
// Uso: node strumenti/sonda-uomo-in-piu.mjs [--scene=200] [--radice=cartella] [--partite=4] [--paralleli=2] [--seme=11] [--minuti=8] [--casa=ITA] [--ospiti=HUN]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)||d;
const root=path.resolve(arg('radice',path.join(path.dirname(fileURLToPath(import.meta.url)),'..')));
const scene=+arg('scene',0), partite=scene?2:+arg('partite',4), paralleli=+arg('paralleli',2), seme=+arg('seme',11), minuti=+arg('minuti',8), casa=arg('casa','ITA'), ospiti=arg('ospiti','HUN');
const server=await createServer({root,logLevel:'silent',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});

async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  await pg.addInitScript(seme0=>{
    let s=seme0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__ritmo=1;
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}/?telecronaca=0`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async({minuti,casa,ospiti,giri})=>{
    const [T,I]=await Promise.all([import('/src/tiri.js'),import('/src/ia.js')]);
    const H=window.__pallanuoto,b=H.ball,g=H.game; H.senzaDisegno=true; H.senzaCorpi=true;
    H.scegliSquadre(casa,ospiti); H.imposta('len',String(minuti*60)); H.renderer.render=()=>{};
    const via=()=>{ if(giri){ document.querySelector('[data-va="allenamento"]').click(); g.autoplay=true; document.querySelector('.sf-sfida[data-sfida="uomo"]').click(); } else document.getElementById('goBtn').click(); g.autoplay=true; for(const t of H.teams)t.human=false; };
    via(); let giro=1;
    const o={tocchi:[],liberi:{n:0,v:0,spazio:0,linea:0},pali:{n:0,v:0,spazio:0,linea:0},tiri:[],passaggi:0,alPalo:0,persi:0,esp:0,gol:0,durate:[]};
    let cur=null,tocco=null,primaTiro=false,primaPass=false,sup=null,paloT=new Map();
    H.cronaca.ascoltatori.push((tipo,testo)=>{ if(tipo==='espulsione')o.esp++;
      if(!cur||cur.esito)return;
      if(tipo==='gol')cur.esito='gol'; else if(tipo==='parata')cur.esito=/muro/i.test(testo)?'muro':'parata'; else if(tipo==='legno')cur.esito='legno'; else if(/fuori/i.test(testo))cur.esito='fuori'; });
    const gx=t=>t.dir*12.5;
    for(let i=0;i<60*60*90&&(giri||g.state!=='over');i++){
      window.__passo();
      if(giri&&(!g.sfida||g.sfida.fase==='finita')){ o.fatti=(o.fatti||0)+(g.sfida?.esiti.filter(x=>x>0||x===true).length||0); if(giro++>=giri)break; via(); continue; }
      if(giri){ for(const t of H.teams)t.human=false; if(g.sfida.fase!=='gioco'){ if(sup){ o.durate.push(g.time-sup.t0); sup=null; o.sup=(o.sup||0)+1; } tocco=null; continue; } }
      if(g.state!=='play')continue;
      const t=g.possTeam, su=t&&I.manUp(t)&&!g.penalty;
      if(!su){ if(sup){ o.durate.push(g.time-sup.t0); sup=null; } tocco=null; }
      else if(!sup||sup.t!==t){ sup={t,t0:g.time}; paloT.clear(); }
      if(b.holder?.motivoTiro)b.holder.__motivo=b.holder.motivoTiro;
      const vivo=su&&g.time-sup.t0>2&&Math.abs(gx(t)-b.x)<9, h=b.holder;
      // chi ha la palla
      if(tocco&&(h!==tocco.p||!vivo)){ if(g.time-tocco.t0>.15&&h!==tocco.p)o.tocchi.push({s:g.time-tocco.t0,m:tocco.max,vic:tocco.vic}); tocco=null; }
      if(vivo&&h&&h.team===t&&!h.isGK){ if(!tocco)tocco={p:h,t0:g.time,x:h.x,z:h.z,max:0,vic:0}; tocco.max=Math.max(tocco.max,Math.hypot(h.x-tocco.x,h.z-tocco.z)); tocco.vic=T.openness(h); }
      // gli altri cinque
      if(vivo&&h&&h.team===t&&i%6===0)for(const q of t.players){ if(q.isGK||q===h||q.excluded||q.uscendo)continue; const c=I.paloUomo(q)?o.pali:o.liberi;
        c.n++; c.v+=Math.hypot(q.vx,q.vz); c.spazio+=Math.min(4,T.openness(q)); c.linea+=T.laneClear(h,q.x,q.z,t,.55)&&T.passLaneRisk(h,q)<.25?1:0; }
      const pass=b.state==='flight'&&b.kind==='pass'&&b.shooter?.team===t;
      if(pass&&!primaPass&&vivo&&b.target){ o.passaggi++; if(I.paloUomo(b.target)){ o.alPalo++; paloT.set(b.target,g.time); } }
      primaPass=pass;
      const tiro=b.state==='flight'&&b.kind==='shot'&&!!b.shooter;
      if(tiro&&!primaTiro){ if(cur&&!cur.esito)cur.esito='altro'; cur=null; const p=b.shooter,tt=p.team;
        if(I.manUp(tt)&&!g.penalty){ cur={i:p.i,palo:I.paloUomo(p),servito:g.time-(paloT.get(p)??-9)<2.5,d:Math.hypot(gx(tt)-p.x,p.z),t:sup?g.time-sup.t0:-1,m:p.motivoTiro||p.__motivo||'-',esito:null}; o.tiri.push(cur); } }
      if(tiro)b.shooter.__motivo=null; primaTiro=tiro;
    }
    if(cur&&!cur.esito)cur.esito='altro';
    o.gol=o.tiri.filter(x=>x.esito==='gol').length; o.persi=0; o.punti=H.teams.map(t=>t.score??0); return o;
  },{minuti,casa,ospiti,giri:scene/partite/5});
  await pg.close(); return r;
}
const R=[]; for(let k=0;k<partite;k+=paralleli)R.push(...await Promise.all(Array.from({length:Math.min(paralleli,partite-k)},(_,j)=>partita(k+j))));
await browser.close(); await server.close();
const T=R.flatMap(r=>r.tocchi),S=R.flatMap(r=>r.tiri),som=f=>R.reduce((a,r)=>a+f(r),0),med=(l,f)=>l.length?(l.reduce((a,x)=>a+f(x),0)/l.length):NaN,pc=(a,n)=>n?(100*a/n).toFixed(0)+'%':'—';
const esp=scene?som(r=>r.sup||0):som(r=>r.esp),gol=som(r=>r.gol),su=k=>{const n=som(r=>r[k].n);return `velocità ${(som(r=>r[k].v)/n).toFixed(2)} m/s, spazio ${(som(r=>r[k].spazio)/n).toFixed(2)} m, linea aperta ${pc(som(r=>r[k].linea),n)}`;};
console.log(`${scene?'Scene':partite+' partite da '+minuti*4+' min'} ${casa}-${ospiti}: superiorità ${esp}, gol ${gol} (${pc(gol,esp)}, reale 52%), tiri ${S.length} (${pc(gol,S.length)} in gol), durata media ${med(R.flatMap(r=>r.durate),x=>x).toFixed(1)} s`);
console.log(`chi ha la palla: ${T.length} tocchi, ${med(T,x=>x.s).toFixed(2)} s in mano, ${med(T,x=>x.m).toFixed(2)} m fatti, almeno 1 m ${pc(T.filter(x=>x.m>=1).length,T.length)}, difensore a ${med(T,x=>x.vic).toFixed(2)} m al rilascio`);
console.log(`gli altri sul perimetro: ${su('liberi')}`);
console.log(`i due ai pali: ${su('pali')}`);
const P=S.filter(x=>x.palo),V=S.filter(x=>x.servito);
console.log(`passaggi ${som(r=>r.passaggi)}, ai pali ${som(r=>r.alPalo)} (${pc(som(r=>r.alPalo),som(r=>r.passaggi))}); tiri dai pali ${P.length} (${pc(P.filter(x=>x.esito==='gol').length,P.length)} in gol), subito dopo il passaggio al palo ${V.length} (${pc(V.filter(x=>x.esito==='gol').length,V.length)})`);
for(const [n,f] of [['posto',x=>x.i],['motivo',x=>x.m],['secondi',x=>x.t<5?'0-5':x.t<10?'5-10':x.t<15?'10-15':'>15'],['esito',x=>x.esito]]){
  const m={}; for(const x of S)(m[f(x)]??=[]).push(x);
  console.log(`tiri per ${n}: `+Object.entries(m).sort((a,b)=>b[1].length-a[1].length).map(([k,v])=>`${k} ${v.length}${n==='esito'?'':` (${pc(v.filter(x=>x.esito==='gol').length,v.length)})`}`).join(', '));
}
if(!scene)console.log('risultati '+R.map(r=>r.punti.join('-')).join('  '));

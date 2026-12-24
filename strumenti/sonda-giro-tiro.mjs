// Sonda (v1.77, Ale con una foto del replay: «Si ripropone ogni tanto questo avvitamento a destra o sinistra dopo il tiro»): in partite vere
// (computer contro computer) misura di quanto girano, dal rilascio a --dopo secondi dopo, il corpo (orientamento), le spalle e le anche disegnate
// di chi ha tirato, rispetto alla linea fra lui e il punto della porta dove va la palla. Per tipo di tiro: media, peggiore, quanti oltre --soglia gradi.
// Uso: node strumenti/sonda-giro-tiro.mjs [--radice=cartella] [--partite=2] [--seme=11] [--minuti=4] [--dopo=1] [--soglia=25] [--dettagli]
import { chromium } from 'playwright';
import { createServer } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)||d;
const root=path.resolve(arg('radice',path.join(path.dirname(fileURLToPath(import.meta.url)),'..')));
const partite=+arg('partite',2),seme=+arg('seme',11),minuti=+arg('minuti',4),dopo=+arg('dopo',1),soglia=+arg('soglia',25);
const server=await createServer({root,logLevel:'silent',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const gioca=async k=>{
  const pg=await browser.newPage();
  await pg.addInitScript(s0=>{ let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__ritmo=1; window.__passo=()=>{ now+=1000/60; window.__raf(now); }; },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}/?telecronaca=0`);
  await pg.waitForFunction('window.__pallanuoto?.modelloPronto && window.__raf',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async({minuti,dopo,coppia})=>{
    const H=window.__pallanuoto,g=H.game,b=H.ball,deg=a=>a*180/Math.PI,giro=a=>Math.atan2(Math.sin(a),Math.cos(a));
    H.senzaDisegno=true; H.renderer.render=()=>{}; H.scegliSquadre(...coppia); H.imposta('len',String(minuti*60));
    document.getElementById('goBtn').click(); g.autoplay=true; for(let i=0;i<30;i++)window.__passo(); H.__setCtrl?.(null);
    const linea=(p,a,c)=>{ const v=o=>{ const e=o.matrixWorld.elements; return [e[12],e[14]]; },d=v(a),s=v(c); return Math.atan2(d[1]-s[1],d[0]-s[0])-Math.PI/2; };
    const tiri=[]; let visto=b.revisioneTiro,seguo=[];
    for(let i=0;i<60*60*60&&g.state!=='over';i++){
      const prima=b.holder,tipo=prima?.act?.kind;
      window.__passo();
      if(b.revisioneTiro!==visto){ visto=b.revisioneTiro; const p=b.shooter||prima;
        if(p&&!b.rigore&&b.kind==='shot'){ const gx=12.5*p.team.dir; seguo.push({p,n:0,num:p.num,tipo:p.act?.kind||tipo||'?',f0:Math.atan2(b.vz||0,(b.vx||gx-p.x)),dist:Math.abs(gx-p.x),lm:p.mano==='S'?-1:1,corpo:[],spalle:[],anche:[],stato:[],oriz:p.oriz,tempo:g.time}); } }
      for(const s of seguo){ const p=s.p,O=p.mesh.corpo?.ossa; if(!O)continue; p.mesh.g.updateWorldMatrix(true,true);
        s.corpo.push(deg(giro(Math.atan2(p.fz,p.fx)-s.f0))*-s.lm); s.spalle.push(deg(giro(linea(p,O.bracD,O.bracS)-s.f0))*-s.lm); s.anche.push(deg(giro(linea(p,O.cosciaD,O.cosciaS)-s.f0))*-s.lm); s.stato.push(g.state[0]+(p.act?p.act.kind[0]:'-')+(p.oriz>.4?'n':''));
        if(++s.n>=dopo*60){ s.fatto=true; const {p:_,...o}=s; tiri.push(o); } }
      seguo=seguo.filter(s=>!s.fatto);
    }
    return tiri;
  },{minuti,dopo,coppia:[['BAR','FTC'],['ITA','HUN'],['SRB','GRE'],['REC','OLY']][k%4]});
  await pg.close(); return r;
};
const R=[]; const coda=[...Array(partite).keys()]; await Promise.all([0,1].map(async()=>{ while(coda.length)R.push(...await gioca(coda.shift())); }));
await browser.close(); await server.close();
// scarto massimo dal valore al rilascio e dalla porta: conta quello che si vede, cioè quanto le spalle finiscono lontane dalla linea del tiro
const peggio=(v,da=0)=>v.slice(da).reduce((a,x)=>Math.abs(x)>Math.abs(a)?x:a,0),media=v=>v.reduce((a,x)=>a+x,0)/(v.length||1);
const per={}; for(const t of R)(per[t.tipo]??=[]).push(t);
console.log(`${R.length} tiri; gradi fra la linea del tiro e il corpo di chi tira (+ = verso il braccio libero), nel primo secondo`);
for(const [k,v] of Object.entries(per).sort((a,b)=>b[1].length-a[1].length)){
  const riga=c=>`${media(v.map(t=>t[c][0])).toFixed(0)}° al rilascio, poi max ${media(v.map(t=>Math.abs(peggio(t[c])))).toFixed(0)}° (oltre ${soglia}°: ${v.filter(t=>Math.abs(peggio(t[c],6))>soglia).length})`;
  console.log(`  ${k.padEnd(11)} ${String(v.length).padStart(3)} · corpo ${riga('corpo')} · spalle ${riga('spalle')} · anche ${riga('anche')}`);
}
if(process.argv.includes('--dettagli'))for(const t of R.sort((a,b)=>Math.abs(peggio(b.spalle,6))-Math.abs(peggio(a.spalle,6))).slice(0,16))
  console.log(`${t.tipo} #${t.num} da ${t.dist.toFixed(1)} m · corpo ${t.corpo.filter((_,i)=>i%8===0).map(x=>x.toFixed(0)).join(' ')} · spalle ${t.spalle.filter((_,i)=>i%8===0).map(x=>x.toFixed(0)).join(' ')} · ${t.stato.filter((_,i)=>i%8===0).join(' ')}`);

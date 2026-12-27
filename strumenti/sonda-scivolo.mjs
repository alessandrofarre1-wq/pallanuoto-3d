// Sonda (v2.13): lo scivolamento di fianco per il tiro al volo (scivolo-fianco.js, SCIVOLO_FIANCO), dal video di Ale del 26/12. Ale: «Il giocatore scivola
// per eludere la marcatura e poi riceve e tira». Partite computer contro computer: quanti scivolamenti a partita, quanto sono lunghi, quanto si stacca il
// marcatore, quanti vengono serviti, quanti tiri al volo e quanti gol ne escono; in più i tiri, i gol e i tiri al volo di tutta la partita, per vedere se il
// bilancio si sposta (la stessa sonda, prima e dopo).
// Uso: node strumenti/sonda-scivolo.mjs [--partite=4] [--tempo=240] [--seme=51] [--porta=4430] [--radice=<copia del progetto>] [--salva=file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const partite=+arg('partite',4), tempo=arg('tempo','240'), seme=+arg('seme',51), salva=arg('salva',''), porta=+arg('porta',4430);
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:porta,strictPort:true,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}}); pg.setDefaultTimeout(900000);
  await pg.addInitScript(s0=>{
    window.__ritmo=1; let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); }; window.__logTiri=[];
  },seme+k*7);
  await pg.goto(`http://127.0.0.1:${porta}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async([tempo])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game;
    const {setCtrl}=await import('/src/stato.js'), {situazioneTiro}=await import('/src/tiri.js');
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; setCtrl(null); for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const scivoli=[], aperti=[], visti=new WeakSet(), atti=new WeakSet(); let frame=0, voli=0, voliGol=0, ultimoVolo=null;
    const altra=t=>H.teams.find(o=>o!==t), vicino=p=>{ let d=99; for(const o of altra(p.team).players) if(!o.isGK&&!o.excluded) d=Math.min(d,Math.hypot(o.x-p.x,o.z-p.z)); return d; };
    const punti=()=>H.teams.map(t=>t.score); let prima=punti();
    while(G.state!=='over'&&frame<60*60*60){
      window.__passo(); frame++;
      // tutti i tiri al volo della partita (gesto «di prima intenzione»), con i gol
      for(const p of H.allPlayers){ const a=p.act; if(a&&a.primaIntenzione&&!atti.has(a)){ atti.add(a); voli++; ultimoVolo={p,t:G.time,scivolo:aperti.find(o=>o.p===p)||null}; } }
      const ora=punti();
      if(ora[0]!==prima[0]||ora[1]!==prima[1]){
        const chi=H.teams[ora[0]!==prima[0]?0:1];
        if(ultimoVolo&&ultimoVolo.p.team===chi&&G.time-ultimoVolo.t<2.5&&B.shooter===ultimoVolo.p){ voliGol++; if(ultimoVolo.scivolo) ultimoVolo.scivolo.R.gol=true; }
        prima=ora;
      }
      // gli scivolamenti di fianco
      for(const t of H.teams){
        const s=t.scivolo;
        if(s&&!s.fine&&!visti.has(s)){
          visti.add(s); const p=s.p, az=H.v046.azioneAperta();
          const R={t:+G.time.toFixed(2),squadra:t.name,posto:H.prova.numeroPosizione(H.prova.postoAttacco(p)),porta:+Math.hypot(12.5*t.dir-p.x,p.z).toFixed(1),
            marcatore0:+vicino(p).toFixed(2),difesa:altra(t).defPlay,azione:az?+(G.time-az.t0).toFixed(1):-1,shot:+G.shot.toFixed(1),lato:+Math.hypot(s.x-p.x,s.z-p.z).toFixed(2)};
          scivoli.push(R); aperti.push({s,p,R,x0:p.x,z0:p.z,t0:G.time,vmax:0});
        }
      }
      for(const o of aperti){
        const {s,p,R}=o, dt=G.time-o.t0;
        o.vmax=Math.max(o.vmax,Math.hypot(p.vx,p.vz));
        if(R.marcatoreSu===undefined&&(s.su!==undefined&&G.time>=s.su||s.fine)){ R.marcatoreSu=+vicino(p).toFixed(2); R.strada=+Math.hypot(p.x-o.x0,p.z-o.z0).toFixed(2); R.scivola=+dt.toFixed(2); R.vmax=+o.vmax.toFixed(2); }
        if(!R.servito&&B.state==='flight'&&B.kind==='pass'&&B.target===p){ R.servito=true; R.servitoDopo=+dt.toFixed(2); R.marcatoreLancio=+vicino(p).toFixed(2); R.lungo=+Math.hypot(B.x-p.x,B.z-p.z).toFixed(1); }
        if(R.servito&&R.presa===undefined&&B.state!=='flight'){ R.presa=B.holder===p; R.presaDopo=+dt.toFixed(2); R.marcatorePresa=+vicino(p).toFixed(2); if(R.presa) R.marcato=+situazioneTiro(p).marcato.toFixed(2); o.presaT=G.time; }
        if(R.presa&&!R.volo&&p.act&&p.act.primaIntenzione&&G.time-o.presaT<.6){ R.volo=true; R.voloDopo=+(G.time-o.presaT).toFixed(2); R.motivo=p.motivoTiro||window.__logTiri.at(-1)?.m||''; }
        if(R.presa&&R.fa===undefined&&G.time-o.presaT>.6&&!R.volo){ R.fa=B.holder!==p?(B.state==='flight'?B.kind:'persa'):p.act&&!p.act.done?p.act.kind:'tiene'; }
        if(s.fine&&o.fineT===undefined){ o.fineT=G.time; R.dura=+dt.toFixed(2); R.fine=String(s.fine); }
        o.chiuso=o.fineT!==undefined&&G.time-o.fineT>3.2;
      }
      for(let i=aperti.length-1;i>=0;i--) if(aperti[i].chiuso) aperti.splice(i,1);
    }
    const S=H.statistiche, motivi={}; for(const x of window.__logTiri) motivi[x.m]=(motivi[x.m]||0)+1;
    return {scivoli,voli,voliGol,motivi,secondi:+G.time.toFixed(0),gol:H.teams.map(t=>t.score),tiri:S.map(x=>x.tiri),stat:S.map(x=>({tiri:x.tiri,gol:x.gol}))};
  },[tempo]);
  await pg.close(); return r;
}
const tutti=[], tot={tiri:0,gol:0,voli:0,voliGol:0,secondi:0,motivi:{}};
for(let k=0;k<partite;k++){
  const r=await partita(k); tutti.push(...r.scivoli.map(x=>({...x,k})));
  const tiri=r.tiri.reduce((a,b)=>a+(b||0),0), gol=r.gol.reduce((a,b)=>a+b,0);
  tot.tiri+=tiri; tot.gol+=gol; tot.voli+=r.voli; tot.voliGol+=r.voliGol; tot.secondi+=r.secondi; for(const [m,n] of Object.entries(r.motivi)) tot.motivi[m]=(tot.motivi[m]||0)+n;
  console.log(`partita ${k+1}: ${r.gol.join('-')} · tiri ${r.tiri.join('+')} · tiri al volo ${r.voli} (gol ${r.voliGol}) · scivolamenti ${r.scivoli.length}`);
}
await browser.close(); await server.close();
const q=(a,f)=>{ if(!a.length) return NaN; const s=[...a].sort((x,y)=>x-y); return s[Math.min(s.length-1,Math.floor(f*s.length))]; };
const tre=a=>`${q(a,.25)}/${q(a,.5)}/${q(a,.75)}`, n=tutti.length;
console.log(`\n${partite} partite ITA–HUN, ${tot.secondi} s di gioco`);
console.log(`TUTTA LA PARTITA, a partita (due squadre): tiri ${(tot.tiri/partite).toFixed(1)} · gol ${(tot.gol/partite).toFixed(1)} · tiri al volo ${(tot.voli/partite).toFixed(1)} (gol ${(tot.voliGol/partite).toFixed(1)})`);
console.log(`  tiri per motivo: ${Object.entries(tot.motivi).sort((a,b)=>b[1]-a[1]).map(([m,v])=>m+' '+v).join(', ')}`);
if(!n) console.log('SCIVOLAMENTI DI FIANCO: 0');
else {
  const serviti=tutti.filter(x=>x.servito), presi=serviti.filter(x=>x.presa), volo=presi.filter(x=>x.volo), gol=volo.filter(x=>x.gol);
  console.log(`SCIVOLAMENTI DI FIANCO: ${n} (${(n/partite).toFixed(1)} a partita) · posti ${[1,2,3,4,5,6].map(i=>i+':'+tutti.filter(x=>x.posto===i).length).join(' ')} · difesa ${[0,1,2,3].map(i=>i+':'+tutti.filter(x=>x.difesa===i).length).join(' ')}`);
  console.log(`  secondo d'azione ${tre(tutti.map(x=>x.azione))} · dalla porta ${tre(tutti.map(x=>x.porta))} m · strada ${tre(tutti.filter(x=>x.strada!==undefined).map(x=>x.strada))} m in ${tre(tutti.filter(x=>x.scivola!==undefined).map(x=>x.scivola))} s · velocità massima ${tre(tutti.filter(x=>x.vmax!==undefined).map(x=>x.vmax))} m/s`);
  console.log(`  marcatore: alla partenza ${tre(tutti.map(x=>x.marcatore0))} m · a fine scivolamento ${tre(tutti.filter(x=>x.marcatoreSu!==undefined).map(x=>x.marcatoreSu))} m`);
  console.log(`  serviti ${serviti.length} (${(serviti.length/partite).toFixed(1)} a partita, ${(100*serviti.length/n).toFixed(0)}%) · dopo ${tre(serviti.map(x=>x.servitoDopo))} s · passaggio di ${tre(serviti.map(x=>x.lungo))} m · presi ${presi.length} · marcatore alla presa ${tre(presi.map(x=>x.marcatorePresa))} m`);
  console.log(`  tiri al volo ${volo.length} (${(volo.length/partite).toFixed(1)} a partita) · gol ${gol.length} (${(gol.length/partite).toFixed(1)} a partita) · senza tiro al volo: ${Object.entries(presi.filter(x=>!x.volo).reduce((o,x)=>(o[x.fa||'?']=(o[x.fa||'?']||0)+1,o),{})).map(([a,b])=>a+' '+b).join(', ')||'—'}`);
}
if(salva) fs.writeFileSync(salva,JSON.stringify({partite,tot,scivoli:tutti}));

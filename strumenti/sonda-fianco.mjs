// Sonda (v1.76): che cosa succede quando un difensore affianca chi porta la palla nuotando («dirottamento» e «levarpalla» di Majoni).
// Partite computer contro computer: ogni affiancamento (stesso difensore entro 1,35 m da chi nuota con la palla, pause sotto 0,4 s) si
// segue fino a 1,5 s dopo e si divide per lato (davanti, a fianco, dietro): quanto dura, tocchi, palla rubata, fallo, espulsione.
// Uso: node strumenti/sonda-fianco.mjs [--partite=4] [--tempo=240] [--seme=51] [--radice=<copia del progetto>] [--salva=file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const partite=+arg('partite',4), tempo=arg('tempo','240'), seme=+arg('seme',51), salva=arg('salva','');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}}); pg.setDefaultTimeout(600000);
  await pg.addInitScript(s0=>{
    window.__ritmo=1; let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async tempo=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,{latoContrasto,contropiedeAperto}=await import('/src/regole.js'),{setCtrl}=await import('/src/stato.js'),{fightOn}=await import('/src/lotta.js');
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; setCtrl(null); for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const F=await import('/src/palla-a-fianco.js').catch(()=>null), fianco={t:0,scoperta:0,prove:0,scoperte:0,dirottate:0,levate:0,riprese:0,mie:0,fuori:0}; let ultimaD=null;
    const episodi=[]; let aperti=[], frame=0, palleggio=0;
    while(G.state!=='over'&&frame<60*60*60){
      window.__passo(); frame++;
      const h=B.holder, gioco=G.state==='play'&&!G.penalty;
      if(gioco&&h&&!h.isGK&&(h.oriz||0)>.5&&!h.freeThrow){ palleggio+=1/60;
        for(const d of H.allPlayers){ if(d.team===h.team||d.isGK||d.excluded) continue; const l=Math.hypot(d.x-h.x,d.z-h.z); if(l>1.35||fightOn(d,h)) continue;
          let e=aperti.find(a=>a.d===d&&a.h===h&&G.time-a.ultimo<.4);
          if(!e){ e={d,h,ultimo:G.time,espN:d.pf,r:{t:0,davanti:0,lato:0,dietro:0,fuga:contropiedeAperto(h),prof:Math.abs(12.5*h.team.dir-h.x),esito:''}}; aperti.push(e); episodi.push(e.r); }
          { const a=F?.affiancato(d,h); if(a){ fianco.t+=1/60; if(F.pallaScoperta(h,a)) fianco.scoperta+=1/60; } }
          e.ultimo=G.time; e.r.t+=1/60; e.r[latoContrasto(d,h)]+=1/60; } }
      if(F){ for(const d of H.allPlayers) if(d.manoFianco&&d.manoFianco!==d.vistaMano){ d.vistaMano=d.manoFianco; fianco.prove++; }
        if(B.dirottata&&B.dirottata!==ultimaD){ ultimaD=B.dirottata; fianco[ultimaD.sotto?'levate':'dirottate']++; ultimaD.aperta=true; }
        else if(ultimaD?.aperta&&(B.holder||G.state!=='play')){ ultimaD.aperta=false; if(!B.holder||G.state!=='play') fianco.fuori++; else if(B.holder.team===ultimaD.da.team){ fianco.riprese++; if(B.holder===ultimaD.da) fianco.mie++; } } }
      for(const e of aperti) if(!e.r.esito){
        if(e.d.excluded&&!e.d.uscendo) e.r.esito='espulsione'; else if(G.penalty===e.h) e.r.esito='rigore';
        else if(h===e.d) e.r.esito='rubata'; else if(h&&h.team===e.d.team) e.r.esito='aCompagno'; else if(e.h.freeThrow) e.r.esito='fallo'; }
      aperti=aperti.filter(e=>{ if(G.time-e.ultimo<=1.5) return true; if(!e.r.esito) e.r.esito='niente'; return false; });
    }
    return {episodi,palleggio,fianco,gol:H.teams.map(t=>t.score),st:H.statistiche};
  },tempo);
  await pg.close(); return r;
}
const R=await Promise.all(Array.from({length:partite},(_,k)=>partita(k))); await browser.close(); await server.close();
if(salva)fs.writeFileSync(salva,JSON.stringify(R));
const E=R.flatMap(r=>r.episodi).filter(e=>e.t>.15), pc=(a,f)=>a.length?(100*a.filter(f).length/a.length).toFixed(0)+'%':'—', lato=e=>['davanti','lato','dietro'].sort((a,b)=>e[b]-e[a])[0];
console.log(`${partite} partite da ${4*tempo/60} minuti, gol ${R.map(r=>r.gol.join('-')).join(' ')}; nuoto con la palla ${(R.reduce((s,r)=>s+r.palleggio,0)/partite/2).toFixed(0)} s a squadra a partita; affiancamenti a squadra a partita ${(E.length/partite/2).toFixed(1)}`);
for(const [n,a] of [['tutti',E],...['davanti','lato','dietro'].map(l=>[l,E.filter(e=>lato(e)===l)]),['a fianco in ripartenza',E.filter(e=>lato(e)==='lato'&&e.fuga)],['a fianco oltre 0,8 s',E.filter(e=>e.lato>.8)]])
  console.log(`  ${n} (${(a.length/partite/2).toFixed(1)} a squadra): durata ${(a.reduce((s,e)=>s+e.t,0)/a.length).toFixed(2)} s; rubata ${pc(a,e=>e.esito==='rubata')}, palla a un compagno ${pc(a,e=>e.esito==='aCompagno')}, fallo ${pc(a,e=>e.esito==='fallo')}, espulsione ${pc(a,e=>e.esito==='espulsione')}, rigore ${pc(a,e=>e.esito==='rigore')}, niente ${pc(a,e=>e.esito==='niente')}`);
const f=k=>R.reduce((s,r)=>s+r.fianco[k],0)/partite/2;
console.log(`spalla a spalla ${f('t').toFixed(1)} s a squadra a partita (palla scoperta ${(100*f('scoperta')/f('t')).toFixed(0)}%); tentativi ${f('prove').toFixed(1)}, dirottate ${f('dirottate').toFixed(1)}, levate ${f('levate').toFixed(1)}; riprese da chi difende ${f('riprese').toFixed(1)} (da chi l'ha toccata ${f('mie').toFixed(1)}), fuori o gioco fermo ${f('fuori').toFixed(1)}`);
console.log(`falli ${R.map(r=>r.st.map(s=>s.falli).join('-')).join(' ')}; palle rubate ${R.map(r=>r.st.map(s=>s.palleRubate).join('-')).join(' ')}; espulsioni ${R.map(r=>r.st.map(s=>s.espulsioni).join('-')).join(' ')}`);

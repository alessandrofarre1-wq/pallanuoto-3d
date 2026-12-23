// Che voti danno le pagelle (v1.67): gioca partite intere del computer in un browser vero e stampa i voti di fine partita. Serve per
// tenere i numeri di VOTO (src/voto.js) su una scala credibile: media vicina al 6, pochi 8 e oltre, il migliore quasi sempre fra 8 e 9,5.
// Uso: node strumenti/sonda-pagelle.mjs [--partite=6] [--squadre=ITA,HUN] [--tempo=480] [--seme=101] [--paralleli=3] [--righe]
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const N=+arg('partite',6),tempo=arg('tempo','480'),squadre=arg('squadre','ITA,HUN').split(','),seme=+arg('seme',101),righe=process.argv.includes('--righe');
const server=await createServer({logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errori=[];
async function gioca(n){
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(900000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(s=>{
    window.__rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    let ora=0;performance.now=()=>ora;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{ora+=1000/60;window.__raf(ora);};
  },seme+n);
  await page.goto(server.resolvedUrls.local[0]);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  const r=await page.evaluate(async([squadre,tempo])=>{
    const H=window.__pallanuoto,{pagelle,riassunto}=await import('/src/pagelle.js');
    H.senzaCorpi=true;H.senzaDisegno=true;H.renderer.render=()=>{};H.scegliSquadre(...squadre);
    const len=document.getElementById('selLen');if(![...len.options].some(o=>o.value===tempo))len.add(new Option(tempo,tempo));len.value=tempo;len.dispatchEvent(new Event('change'));
    document.getElementById('goBtn').click();H.game.autoplay=true;for(const t of H.teams)t.human=false;
    for(let i=0;i<60*60*90&&H.game.state!=='over';i++)window.__passo();
    const p=pagelle();return {punteggio:H.teams.map(t=>t.score),finita:H.game.state==='over',minuti:p.squadre.map(s=>s.righe.map(r=>r.prestazione.minuti)),
      righe:p.squadre.flatMap(s=>s.righe.map(r=>({...r,testo:riassunto(r,6),migliore:r===p.migliore})))};
  },[squadre,tempo]);
  await page.close();return r;
}
const esiti=[];let prossima=0;
await Promise.all(Array.from({length:Math.min(N,+arg('paralleli',3))},async()=>{while(prossima<N){const n=prossima++;esiti[n]=await gioca(n);}}));
await browser.close();await server.close();
const t2=(v,l)=>String(v).padStart(l);
for(const [n,e] of esiti.entries()){
  const m=e.righe.find(r=>r.migliore);
  console.log(`partita ${n+1}: ${squadre[0]} ${e.punteggio.join(' - ')} ${squadre[1]}${e.finita?'':' (NON finita)'} · migliore ${m.sigla} #${m.num} ${m.nome}, ${m.voto} (${m.testo})`);
  if(righe)for(const r of e.righe)console.log(`   ${r.sigla} ${t2(r.num,2)} ${r.nome.padEnd(16)} ${t2(r.voto??'s.v.',4)}  ${t2(r.prestazione.minuti.toFixed(0),2)}′  ${r.testo}${r.prestazione.falli?` · ${r.prestazione.falli} falli gravi`:''}${r.prestazione.perse?` · ${r.prestazione.perse} perse`:''}`);
}
const tutti=esiti.flatMap(e=>e.righe).filter(r=>r.voto!=null),media=(l,f)=>l.reduce((s,x)=>s+f(x),0)/Math.max(1,l.length);
const conta={};for(const r of tutti)conta[r.voto]=(conta[r.voto]||0)+1;
console.log(`\n${tutti.length} voti, media ${media(tutti,r=>r.voto).toFixed(2)}; portieri ${media(tutti.filter(r=>r.ruolo===0),r=>r.voto).toFixed(2)}, centroboa ${media(tutti.filter(r=>r.ruolo===1),r=>r.voto).toFixed(2)}, altri ${media(tutti.filter(r=>r.ruolo>1),r=>r.voto).toFixed(2)}; senza voto ${esiti.flatMap(e=>e.righe).filter(r=>r.voto==null).length}`);
console.log('distribuzione: '+Object.keys(conta).map(Number).sort((a,b)=>a-b).map(v=>`${v}: ${conta[v]}`).join(' · '));
const perPartita=k=>(esiti.flatMap(e=>e.righe).reduce((s,r)=>s+r.prestazione[k],0)/N/2).toFixed(1);
console.log('a squadra a partita: '+['gol','assist','recuperi','muri','conquistate','perse','falliAttacco','falli','parate','subiti'].map(k=>`${k} ${perPartita(k)}`).join(' · '));
if(errori.length){console.log('ERRORI',errori);process.exitCode=1;}

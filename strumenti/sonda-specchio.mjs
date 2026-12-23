// Una squadra contro una sua copia (stesse statistiche, mani e ruoli): se il gioco è pari le due metà del tabellone segnano uguale (v1.65).
// Serve a scoprire svantaggi nascosti di una delle due squadre, che falserebbero ogni misura di bilanciamento.
// Uso: node strumenti/sonda-specchio.mjs [--dist=dist] [--partite=12] [--squadre=HUN,ESP] [--tempo=240] [--paralleli=4] [--porta=4620] [--da=1]
import { chromium } from 'playwright';
import { preview } from 'vite';
const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const N=+arg('partite',12),DA=+arg('da',1),SQ=arg('squadre','HUN,ESP').split(','),TEMPO=arg('tempo','240');
const server=await preview({logLevel:'warn',build:{outDir:arg('dist','dist')},preview:{host:'127.0.0.1',port:+arg('porta',4620)}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const esiti=[];let prossima=DA;
async function gioca(n){
  const pg=await browser.newPage();pg.setDefaultTimeout(600000);pg.on('pageerror',e=>console.log('ERRORE',e.message));
  await pg.addInitScript(seme=>{let a=seme;window.__rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    performance.now=()=>0;let f=0;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__step=()=>window.__raf(++f*1000/60);},n*7919);
  await pg.goto(server.resolvedUrls.local[0]);await pg.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{timeout:120000,polling:100});
  const r=await pg.evaluate(({sq,tempo})=>{
    const H=window.__pallanuoto,G=H.game;H.renderer.render=()=>{};H.senzaCorpi=H.senzaDisegno=true;H.scegliSquadre(...sq);
    G.autoplay=true;for(const t of H.teams)t.human=false;H.imposta('len',tempo);document.getElementById('goBtn').click();
    // la rosa si ricarica alla partenza: la copia si fa qui, posto per posto, prima del primo fotogramma
    const [A,B]=H.teams,salta=new Set(['id','nome','num','profilo']);
    A.rosa.forEach((g,i)=>{for(const k of Object.keys(g))if(!salta.has(k))B.rosa[i][k]=structuredClone(g[k]);});
    A.players.forEach((p,i)=>{const g=B.rosa[A.rosa.indexOf(p.scheda)];Object.assign(B.players[i],{scheda:g,s:g.s,st:structuredClone(p.st),mano:p.mano,ovr:p.ovr,name:g.nome,num:g.num});});
    const uguali=H.teams[0].players.every((p,i)=>JSON.stringify(p.s)===JSON.stringify(H.teams[1].players[i].s));
    const conta=[0,1].map(()=>({possessi:0,pari:0,sotto:0,difese:{}}));let p0=null;
    for(let i=0;i<60*60*60&&G.state!=='over';i++){window.__step();const t=G.possTeam;if(t&&G.possT!==p0){p0=G.possT;conta[t.idx].possessi++;const o=H.teams[1-t.idx];conta[o.idx].difese[o.defPlay]=(conta[o.idx].difese[o.defPlay]||0)+1;}}
    return {uguali,schemi:H.teams.map(t=>t.schema?.id),stat:H.statistiche.map(s=>({gol:s.gol,tiri:s.tiri,espulsioni:s.espulsioni,superiorita:s.superiorita,supGol:s.superioritaGol,rigori:s.rigori,perse:s.azioni.parita.persa,falliAtt:s.azioni.parita.falloAttacco,pari:s.azioni.parita.n,pariGol:s.azioni.parita.gol,fughe:s.azioni.controfuga.n})),conta};},{sq:SQ,tempo:TEMPO});
  esiti.push(r);console.log(`  partita ${n}: ${r.stat[0].gol} - ${r.stat[1].gol}`);await pg.close();
}
await Promise.all(Array.from({length:+arg('paralleli',4)},async()=>{for(let n=prossima++;n<DA+N;n=prossima++)await gioca(n);}));
await browser.close();await new Promise(r=>server.httpServer.close(r));
const media=(i,k)=>esiti.reduce((s,r)=>s+(r.stat[i][k]||0),0)/N,d=esiti.map(r=>r.stat[0].gol-r.stat[1].gol),m=d.reduce((s,x)=>s+x,0)/N;
const errore=Math.sqrt(d.reduce((s,x)=>s+(x-m)**2,0)/Math.max(1,N-1)/N);
console.log(`SPECCHIO ${SQ[0]} contro la sua copia, ${N} partite, tempi da ${TEMPO/60} minuti; statistiche uguali: ${esiti.every(r=>r.uguali)}; schemi ${JSON.stringify(esiti[0].schemi)}`);
console.log(`gol prima squadra meno seconda: ${m.toFixed(2)} ± ${errore.toFixed(2)} a partita${Math.abs(m)>2*errore?'  <-- NON È PARI':''}`);
for(const i of [0,1])console.log(`  ${i?'seconda':'prima  '}: `+Object.keys(esiti[0].stat[0]).map(k=>`${k} ${media(i,k).toFixed(1)}`).join(' · ')+` · possessi ${(esiti.reduce((s,r)=>s+r.conta[i].possessi,0)/N).toFixed(1)} · difese ${JSON.stringify(esiti.reduce((o,r)=>{for(const k in r.conta[i].difese)o[k]=(o[k]||0)+r.conta[i].difese[k];return o;},{}))}`);

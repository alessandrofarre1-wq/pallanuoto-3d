// Sonda (v1.19, punto 05 della consegna: «rivalidare il corridoio d'uscita quando il tagliante riceve prima; far liberare,
// ricevere e concludere davvero uno dei due giocatori del blocco»): in partite vere computer contro computer segue ogni blocco
// (team.blocco, ia.js startCut/aggiornaBlocco) e conta: se il contatto avviene, chi riceve (il tagliante o chi ha bloccato,
// nell'uscita), chi tira entro 3 s e come finisce, e quando il tagliante riceve prima della sosta se il punto d'uscita di chi ha
// bloccato resta vicino a lui (meno di 2 m: i due si pestano i piedi) o è dietro un compagno.
// Uso: node strumenti/sonda-blocchi.mjs [--dist=dist] [--porta=4494] [--partite=4] [--paralleli=2] [--secondi=480]
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4494), partite=+(arg('partite')||4), paralleli=+(arg('paralleli')||2), secondi=+(arg('secondi')||480);
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  await pg.addInitScript(seme=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },33+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(secondi=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game;
    H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    G.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{};
    const blocchi=[],aperti=new Map();let tiro=null,giro=B.revisioneTiro;
    H.cronaca.ascoltatori.push((tipo,testo)=>{ if(!tiro||tiro.esito) return;
      if(tipo==='gol') tiro.esito='gol'; else if(tipo==='parata') tiro.esito=/muro/i.test(testo)?'muro':'parata'; else if(/fuori|palo|traversa/i.test(testo)) tiro.esito='fuori'; });
    for(let i=0;i<60*secondi&&G.state!=='over';i++){
      window.__passo();
      for(const t of H.teams){
        const b=t.blocco;
        if(b&&!aperti.has(t)||b&&aperti.get(t)?.b!==b){
          const o={b,squadra:t.short,t0:G.time,fatto:false,fasi:{},riceve:null,tRiceve:null,faseRiceve:null,tiro:null,esito:null,uscitaVicina:null,uscitaRivista:null,fine:null,dMin:9};
          aperti.set(t,o);blocchi.push(o);
        }
        const o=aperti.get(t);if(!o)continue;
        // come finisce la fase di blocco: contatto, tagliante oltre il blocco (sosta), taglio finito (ricevuto o no), blocco annullato
        if(!t.blocco||t.blocco!==o.b){ if(!o.fine) o.fine=o.fatto?'contatto':'annullato in blocco'; aperti.delete(t); continue; }
        o.fatto||=b.fatto; o.fasi[b.fase]=(o.fasi[b.fase]||0)+1/60;
        if(b.fase==='blocco') o.dMin=Math.min(o.dMin,Math.hypot(b.chi.x-b.su.x,b.chi.z-b.su.z));
        else if(!o.fine) o.fine=o.fatto?'contatto':b.fase==='sosta'?'tagliante oltre senza contatto':B.holder===b.entrante?'tagliante servito':'taglio finito';
        if(!o.riceve&&B.state==='held'&&B.holder&&(B.holder===b.entrante||B.holder===b.chi)){
          o.riceve=B.holder===b.entrante?'tagliante':'chi blocca';o.tRiceve=G.time;o.faseRiceve=b.fase;o.chi=b.chi;o.entrante=b.entrante;
          if(o.riceve==='tagliante'&&b.fase==='blocco'){
            o.uscitaPrima={x:b.uscita.x,z:b.uscita.z};
          }
        }
        // il tagliante ha ricevuto durante il blocco: la fase passa a «uscita» con il punto scelto all'inizio o rivisto?
        if(o.uscitaPrima&&o.uscitaVicina===null&&b.fase==='uscita'){
          const e=b.entrante;o.uscitaRivista=Math.hypot(b.uscita.x-o.uscitaPrima.x,b.uscita.z-o.uscitaPrima.z)>.05;
          o.uscitaVicina=Math.hypot(b.uscita.x-e.x,b.uscita.z-e.z)<2;
          o.uscitaDistanza=Math.hypot(b.uscita.x-e.x,b.uscita.z-e.z);
        }
      }
      // tiri di chi ha ricevuto dal blocco
      if(B.revisioneTiro!==giro){ giro=B.revisioneTiro;
        if(B.kind==='shot'&&B.shooter){
          if(tiro&&!tiro.esito) tiro.esito='altro';
          tiro=null;
          const o=blocchi.find(x=>x.riceve&&!x.tiro&&G.time-x.tRiceve<3&&(B.shooter===(x.riceve==='tagliante'?x.entrante:x.chi)));
          if(o){ o.tiro=o.riceve; tiro=o; }
        }
      }
    }
    if(tiro&&!tiro.esito) tiro.esito='altro';
    return blocchi.map(o=>({squadra:o.squadra,fatto:o.fatto,fine:o.fine,dMin:o.dMin,fasi:o.fasi,riceve:o.riceve,faseRiceve:o.faseRiceve,tiro:o.tiro,esito:o.esito,uscitaVicina:o.uscitaVicina,uscitaRivista:o.uscitaRivista,uscitaDistanza:o.uscitaDistanza}));
  },secondi);
  await pg.close(); return r;
}
const tutti=[];
for(let k=0;k<partite;k+=paralleli){ const giro=[];for(let j=k;j<Math.min(partite,k+paralleli);j++)giro.push(partita(j)); for(const r of await Promise.all(giro)) tutti.push(...r); }
await browser.close(); server.httpServer.close();
const pc=(a,n)=>n?(100*a/n).toFixed(0)+'%':'-', n=tutti.length;
console.log(`${partite} partite · blocchi ${n} (${(n/partite/2).toFixed(1)} per squadra a partita) · contatto ${pc(tutti.filter(x=>x.fatto).length,n)}`);
const conta=f=>{const c={};for(const x of tutti){const k=f(x);c[k]=(c[k]||0)+1;}return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k} ${v} (${pc(v,n)})`).join(' · ');};
console.log('fase di blocco: '+conta(x=>x.fine||'aperto a fine partita'));
const senza=tutti.filter(x=>!x.fatto).map(x=>x.dMin).sort((a,b)=>a-b);
console.log(`distanza minima chi blocca–difensore senza contatto (m): ${senza.map(d=>d.toFixed(2)).join(' ')}`);
console.log('chi riceve: '+conta(x=>x.riceve?`${x.riceve} (fase ${x.faseRiceve})`:'nessuno dei due'));
console.log('chi tira entro 3 s: '+conta(x=>x.tiro?`${x.tiro} → ${x.esito}`:'nessun tiro'));
const presto=tutti.filter(x=>x.uscitaVicina!==null);
console.log(`tagliante servito durante il blocco: ${presto.length}; punto d'uscita di chi blocca rivisto ${presto.filter(x=>x.uscitaRivista).length}, a meno di 2 m dal tagliante ${presto.filter(x=>x.uscitaVicina).length} (distanze ${presto.map(x=>x.uscitaDistanza.toFixed(1)).join(' ')})`);

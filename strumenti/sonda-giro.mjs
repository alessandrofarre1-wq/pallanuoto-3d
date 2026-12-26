// Sonda (v2.02): quante volte, in partita, chi nuota verso la porta riceve alla mano una palla che arriva da dietro, e quante volte fa il giro con la palla
// del video di Ale (GIRO_RICEZIONE, giro-ricezione.js): se la prende, quanto rallenta, quando riparte.
// Partite computer contro computer. Per ogni passaggio alla mano a un giocatore di movimento: da dove arriva rispetto al fronte di chi riceve, se nuota,
// se è una ripartenza, quanto dura il volo, quanto è vicino il difensore, se la prende, quanto resta dritto dopo la presa e che cosa fa.
// Uso: node strumenti/sonda-giro.mjs [--partite=4] [--tempo=240] [--seme=51] [--radice=<copia del progetto>] [--salva=file.json]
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
  const pg=await browser.newPage({viewport:{width:844,height:390}}); pg.setDefaultTimeout(900000);
  await pg.addInitScript(s0=>{
    window.__ritmo=1; let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async([tempo])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game;
    const {setCtrl}=await import('/src/stato.js');
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; setCtrl(null); for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const passaggi=[]; let frame=0, volo=null, dopo=[], prima='';
    const altra=t=>H.teams.find(o=>o!==t);
    while(G.state!=='over'&&frame<60*60*60){
      window.__passo(); frame++;
      const inVolo=B.state==='flight'&&B.kind==='pass'&&B.target;
      if(inVolo&&volo&&(volo.m!==B.target||B.flightT<volo.ft)) volo=null;      // un volo nuovo senza un fotogramma in mezzo
      if(inVolo&&volo) volo.ft=B.flightT;
      if(inVolo&&!volo){
        const m=B.target, p=m.daChi, A=m.team, D=altra(A), gx=12.5*A.dir;
        if(p&&p.team===A){
          const ux=p.x-m.x, uz=p.z-m.z, l=Math.hypot(ux,uz)||1, cos=(m.fx*ux+m.fz*uz)/l, lato=Math.sign(m.fx*uz-m.fz*ux)||1;
          let dif=99; for(const o of D.players) if(!o.isGK&&!o.excluded) dif=Math.min(dif,Math.hypot(o.x-m.x,o.z-m.z));
          let difPalla=99; for(const o of D.players) if(!o.isGK&&!o.excluded) difPalla=Math.min(difPalla,Math.hypot(o.x-p.x,o.z-p.z));
          volo={m,ft:B.flightT,r:{t:+G.time.toFixed(2),angolo:+Math.acos(Math.max(-1,Math.min(1,cos))).toFixed(2),lato,oriz:+(m.oriz||0).toFixed(2),
            versoPorta:+(m.vx*A.dir).toFixed(2),vel:+Math.hypot(m.vx,m.vz).toFixed(2),porta:+Math.hypot(gx-m.x,m.z).toFixed(1),lungo:+l.toFixed(1),contro:!!A.contro,
            daPoss:+(G.time-(G.possT||0)).toFixed(1),acqua:B.sullAcqua?B.sullAcqua.modo:'',tipo:B.tipoPassaggio||'',portiere:!!p.isGK,riceveGK:!!m.isGK,dif:+dif.toFixed(1),
            difPalla:+difPalla.toFixed(1),voloPronto:!!m.voloPronto,libero:!!m.freeThrow,stato:G.state,t0:G.time,giro:!!m.giroPresa,x0:m.x,z0:m.z}};
        } else volo={m:B.target,ft:B.flightT,r:null};
      }
      if(volo&&!inVolo){
        const R=volo.r, m=volo.m;
        if(R){ R.volo=+(G.time-R.t0).toFixed(2); R.esito=B.holder===m?'presa':B.holder?(B.holder.team===m.team?'altro compagno':'persa'):B.state==='flight'?'altro volo':'vagante';
          R.orizPresa=+(m.oriz||0).toFixed(2); R.strada=+Math.hypot(m.x-R.x0,m.z-R.z0).toFixed(2); R.velPresa=+Math.hypot(m.vx,m.vz).toFixed(2); delete R.t0; delete R.x0; delete R.z0; passaggi.push(R); if(R.esito==='presa') dopo.push({R,m,t:G.time}); }
        volo=null;
      }
      // dopo la presa: quando riparte a nuoto e che cosa fa
      for(const d of dopo){ const dt=G.time-d.t;
        if(d.R.fa===undefined&&(B.holder!==d.m||d.m.act&&!d.m.act.done)){ d.R.fa=B.holder!==d.m?(B.state==='flight'?B.kind:'persa'):d.m.act.kind; d.R.faDopo=+dt.toFixed(2); }
        if(d.R.nuotaDopo===undefined&&d.R.fa===undefined&&B.holder===d.m&&(d.m.oriz||0)>.7) d.R.nuotaDopo=+dt.toFixed(2);      // solo se ha ancora la palla e non ha fatto altro
        if(dt>3) d.fine=true; }
      dopo=dopo.filter(d=>!d.fine&&d.R.fa===undefined);
    }
    return {passaggi,secondi:+G.time.toFixed(0),gol:H.teams.map(t=>t.score)};
  },[tempo]);
  await pg.close(); return r;
}
const tutti=[]; let secondi=0;
for(let k=0;k<partite;k++){ const r=await partita(k); secondi+=r.secondi; tutti.push(...r.passaggi.map(x=>({...x,k}))); console.log(`partita ${k+1}: ${r.passaggi.length} passaggi, ${r.gol.join('-')}`); }
await browser.close(); await server.close();
const q=(a,f)=>{ if(!a.length) return NaN; const s=[...a].sort((x,y)=>x-y); return s[Math.min(s.length-1,Math.floor(f*s.length))]; };
const riga=(nome,a)=>{ const n=a.length; if(!n){ console.log(`${nome}: 0`); return; }
  const prese=a.filter(x=>x.esito==='presa');
  console.log(`${nome}: ${n} (${(n/partite).toFixed(1)} a partita) · prese ${(prese.length/n*100).toFixed(0)}% · volo ${q(a.map(x=>x.volo),.25)}/${q(a.map(x=>x.volo),.5)}/${q(a.map(x=>x.volo),.75)} s · lungo ${q(a.map(x=>x.lungo),.5)} m · difensore ${q(a.map(x=>x.dif),.25)}/${q(a.map(x=>x.dif),.5)}/${q(a.map(x=>x.dif),.75)} m · assetto alla presa ${q(prese.map(x=>x.orizPresa),.5)} · riparte a nuoto dopo ${q(prese.filter(x=>x.nuotaDopo!==undefined).map(x=>x.nuotaDopo),.5)} s (${prese.filter(x=>x.nuotaDopo!==undefined).length}) · poi: ${Object.entries(prese.reduce((o,x)=>(o[x.fa||'tiene']=(o[x.fa||'tiene']||0)+1,o),{})).map(([a,b])=>a+' '+b).join(', ')}`); };
const mano=tutti.filter(x=>!x.acqua&&!x.riceveGK&&x.stato==='play');
console.log(`\n${partite} partite, ${secondi} s di gioco, ${tutti.length} passaggi; alla mano a un giocatore di movimento in gioco: ${mano.length}`);
const dietro=x=>x.angolo>2, nuota=x=>x.oriz>.5&&x.versoPorta>1, ripartenza=x=>x.contro||x.daPoss<12, lontano=x=>x.porta>10;
riga('tutti alla mano',mano);
riga('da dietro (oltre 2 rad)',mano.filter(dietro));
riga('a chi nuota verso la porta',mano.filter(nuota));
riga('nuota + da dietro',mano.filter(x=>dietro(x)&&nuota(x)));
riga('nuota + da dietro + ripartenza',mano.filter(x=>dietro(x)&&nuota(x)&&ripartenza(x)));
riga('nuota + da dietro + ripartenza + oltre 10 m',mano.filter(x=>dietro(x)&&nuota(x)&&ripartenza(x)&&lontano(x)));
riga('  di questi dal portiere',mano.filter(x=>dietro(x)&&nuota(x)&&ripartenza(x)&&lontano(x)&&x.portiere));
riga('  di questi con il difensore entro 2 m',mano.filter(x=>dietro(x)&&nuota(x)&&ripartenza(x)&&lontano(x)&&x.dif<2));
riga('nuota + di lato (1-2 rad) + ripartenza + oltre 10 m',mano.filter(x=>x.angolo>1&&x.angolo<=2&&nuota(x)&&ripartenza(x)&&lontano(x)));
riga('in acqua, corsa',tutti.filter(x=>x.acqua==='corsa'));
const giri=tutti.filter(x=>x.giro);
riga('GIRO CON LA PALLA',giri);
riga('  dal portiere',giri.filter(x=>x.portiere));
if(giri.length) console.log(`  strada nel volo ${q(giri.map(x=>x.strada),.5)} m (${q(giri.map(x=>x.strada/(x.vel*x.volo||1)),.5).toFixed(2)} della velocità al lancio per il volo) · velocità alla presa ${q(giri.map(x=>x.velPresa),.5)} m/s · non prese: ${giri.filter(x=>x.esito!=='presa').map(x=>x.esito+' '+x.volo+'s '+x.angolo+'rad').join(', ')||'nessuna'}`);
if(salva) fs.writeFileSync(salva,JSON.stringify({partite,secondi,passaggi:tutti}));

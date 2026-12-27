// Sonda (v2.11): lo scivolamento all'indietro con la palla protetta (INDIETRO, scivola-indietro.js) nelle partite del computer.
// Quante volte chi ha la palla sul perimetro ha chi lo marca davanti a un braccio e potrebbe scivolare; quante volte lo fa; quanta acqua guadagna
// (distanza da chi lo marca alla partenza, a fine scivolata, quando è di nuovo dritto e quando lascia la palla); che cosa fa dopo (passaggio al
// centroboa, altro passaggio, tiro, palla persa, fallo subito) e come finisce il passaggio. Il confronto è con gli stessi momenti senza il movimento:
// nelle stesse partite, le volte che la sorte dice di no (INDIETRO.computer); e in tutte le partite con --senza (il movimento non parte mai).
// In fondo tiri, gol, passaggi intercettati e palle rubate a partita.
// Uso: node strumenti/sonda-indietro.mjs [--partite=4] [--tempo=240] [--seme=51] [--senza] [--radice=<copia del progetto>] [--salva=file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const partite=+arg('partite',4), tempo=arg('tempo','240'), seme=+arg('seme',51), salva=arg('salva',''), senza=process.argv.includes('--senza');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:+arg('porta',0),hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}}); pg.setDefaultTimeout(900000);
  // --senza: la stessa taratura con la probabilità a zero, senza toccare i file
  if(senza) await pg.route('**/src/taratura.js*',async r=>{ const risposta=await r.fetch(), testo=await risposta.text();
    if(!/attesa:[\d.]+, computer:[\d.]+, pausa:/.test(testo)) throw new Error('INDIETRO.computer non trovato in taratura.js');
    await r.fulfill({response:risposta,body:testo.replace(/(attesa:[\d.]+, computer:)[\d.]+(, pausa:)/,'$10$2')}); });
  await pg.addInitScript(s0=>{
    window.__ritmo=1; let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async([tempo])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game;
    const {setCtrl}=await import('/src/stato.js');
    const {puoScivolare}=await import('/src/scivola-indietro.js');
    const {INDIETRO:I}=await import('/src/taratura.js');
    const {centroAttacco}=await import('/src/entrate.js');
    H.scegliSquadre('ITA','HUN'); H.imposta('len',tempo); document.getElementById('goBtn').click();
    G.autoplay=true; setCtrl(null); for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const altra=t=>H.teams.find(o=>o!==t), d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), r2=x=>+x.toFixed(2);
    const vicino=p=>{ let m=99; for(const o of altra(p.team).players) if(!o.isGK&&!o.excluded) m=Math.min(m,d2(o,p)); return m; };
    const momenti=[], vivi=[]; let frame=0, tenuta=null, volo=null, ft=-1;
    const conta={tiri:0,passaggi:0,intercettati:0,rubate:0,falli:0};
    while(G.state!=='over'&&frame<60*60*60){
      const prima=B.holder, statoPrima=B.state;
      window.__passo(); frame++;
      const h=B.state==='held'?B.holder:null;
      // conti di tutta la partita: tiri, passaggi e come finiscono, palle rubate (dalla mano di uno alla mano di un avversario, senza volo)
      if(B.state==='flight'&&(statoPrima!=='flight'||B.flightT<ft)){
        if(B.kind==='shot') conta.tiri++; else if(B.kind==='pass') conta.passaggi++;
        volo={kind:B.kind,squadra:B.shooter?.team};
      }
      ft=B.state==='flight'?B.flightT:-1;
      if(volo&&B.state!=='flight'){ if(volo.kind==='pass'&&h&&volo.squadra&&h.team!==volo.squadra) conta.intercettati++; if(B.state==='held') volo=null; }
      if(statoPrima==='held'&&prima&&h&&h.team!==prima.team&&G.state==='play') conta.rubate++;
      // una tenuta = da quando la prende a quando non è più sua
      if(!h||!tenuta||tenuta.p!==h||Math.abs(tenuta.inizio-(G.time-B.holdTime))>0.05) tenuta=h?{p:h,inizio:G.time-B.holdTime,visto:false}:null;
      if(h&&tenuta&&!tenuta.visto){
        const s=h.scivoloDietro, suo=s&&s.possT===G.possT&&Math.abs(s.inizio-tenuta.inizio)<0.05;
        const q=suo?{da:s.da}:B.holdTime>=I.attesa?puoScivolare(h):null;
        if(q){
          tenuta.visto=true; const t=h.team, gx=12.5*t.dir;
          const m={k:0,t:r2(G.time),tipo:suo?(s.no?'no':'scivola'):'potrebbe',posto:t.players.indexOf(h),porta:r2(Math.hypot(gx-h.x,h.z)),tenuta:r2(B.holdTime),pressato:h.pressatoUntil>G.time,
            schema:altra(t).defPlay,sep0:r2(d2(q.da,h)),sepMax:r2(d2(q.da,h)),azione:r2(Math.min(G.shot,G.clock))};
          const v={m,p:h,da:q.da,t0:G.time,x0:h.x,z0:h.z,possT:G.possT,s:suo&&!s.no?s:null,boa:centroAttacco(t)};
          momenti.push(m); vivi.push(v); tenuta.v=v;
        }
      }
      // il gioco ci pensa un fotogramma dopo la sonda (o più tardi, se prima aspettava un'entrata): il momento visto come «potrebbe» prende la sua scelta
      else if(h&&tenuta?.v&&tenuta.v.m.tipo==='potrebbe'&&!tenuta.v.fine&&!tenuta.v.volo){
        const s=h.scivoloDietro, v=tenuta.v;
        if(s&&s.possT===G.possT&&Math.abs(s.inizio-tenuta.inizio)<0.05){ v.m.tipo=s.no?'no':'scivola'; v.m.decide=r2(G.time-v.t0);
          if(!s.no){ v.s=s; v.da=s.da; v.t0=G.time; v.x0=h.x; v.z0=h.z; v.m.sep0=v.m.sepMax=r2(d2(s.da,h)); v.m.tenuta=r2(B.holdTime); v.m.pressato=h.pressatoUntil>G.time; } }
      }
      for(const v of vivi){
        const {m,p,da,s}=v, dt=G.time-v.t0;
        if(v.volo){      // la palla lasciata: come finisce
          if(B.state==='flight'&&B.shooter===p) continue;
          m.esito=B.state==='held'&&B.holder?(B.holder.team===p.team?(B.holder===v.volo.a?'presa':'altro compagno'):'intercettata'):G.state!=='play'?'fischio':'vagante';
          if(m.esito==='vagante'&&dt<v.volo.dt+2.5) { m.esito=undefined; continue; }
          v.fine=true; continue;
        }
        const sep=d2(da,p); m.sepMax=Math.max(m.sepMax,r2(sep));
        if(s&&s.fineT!==null&&m.sepFine===undefined){ m.sepFine=r2(sep); m.metri=r2(s.metri); m.scivolata=r2(s.fineT-s.t0); m.velMax=r2(v.vmax||0); }
        if(s&&s.fineT===null) v.vmax=Math.max(v.vmax||0,Math.hypot(p.vx,p.vz));
        if(s&&s.fineT!==null&&m.sepDritto===undefined&&G.time>=s.fineT+I.torna) m.sepDritto=r2(sep);
        if(B.holder===p&&p.act&&!p.act.done&&m.gestoDopo===undefined){ m.gestoDopo=r2(dt); m.sepGesto=r2(sep); m.pressatoGesto=p.pressatoUntil>G.time; m.vicinoGesto=r2(vicino(p)); }
        if(B.state==='flight'&&B.shooter===p&&(B.kind==='pass'||B.kind==='shot')){
          m.fa=B.kind==='shot'?'tiro':B.target===v.boa?'passaggio al centroboa':'altro passaggio'; m.dopo=r2(dt); m.sepLancio=r2(sep); m.strada=r2(Math.hypot(p.x-v.x0,p.z-v.z0));
          if(B.kind==='shot'){ v.fine=true; continue; }
          v.volo={a:B.target,dt}; continue;
        }
        if(B.holder!==p||G.possT!==v.possT||G.state!=='play'){
          m.fa=p.freeThrow||G.state!=='play'&&B.holder?.team===p.team?'fallo subito':B.holder&&B.holder.team!==p.team?'palla persa':G.state!=='play'?'fischio':'palla persa';
          m.dopo=r2(dt); v.fine=true; continue;
        }
        if(dt>6){ m.fa='la tiene ancora'; m.dopo=r2(dt); v.fine=true; }
      }
      for(let i=vivi.length-1;i>=0;i--) if(vivi[i].fine) vivi.splice(i,1);
    }
    return {momenti,conta,secondi:+G.time.toFixed(0),gol:H.teams.map(t=>t.score)};
  },[tempo]);
  await pg.close(); return r;
}
const tutti=[], conti=[]; let secondi=0;
for(let k=0;k<partite;k++){ const r=await partita(k); secondi+=r.secondi; tutti.push(...r.momenti.map(x=>({...x,k}))); conti.push({...r.conta,gol:r.gol[0]+r.gol[1]});
  console.log(`partita ${k+1}: ${r.gol.join('-')} · tiri ${r.conta.tiri} · passaggi ${r.conta.passaggi} (intercettati ${r.conta.intercettati}) · palle rubate ${r.conta.rubate} · momenti ${r.momenti.length} (scivola ${r.momenti.filter(x=>x.tipo==='scivola').length})`); }
await browser.close(); await server.close();
const q=(a,f)=>{ a=a.filter(x=>x!==undefined&&!Number.isNaN(x)); if(!a.length) return NaN; const s=[...a].sort((x,y)=>x-y); return s[Math.min(s.length-1,Math.floor(f*s.length))]; };
const media=a=>{ a=a.filter(x=>x!==undefined); return a.length?(a.reduce((s,x)=>s+x,0)/a.length).toFixed(2):'—'; };
const tre=a=>`${q(a,.25)}/${q(a,.5)}/${q(a,.75)}`, pc=(n,d)=>d?(n/d*100).toFixed(0)+'%':'—';
function riga(nome,a){
  const n=a.length; if(!n){ console.log(`${nome}: 0`); return; }
  const fa=a.reduce((o,x)=>(o[x.fa||'?']=(o[x.fa||'?']||0)+1,o),{}), passa=a.filter(x=>/passaggio/.test(x.fa||'')), male=passa.filter(x=>x.esito==='intercettata'||x.esito==='vagante'||x.esito==='fischio');
  const perse=a.filter(x=>x.fa==='palla persa').length;
  console.log(`${nome}: ${n} (${(n/partite).toFixed(1)} a partita) · chi marca a ${tre(a.map(x=>x.sep0))} m · poi: ${Object.entries(fa).sort((x,y)=>y[1]-x[1]).map(([k,v])=>`${k} ${v} (${pc(v,n)})`).join(', ')}`+
    `\n    passaggi ${passa.length}: non arrivati ${male.length} (${pc(male.length,passa.length)}; intercettati ${passa.filter(x=>x.esito==='intercettata').length}) · palla persa in mano ${perse} (${pc(perse,n)}) · persa in tutto ${pc(perse+male.length,n)}`+
    ` · lascia la palla dopo ${tre(a.map(x=>x.dopo))} s · chi marca al lancio a ${tre(passa.map(x=>x.sepLancio))} m (media ${media(passa.map(x=>x.sepLancio))}) · ancora pressato al gesto ${pc(a.filter(x=>x.pressatoGesto).length,a.filter(x=>x.gestoDopo!==undefined).length)}`);
}
console.log(`\n${partite} partite${senza?' SENZA lo scivolamento':''}, ${secondi} s di gioco`);
const scivola=tutti.filter(x=>x.tipo==='scivola'), no=tutti.filter(x=>x.tipo==='no'), potrebbe=tutti.filter(x=>x.tipo==='potrebbe');
riga('SCIVOLA ALL\'INDIETRO',scivola);
if(scivola.length){
  const fatte=scivola.filter(x=>x.sepFine!==undefined);
  console.log(`    scivolate finite ${fatte.length}: ${tre(fatte.map(x=>x.metri))} m in ${tre(fatte.map(x=>x.scivolata))} s, punta ${tre(fatte.map(x=>x.velMax))} m/s · chi marca: alla partenza ${media(fatte.map(x=>x.sep0))} m, a fine scivolata ${media(fatte.map(x=>x.sepFine))} m (guadagno ${media(fatte.map(x=>x.sepFine-x.sep0))} m, ${tre(fatte.map(x=>+(x.sepFine-x.sep0).toFixed(2)))}), di nuovo dritto ${media(fatte.map(x=>x.sepDritto))} m, massimo ${media(fatte.map(x=>x.sepMax))} m`);
  console.log(`    per schema di difesa (0 uomo, 1 zona, 2 pressing, 3 M): ${[0,1,2,3].map(d=>d+': '+scivola.filter(x=>x.schema===d).length).join(', ')} · per giocatore (ordine in squadra, non il posto): ${[1,2,3,4,5,6].map(i=>i+': '+scivola.filter(x=>x.posto===i).length).join(', ')}`);
}
riga('stessi momenti, la sorte dice no',no);
riga('potrebbe (il gioco non ci ha pensato: passa prima, o --senza/prima della v2.11)',potrebbe);
riga('tutti i momenti senza scivolare',[...no,...potrebbe]);
const som=k=>conti.reduce((s,c)=>s+c[k],0);
console.log(`a partita: tiri ${(som('tiri')/partite).toFixed(1)} · gol ${(som('gol')/partite).toFixed(1)} · passaggi ${(som('passaggi')/partite).toFixed(0)} · intercettati ${(som('intercettati')/partite).toFixed(1)} · palle rubate in mano ${(som('rubate')/partite).toFixed(1)}`);
if(salva) fs.writeFileSync(salva,JSON.stringify({partite,secondi,senza,conti,momenti:tutti}));

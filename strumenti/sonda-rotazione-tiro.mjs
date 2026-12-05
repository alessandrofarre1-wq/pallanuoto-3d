// Sonda (v1.06, Ale: «il giocatore che tira vicino alla porta ha ancora quel movimento di rotazione prima di tirare»): per ogni tiro
// misura nell'ultimo secondo prima del rilascio quanto e quanto in fretta girano, attorno alla verticale, il fronte del giocatore
// (p.fx, p.fz: la fisica), la linea delle spalle e quella delle anche del corpo disegnato (ossa del modello), e le spalle rispetto al
// fronte (la torsione del busto). Raggruppa per distanza dalla porta, avversario vicino e tipo di tiro; salva i casi peggiori.
// Partite computer contro computer (ITA–HUN), oppure scene del giocatore (--umano) con TIRO tenuto vicino alla porta.
// Uso: node strumenti/sonda-rotazione-tiro.mjs [--dist=dist] [--porta=4483] [--partite=2] [--secondi=480] [--salva=f.json]
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4483), partite=+(arg('partite')||2), secondi=+(arg('secondi')||480), salva=arg('salva');
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const tiri=[];
for(let k=0;k<partite;k++){
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  await pg.addInitScript(seme=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },33+k*7);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(({secondi})=>{
    const H=window.__pallanuoto; H.scegliSquadre('ITA','HUN'); H.imposta('len',String(secondi)); document.getElementById('goBtn').click();
    H.game.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{};
    const yaw=(x,z)=>Math.atan2(z,x), giro=a=>{ while(a>Math.PI) a-=2*Math.PI; while(a<-Math.PI) a+=2*Math.PI; return a; };
    const memoria=new Map(), fuori=[];
    const posa=p=>{
      const O=p.mesh?.corpo?.ossa; if(!O) return null;
      p.mesh.g.updateWorldMatrix(true,true);
      const v=o=>{ const e=o.matrixWorld.elements; return [e[12],e[14]]; };
      const sd=v(O.bracD), ss=v(O.bracS), cd=v(O.cosciaD), cs=v(O.cosciaS);
      // linea destra − sinistra; il fronte è 90° prima (la spalla destra sta a +z nel sistema del giocatore)
      return { spalle:giro(yaw(sd[0]-ss[0],sd[1]-ss[1])-Math.PI/2), anche:giro(yaw(cd[0]-cs[0],cd[1]-cs[1])-Math.PI/2) };
    };
    for(let i=0;i<60*60*40&&H.game.state!=='over';i++){
      window.__passo();
      const G=H.game, B=H.ball;
      for(const p of H.allPlayers){
        if(p.isGK) continue;
        const a=p.act;
        let m=memoria.get(p);
        const attivo=B.holder===p||(a&&a.kind!=='pass')||m?.pendente;
        if(!attivo){ if(m) m.buf.length=0; continue; }
        if(!m){ m={buf:[],fatto:new WeakSet()}; memoria.set(p,m); }
        const ps=posa(p); if(!ps) continue;
        let od=99; for(const q of H.allPlayers){ if(q.team===p.team||q.excluded||q.isGK) continue; od=Math.min(od,Math.hypot(q.x-p.x,q.z-p.z)); }
        const gx=12.5*p.team.dir;
        m.buf.push({ t:G.time, f:yaw(p.fx,p.fz), s:ps.spalle, h:ps.anche, od, dg:Math.hypot(gx-p.x,p.z),
          k:a?a.kind:(p.charging?'carica':null), at:a?a.t:0, w:a?a.wind:0, fr:a?a.frusta:0, done:a?!!a.done:false,
          pr:(p.pressatoUntil||0)>G.time, hold:B.holder===p, oriz:p.oriz||0, st:G.state });
        if(m.buf.length>90) m.buf.shift();
        // il mezzo secondo dopo il rilascio (recupero e ritorno alla posa del gioco)
        if(m.pendente){ if(G.time-m.pendente.t<=0.6+1e-6) m.pendente.dopo.push(m.buf[m.buf.length-1]); else m.pendente=null; }
        if(a&&a.done&&a.kind!=='pass'&&a.kind!=='fake'&&!m.fatto.has(a)){
          m.fatto.add(a);
          const n=m.buf.length, fine=m.buf[n-1], dentro=m.buf.filter(x=>fine.t-x.t<=1.0+1e-6);
          m.pendente={ uid:p.uid, num:p.num, squadra:p.team.dir, kind:a.kind, wind:a.wind, frusta:a.frusta, t:fine.t, serie:dentro, dopo:[] };
          fuori.push(m.pendente);
        }
      }
    }
    return fuori;
  },{secondi});
  for(const x of r) x.partita=k;
  tiri.push(...r); await pg.close();
}
await browser.close(); server.httpServer.close();
// misure su un tratto: escursione (max − min dell'angolo srotolato, gradi) e velocità massima (gradi al secondo, su 3 fotogrammi)
const srotola=v=>{ const o=[v[0]]; for(let i=1;i<v.length;i++){ let d=v[i]-v[i-1]; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI; o.push(o[i-1]+d); } return o; };
const gradi=r=>r*180/Math.PI;
function misura(serie,chiave){
  if(serie.length<4) return {escursione:0,velocita:0};
  const v=srotola(serie.map(chiave)), t=serie.map(x=>x.t);
  let vm=0; for(let i=3;i<v.length;i++){ const dt=t[i]-t[i-3]; if(dt>0) vm=Math.max(vm,Math.abs(v[i]-v[i-3])/dt); }
  return { escursione:gradi(Math.max(...v)-Math.min(...v)), velocita:gradi(vm) };
}
for(const x of tiri){
  const S=x.serie, prima=S.filter(y=>!y.k||y.k==='carica'||y.k==='fake'), gesto=S.filter(y=>y.k&&y.k!=='fake'&&y.k!=='carica');
  x.fronte=misura(S,y=>y.f); x.spalle=misura(S,y=>y.s); x.anche=misura(S,y=>y.h);
  x.torsione=misura(S,y=>y.s-y.f); x.bacino=misura(S,y=>y.h-y.f);
  x.spalleGesto=misura(gesto,y=>y.s); x.spallePrima=misura(prima,y=>y.s);
  const D=[S[S.length-1],...(x.dopo||[])]; x.spalleDopo=misura(D,y=>y.s); x.torsioneDopo=misura(D,y=>y.s-y.f); x.ancheDopo=misura(D,y=>y.h);
  const r=S[S.length-1]; x.dg=r.dg; x.od=Math.min(...S.map(y=>y.od)); x.pr=S.some(y=>y.pr); x.finta=S.some(y=>y.k==='fake');
  x.protezione=S.some(y=>y.hold&&!y.k&&y.od<1.8&&y.oriz<0.7);
}
console.log(`${tiri.length} tiri in ${partite} partite da ${secondi} s (secondo prima del rilascio; gradi, gradi al secondo)`);
const riga=(nome,v)=>{
  if(!v.length) return console.log(`  ${nome.padEnd(30)}    0`);
  const med=(f)=>{ const a=v.map(f).sort((p,q)=>p-q); return a[Math.floor(a.length/2)]; }, alto=(f)=>{ const a=v.map(f).sort((p,q)=>p-q); return a[Math.floor(a.length*0.9)]; };
  const sopra=v.filter(x=>x.spalle.velocita>300).length;
  console.log(`  ${nome.padEnd(30)} ${String(v.length).padStart(4)} · fronte ${med(x=>x.fronte.escursione).toFixed(0)}°/${med(x=>x.fronte.velocita).toFixed(0)}°/s (90%: ${alto(x=>x.fronte.velocita).toFixed(0)})`+
    ` · spalle ${med(x=>x.spalle.escursione).toFixed(0)}°/${med(x=>x.spalle.velocita).toFixed(0)}°/s (90%: ${alto(x=>x.spalle.velocita).toFixed(0)})`+
    ` · anche ${med(x=>x.anche.escursione).toFixed(0)}°/${med(x=>x.anche.velocita).toFixed(0)}°/s · torsione ${med(x=>x.torsione.escursione).toFixed(0)}°/${med(x=>x.torsione.velocita).toFixed(0)}°/s · spalle oltre 300°/s: ${sopra}`+
    ` · dopo il rilascio spalle ${med(x=>x.spalleDopo.escursione).toFixed(0)}°/${med(x=>x.spalleDopo.velocita).toFixed(0)}°/s (90%: ${alto(x=>x.spalleDopo.velocita).toFixed(0)})`);
};
riga('tutti',tiri);
riga('entro 4 m dalla porta',tiri.filter(x=>x.dg<4));
riga('da 4 a 6 m',tiri.filter(x=>x.dg>=4&&x.dg<6));
riga('oltre 6 m',tiri.filter(x=>x.dg>=6));
riga('entro 6 m, avversario < 1,8 m',tiri.filter(x=>x.dg<6&&x.od<1.8));
riga('entro 6 m, nessuno < 1,8 m',tiri.filter(x=>x.dg<6&&x.od>=1.8));
riga('entro 6 m, palla protetta prima',tiri.filter(x=>x.dg<6&&x.protezione));
riga('entro 6 m, pressato (contrasto)',tiri.filter(x=>x.dg<6&&x.pr));
riga('entro 6 m, dopo una finta',tiri.filter(x=>x.dg<6&&x.finta));
const tipi={}; for(const x of tiri) (tipi[x.kind]=tipi[x.kind]||[]).push(x);
for(const [k,v] of Object.entries(tipi).sort((a,b)=>b[1].length-a[1].length)) riga('tipo '+k,v);
// dove avviene la rotazione più veloce delle spalle: prima del gesto (palla tenuta, finta) o dentro il gesto
const vicini=tiri.filter(x=>x.dg<6);
console.log(`\nEntro 6 m: spalle più veloci prima del gesto ${vicini.filter(x=>x.spallePrima.velocita>x.spalleGesto.velocita).length}, dentro il gesto ${vicini.filter(x=>x.spallePrima.velocita<=x.spalleGesto.velocita).length}`);
const peggiori=[...vicini].sort((a,b)=>b.spalle.velocita-a.spalle.velocita).slice(0,8);
for(const x of peggiori){
  // fotogramma della velocità massima delle spalle
  const v=srotola(x.serie.map(y=>y.s)); let im=3, vm=0; for(let i=3;i<v.length;i++){ const d=Math.abs(v[i]-v[i-3])/(x.serie[i].t-x.serie[i-3].t||1); if(d>vm){ vm=d; im=i; } }
  const y=x.serie[im], fine=x.serie[x.serie.length-1];
  console.log(`  partita ${x.partita} t=${fine.t.toFixed(2)} #${x.num} ${x.kind} da ${x.dg.toFixed(1)} m, avversario ${x.od.toFixed(1)} m: spalle ${gradi(vm).toFixed(0)}°/s a ${(fine.t-y.t).toFixed(2)} s dal rilascio`+
    ` (gesto ${y.k||'palla tenuta'}${y.k?' t='+y.at.toFixed(2)+'/'+y.w.toFixed(2):''}, fronte ${x.fronte.escursione.toFixed(0)}°, torsione ${x.torsione.escursione.toFixed(0)}°, anche ${x.anche.escursione.toFixed(0)}°)`);
}
if(salva){ fs.writeFileSync(salva,JSON.stringify(tiri.map(x=>({...x,serie:x.dg<6?x.serie:undefined,dopo:x.dg<6?x.dopo:undefined})))); console.log('salvato',salva); }

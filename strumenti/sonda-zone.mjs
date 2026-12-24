// Sonda (v1.75): le difese schierate una contro l'altra, sugli stessi attacchi preparati (computer contro computer).
// Con --difesa si fissa la difesa a uomini pari: 0 a uomo, 1 zona, 2 pressing, 3 M; «1.1», «1.2», «1.3», «1.4» sono le quattro zone del
// manuale FIN. Con --meno si gioca con un uomo in meno (18 secondi). Ogni azione si segue fino a tiro, palla persa, espulsione o gol.
// Stampa come finiscono, chi tira e da dove, quante volte la palla arriva al centroboa e dove stanno i difensori.
// Uso: node strumenti/sonda-zone.mjs [--difesa=1] [--meno] [--pagine=4] [--scene=30] [--seme=51] [--radice=<copia del progetto>] [--salva=file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=path.resolve(arg('radice',path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')));
const pagine=+arg('pagine',4), scene=+arg('scene',30), seme=+arg('seme',51), meno=process.argv.includes('--meno'), salva=arg('salva','');
const [difesa,zona]=arg('difesa','1').split('.').map(Number);
const server=await createServer({root,logLevel:'silent',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}}); await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function pagina(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}}); pg.setDefaultTimeout(600000); pg.on('pageerror',e=>{ console.log(String(e.stack).slice(0,600)); process.exit(1); });
  await pg.addInitScript(s0=>{
    window.__ritmo=1; let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; window.__semina=n=>{ s=n; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; }; window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*7);
  await pg.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(async([scene,difesa,zona,meno,base])=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game,uomoDi=H.v046.uomoDi,{centroAttacco:centro,postoAttacco:posto,numeroPosizione:numero}=H.prova;
    const ia=await import('/src/ia.js'), {setCtrl}=await import('/src/stato.js');
    H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    G.autoplay=true; setCtrl(null); for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=H.senzaDisegno=true;
    const vivi=t=>t.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo), azioni=[];
    let A,D,r,azione=null,s0=0,gol0=0,rev=null,ultimo=null;
    const fissa=()=>{ if(meno)return; if(D.defPlay!==difesa){ D.defPlay=difesa; D.lasciato=difesa===1||difesa===3?ia.chiLasciare(D):null; } if(zona)D.zonaScelta=zona; };
    const prepara=n=>{ const {giveBall}=H.regole; window.__semina(base*1000+n*37);
      A=H.teams[n%2]; D=H.teams[1-n%2]; const g=12.5*A.dir, c=()=>(window.__rnd()-.5)*.6;
      H.replay?.interrompiReplay?.(); G.state='play'; G.after=null; G.penalty=null; H.fight.active=false; H.fight.boa=H.fight.def=null; G.period=2; G.clock=400;
      for(const t of H.teams) Object.assign(t,{cambio:null,coda:[],prossimoControllo:G.time+60,contro:null,occupantiAttacco:null,defPlay:2,blocco:null,copertura:null,schemaStato:null,accoppiamenti:null,difesaCoordinata:null,entrataAzione:null,rotazioneCentro:null,preparaEntrata:null,chiamataAttacco:null,doppio:null,lettura:null,entrataDopo:0,schemiPossesso:null,posti:null,postiT:0,postiAssegnati:null,emmeT:null,zona:null,zonaT:0,uomo:null,vuoleTimeout:false,timeouts:0});
      for(const q of H.allPlayers) Object.assign(q,{act:null,charging:false,tackleCD:.5,colpi:[],excluded:false,exclUntil:0,alPozzetto:false,puoRientrare:false,uscendo:false,cut:null,fintaPronto:0,fakeUsed:false,fakeCount:0,shootNext:false,stunUntil:0,vx:0,vz:0,freeThrow:false,pressatoUntil:0,stamina:.85,pf:0,sblocco:null});
      const metti=(q,d,z)=>{ q.x=g-A.dir*d; q.z=z*A.dir; q.lagX=q.x; q.lagZ=q.z; };
      // indici degli atleti: 1 centroboa, 2 e 3 ali (posti 1 e 5), 4 e 5 mezzi (2 e 4), 6 punto (3); marca = chi li marca
      const at={1:[2.9,0],2:[2.4,5.4],3:[2.4,-5.4],4:[5.6,3.9],5:[5.6,-3.9],6:[7.2,0]}, marca=[0,6,3,2,5,4,1];
      for(const i of [1,2,3,4,5,6]){ const q=A.players[i],[d,z]=at[i]; metti(q,d+c()*.5,z+c()); const m=D.players[marca[i]],dq=(g-q.x)*A.dir,zq=q.z*A.dir,l=Math.hypot(dq,zq)||1,k=i===1?.95:1.2; metti(m,dq-dq/l*k,zq-zq/l*k); }
      metti(A.players[0],22,0); metti(D.players[0],.7,0);
      G.possTeam=D; const h=A.players[[6,4,5,2,3][n%5]]; Object.assign(B,{x:h.x,y:.15,z:h.z,vx:0,vz:0}); giveBall(h);
      if(meno){ const x=D.players[1+(n*5)%6]; metti(x,.4,9.4); Object.assign(x,{excluded:true,exclUntil:G.time+18,alPozzetto:false,puoRientrare:false}); G.shot=18; } else G.shot=24;
      fissa(); s0=G.time; gol0=A.score; rev=B.revisioneTiro; ultimo=null;
      r={n,squadra:n%2,campioni:0,alCentro:0,boaTocca:0,larghezza:0,dentro:0,torna:{},marc:[0,0,0],passaggi:0,schemi:'',doppio:0,dentroTocca:0}; azioni.push(r); };
    const chiudi=e=>{ r.esito=e; r.t=G.time-s0; r=null; };
    let n=0, frame=0; prepara(n++);
    while(frame<60*60*40){
      if(!r){ if(n>=scene)break; prepara(n++); }
      fissa(); window.__passo(); frame++;
      const h=B.holder,gx=12.5*A.dir,prof=q=>(gx-q.x)*A.dir;
      if(A.score>gol0){ if(r.tiro)r.gol=true; chiudi('gol'); continue; }
      if(G.penalty){ chiudi('rigore'); continue; }
      if(!meno&&D.players.some(q=>q.excluded)){ r.chiFuori=ultimo?.boa?'boa':'altri'; chiudi('espulsione'); continue; }
      if(meno&&D.players.every(q=>!q.excluded)){ chiudi('rientrato'); continue; }
      if(B.state==='flight'&&B.shooter?.team===A&&(B.kind==='shot'||B.kind==='lob')&&B.daTiro&&rev!==B.revisioneTiro){ rev=B.revisioneTiro; const p=B.shooter; r.tiro={n:numero(posto(p)),boa:p===centro(A),d:Math.hypot(prof(p),p.z),z:Math.abs(p.z),vicino:Math.min(...vivi(D).map(q=>Math.hypot(q.x-p.x,q.z-p.z)))}; r.tiroT=G.time; }
      if(h&&h.team===D||G.possTeam===D){ r.come=r.shot<.4?'tempo':r.volo?'passaggio per '+r.volo:'contrasto o fallo'; chiudi(r.tiro&&G.time-r.tiroT<4?'tiro':'persa'); continue; }
      if(G.time-s0>32||G.state!=='play'&&G.state!=='stop'){ chiudi(r.tiro?'tiro':'fine'); continue; }
      { const a=A.entrataAzione; if(a&&a!==azione){ azione=a; r.schemi+=a.tipo+(a.letta?'!':''); } if(A.doppio){ r.doppio+=1/60; if(h===A.doppio.dentro&&h!==ultimo?.p)r.dentroTocca++; } }
      r.shot=G.shot; if(B.state==='flight'&&B.kind==='pass'&&B.target?.team===A)r.volo=B.target===centro(A)?6:numero(posto(B.target)); else if(h)r.volo=0;
      if(h&&h!==ultimo?.p){ if(ultimo)r.passaggi++; ultimo={p:h,boa:h===centro(A)}; if(ultimo.boa)r.boaTocca++; else if(!h.isGK&&prof(h)>4)(r.spazi??=[]).push(+Math.min(...D.players.filter(q=>!q.isGK&&!q.excluded).map(q=>Math.hypot(q.x-h.x,q.z-h.z))).toFixed(2)); }
      if(G.state!=='play'||!h||h.isGK||frame%6)continue;
      r.campioni++; const boa=centro(A),dif=vivi(D),z=dif.map(q=>q.z); r.larghezza+=Math.max(...z)-Math.min(...z); r.dentro+=dif.filter(q=>Math.hypot(prof(q),q.z)<4.3).length;
      if(meno||!boa)continue;
      const lz=h.z*A.dir>1.5?'destra':h.z*A.dir<-1.5?'sinistra':'centro';
      for(const d of dif){ const u=uomoDi(d); if(!u)continue; const k=u===boa?6:numero(posto(u));
        if(u===boa){ const a=(d.x-boa.x)*A.dir; r.marc[a<-.25?0:a>.25?2:1]++; continue; }      // 0 davanti, 1 di fianco, 2 dietro
        const c=r.torna[k+(u===h?'p':'')]??=[0,0,0]; c[0]++; c[1]+=Math.hypot(d.x-u.x,d.z-u.z); c[2]+=Math.hypot(d.x-boa.x,d.z-boa.z); }
    }
    return azioni.filter(a=>a.esito);
  },[scene,difesa,zona||0,meno,seme+k*7]);
  await pg.close(); return r;
}
const R=(await Promise.all(Array.from({length:pagine},(_,k)=>pagina(k)))).flat(); await browser.close(); await server.close();
if(salva)fs.writeFileSync(salva,JSON.stringify(R));
const N=R.length,pc=(k,n=N)=>n?(100*k/n).toFixed(0)+'%':'—',c=e=>R.filter(r=>r.esito===e).length,T=R.filter(r=>r.tiro),somma=(a,f)=>a.reduce((s,x)=>s+f(x),0),camp=somma(R,r=>r.campioni);
console.log(`${meno?'uomo in meno':'difesa '+['a uomo','zona','pressing','M'][difesa]+(zona?' '+zona:'')}: ${N} azioni; gol ${pc(c('gol'))}, tiro senza gol ${pc(c('tiro'))}, persa ${pc(c('persa'))}, espulsione ${pc(c('espulsione'))}, rigore ${pc(c('rigore'))}${meno?`, rientrato ${pc(c('rientrato'))}`:''}, altro ${pc(c('fine'))}; durata ${(somma(R,r=>r.t)/N).toFixed(1)} s, passaggi ${(somma(R,r=>r.passaggi)/N).toFixed(1)}`);
console.log(`  tiri ${T.length}: gol ${pc(T.filter(r=>r.esito==='gol').length,T.length)}, da ${(somma(T,r=>r.tiro.d)/T.length).toFixed(1)} m, difensore più vicino a ${(somma(T,r=>r.tiro.vicino)/T.length).toFixed(1)} m; chi tira: ${[1,2,3,4,5,6].map(k=>`${k} ${pc(T.filter(r=>r.tiro.n===k).length,T.length)}`).join(' ')}; palla al centroboa in ${pc(R.filter(r=>r.boaTocca).length)} delle azioni`);
console.log(`  difensori larghi ${(somma(R,r=>r.larghezza)/camp).toFixed(1)} m, entro 4,3 m dalla porta ${(somma(R,r=>r.dentro)/camp).toFixed(1)}`);
{ const P=R.filter(r=>r.esito==='persa'),k={};for(const r of P)k[r.come]=(k[r.come]||0)+1; if(P.length)console.log(`  perse: ${Object.entries(k).sort((a,b)=>b[1]-a[1]).map(([a,b])=>`${a} ${pc(b,P.length)}`).join(', ')}`); }
if(!meno){ const m=[0,1,2].map(i=>somma(R,r=>r.marc[i])),mt=m[0]+m[1]+m[2];
  console.log(`  chi marca il centroboa: davanti ${pc(m[0],mt)}, di fianco ${pc(m[1],mt)}, dietro ${pc(m[2],mt)}`);
  for(const s of ['','p'])console.log(`  ${s?'suo uomo con la palla':'suo uomo senza palla'}: ${[1,2,3,4,5].map(k=>{const v=[0,0,0];for(const r of R){const t=r.torna[k+s];if(t)t.forEach((x,i)=>v[i]+=x);}return v[0]?`${k} a ${(v[1]/v[0]).toFixed(1)} m (dal centroboa ${(v[2]/v[0]).toFixed(1)})`:'';}).filter(Boolean).join(', ')}`); }
// v1.83: quali schemi partono (! = letto dalla difesa) e come finiscono le azioni che li hanno
if(!meno){ const nomi=[...new Set(R.flatMap(r=>[...(r.schemi||'').replace(/!/g,'')]))].sort();
  console.log('  schemi: '+(nomi.map(k=>{ const v=R.filter(r=>r.schemi.includes(k)); return `${k} in ${pc(v.length)} (gol ${pc(v.filter(r=>r.esito==='gol').length,v.length)}, espulsione o rigore ${pc(v.filter(r=>/esp|rig/.test(r.esito)).length,v.length)}, persa ${pc(v.filter(r=>r.esito==='persa').length,v.length)})`; }).join('; ')||'nessuno'));
  const d=R.filter(r=>r.doppio); if(d.length)console.log(`  doppio centroboa in ${pc(d.length)} delle azioni per ${(somma(d,r=>r.doppio)/d.length).toFixed(1)} s: gol ${pc(d.filter(r=>r.esito==='gol').length,d.length)}, tiri da ${(somma(d.filter(r=>r.tiro),r=>r.tiro.d)/(d.filter(r=>r.tiro).length||1)).toFixed(1)} m, palla al secondo centroboa in ${pc(d.filter(r=>r.dentroTocca).length,d.length)}`); }
{ const v=R.flatMap(r=>r.spazi||[]).sort((a,b)=>a-b); if(v.length)console.log(`  chi riceve fuori ha il difensore a ${v[v.length>>1].toFixed(1)} m (mediana), a meno di 1 m ${pc(v.filter(x=>x<1).length,v.length)}, oltre 1,8 m ${pc(v.filter(x=>x>1.8).length,v.length)}`); }

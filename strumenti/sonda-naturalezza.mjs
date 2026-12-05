// Sonda della naturalezza del corpo (v1.09; consegna di Codex, punto 1 «movimenti e orientamento»; Ale nella v0.99: «evitare
// movimenti innaturali del corpo»). Partite computer contro computer ITA–HUN; per ogni giocatore di movimento in gioco vivo, a ogni
// fotogramma:
//  - GIRI DEL FRONTE: la direzione del gioco (p.fx, p.fz) gira più di 300°/s per almeno 0,1 s (in verticale un pallanuotista gira
//    prima la testa, poi spalle e bacino con la bicicletta);
//  - GIRI DELLE SPALLE: la linea delle spalle disegnate (ossa del modello) gira più di 300°/s per almeno 0,1 s;
//  - SFARFALLIO: tre cambi tra disteso (oriz > 0,7) e dritto (oriz < 0,3) entro 2 s;
//  - SCATTI DEL DISEGNO: in un fotogramma la testa disegnata si sposta più di 9 cm nel sistema del giocatore, l'asse testa-bacino
//    cambia inclinazione di più di 10° o la velocità della palla tenuta cambia di colpo, più di 10 cm per fotogramma da un fotogramma
//    all'altro (6 m/s in 1/60 s: la palla salta; la frusta del tiro accelera la mano al massimo di circa 3-6 cm per fotogramma);
//  - ZIG-ZAG: la direzione di nuoto si inverte (oltre 120°) e torna entro 0,6 s.
// Ogni evento porta il contesto (palla, gesto, assetto, scivolamento, marcatura del portatore, lotta, attacco o difesa, distanza
// dalla porta) e, per i giri, verso cosa si è girato il corpo (palla, direzione di nuoto, porta, mira del gesto, avversario vicino).
// Uso: node strumenti/sonda-naturalezza.mjs [--dist=dist] [--porta=4611] [--partite=2] [--paralleli=2] [--tempo=240] [--seme=401]
//      [--salva=eventi.json]
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4611), partite=+(arg('partite')||2), paralleli=+(arg('paralleli')||2);
const tempo=arg('tempo')||'240', salva=arg('salva'), seme0=+(arg('seme')||401);
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function partita(k){
  const pg=await browser.newPage({viewport:{width:844,height:390}});
  await pg.addInitScript(([seme,t])=>{
    let s=seme; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let q=Math.imul(s^s>>>15,1|s); q=q+Math.imul(q^q>>>7,61|q)^q; return ((q^q>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); }; window.__TEMPO=t;
  },[seme0+k*19,tempo]);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(()=>{
    const H=window.__pallanuoto, b=H.ball, g=H.game, uomoDi=H.v046.uomoDi;
    H.scegliSquadre('ITA','HUN'); H.imposta('len',window.__TEMPO); document.getElementById('goBtn').click();
    g.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{};
    const V=H.ball3d.position.constructor, st=new Map(), ev=[]; let tGioco=0, fot=0;
    const giro=a=>{ while(a>Math.PI) a-=2*Math.PI; while(a<-Math.PI) a+=2*Math.PI; return a; };
    const gradi=a=>a*180/Math.PI;
    const loc=(R,o,v)=>{ o.getWorldPosition(v); R.g.worldToLocal(v); return v; };
    const yawOssa=(O,v1,v2)=>{ O.bracD.getWorldPosition(v1); O.bracS.getWorldPosition(v2); return giro(Math.atan2(v1.z-v2.z,v1.x-v2.x)-Math.PI/2); };
    const ctx=p=>{
      const t=p.team, att=g.possTeam===t, alt=H.teams.find(x=>x!==t), h=b.holder;
      const sup=alt.players.some(q=>q.excluded)||t.players.some(q=>q.excluded);
      let od=99; for(const q of alt.players){ if(q.excluded||q.isGK) continue; od=Math.min(od,Math.hypot(q.x-p.x,q.z-p.z)); }
      const lotta=H.fight.active&&(H.fight.boa===p||H.fight.def===p);
      const marcaPortatore=!!h&&h.team!==t&&uomoDi(p)===h;
      return { sq:t.short, num:p.num, i:p.i, palla:h===p, gesto:p.act&&!p.act.done?p.act.kind:p.charging?'carica':null, oriz:+(p.oriz||0).toFixed(2),
        vel:+Math.hypot(p.vx,p.vz).toFixed(2), scivola:!!p.scivolaAI, att, sup, lotta, marcaPortatore, od:+od.toFixed(1),
        d:+Math.hypot(t.dir*12.5*(att?1:-1)-p.x,p.z).toFixed(1), x:+p.x.toFixed(1), z:+p.z.toFixed(1) };
    };
    // verso cosa punta il fronte alla fine del giro: il candidato più vicino entro 25°
    const verso=(p,ang)=>{
      const c=[];
      c.push(['palla',Math.atan2(b.z-p.z,b.x-p.x)]);
      if(Math.hypot(p.vx,p.vz)>0.3) c.push(['moto',Math.atan2(p.vz,p.vx)]);
      c.push(['porta',Math.atan2(-p.z,12.5*p.team.dir-p.x)]);
      if(p.act?.aim) c.push(['mira',Math.atan2(p.act.aim[1]-p.z,p.act.aim[0]-p.x)]);
      let o=null,od=99; for(const q of H.allPlayers){ if(q.team===p.team||q.excluded) continue; const d=Math.hypot(q.x-p.x,q.z-p.z); if(d<od){ od=d; o=q; } }
      if(o&&od<2.5) c.push(['avversario',Math.atan2(o.z-p.z,o.x-p.x)],['schiena all\'avversario',Math.atan2(p.z-o.z,p.x-o.x)]);
      let m='altro', md=25*Math.PI/180; for(const [n,a] of c){ const d=Math.abs(giro(a-ang)); if(d<md){ md=d; m=n; } }
      return m;
    };
    const giri=(s,chiave,ang,p,tipo)=>{
      const G=s[chiave]; const da=giro(ang-G.ang), vel=Math.abs(da)*60*180/Math.PI; G.ang=ang;
      if(vel>300){ G.dur+=1/60; G.angolo+=da; G.picco=Math.max(G.picco,vel); if(!G.inizio) G.inizio={ t:g.time, ...ctx(p) };
        if(G.dur>=0.1&&!G.segnato){ G.segnato=true; } }
      else if(G.dur>0){
        if(G.segnato) ev.push({ tipo, t:+G.inizio.t.toFixed(2), picco:Math.round(G.picco), angolo:Math.round(Math.abs(gradi(G.angolo))), dur:+G.dur.toFixed(2),
          verso:verso(p,tipo==='giro-fronte'?Math.atan2(p.fz,p.fx):ang), ...G.inizio, fine:{ gesto:p.act&&!p.act.done?p.act.kind:p.charging?'carica':null, oriz:+(p.oriz||0).toFixed(2), palla:b.holder===p } });
        G.dur=0; G.angolo=0; G.picco=0; G.segnato=false; G.inizio=null; }
    };
    const v1=new V(), v2=new V();
    for(let i=0;i<60*60*40&&g.state!=='over';i++){
      window.__passo(); fot++;
      if(H.replay?.statoReplay?.()?.fase||g.state!=='play') { st.clear(); continue; }
      tGioco+=1/60; const t0=g.time;
      for(const p of H.allPlayers){
        const R=p.mesh, C=R?.corpo;
        if(p.isGK||p.excluded||p.uscendo||!C||!R.g.visible){ st.delete(p); continue; }
        const O=C.ossa, sp=Math.hypot(p.vx,p.vz), ang=Math.atan2(p.fz,p.fx), dirv=sp>0.6?Math.atan2(p.vz,p.vx):null;
        const spalle=yawOssa(O,v1,v2);
        const testa=loc(R,O.testa,new V()), bacino=loc(R,O.bacino,new V());
        const asse=testa.clone().sub(bacino), incl=Math.acos(Math.max(-1,Math.min(1,asse.y/asse.length())))*180/Math.PI;
        const tiene=b.holder===p&&b.state==='held', palla=tiene?R.g.worldToLocal(H.ball3d.position.clone()):null;
        let s=st.get(p);
        if(!s||s.fot!==fot-1){ s={ fronte:{ang,dur:0,angolo:0,picco:0}, spalle:{ang:spalle,dur:0,angolo:0,picco:0}, storiaDir:[], ultimoStato:null, cambi:[], testa, incl, palla }; s.fot=fot; st.set(p,s); continue; }
        giri(s,'fronte',ang,p,'giro-fronte');
        giri(s,'spalle',spalle,p,'giro-spalle');
        // scatti del disegno
        const dT=testa.distanceTo(s.testa), dI=Math.abs(incl-s.incl), vP=palla&&s.palla?palla.clone().sub(s.palla):null, dB=vP&&s.vP?vP.distanceTo(s.vP):0;
        if(dT>0.09||dI>10||dB>0.1) ev.push({ tipo:'scatto', t:+t0.toFixed(2), dT:+dT.toFixed(3), dI:+dI.toFixed(1), dB:+dB.toFixed(3),
          parte:dB>0.1?'palla':dI>10?'inclinazione':'testa', fase:p.act&&!p.act.done?(p.act.t<p.act.wind?'carica':'frusta'):null, ...ctx(p) });
        s.testa=testa; s.incl=incl; s.palla=palla; s.vP=vP; s.fot=fot;
        // zig-zag della direzione di nuoto
        if(dirv!==null){
          s.storiaDir.push([t0,dirv]); while(s.storiaDir.length&&t0-s.storiaDir[0][0]>0.6) s.storiaDir.shift();
          const inv=(a,c)=>Math.abs(giro(a-c))>2.1;
          const h=s.storiaDir; if(h.length>6&&!(s.zzT>t0)){
            const primo=h[0][1], mezzo=h.find(e=>inv(e[1],primo));
            if(mezzo&&!inv(dirv,primo)&&h.indexOf(mezzo)<h.length-2){ ev.push({ tipo:'zigzag', t:+t0.toFixed(2), ...ctx(p) }); s.zzT=t0+1; } }
        } else s.storiaDir.length=0;
        // sfarfallio tra disteso e dritto
        const o=p.oriz||0, stato=o>0.7?'D':o<0.3?'V':null;
        if(stato&&stato!==s.ultimoStato){ if(s.ultimoStato) s.cambi.push(t0); s.ultimoStato=stato; while(s.cambi.length&&t0-s.cambi[0]>2) s.cambi.shift();
          if(s.cambi.length>=3&&!(s.sfT>t0)){ ev.push({ tipo:'sfarfallio', t:+t0.toFixed(2), ...ctx(p) }); s.sfT=t0+2; } }
      }
    }
    return { ev, minuti:tGioco/60 };
  });
  await pg.close(); for(const e of r.ev) e.partita=k; return r;
}
const tutti=[]; let minuti=0;
for(let k=0;k<partite;k+=paralleli){ const giro=[]; for(let j=k;j<Math.min(partite,k+paralleli);j++) giro.push(partita(j)); for(const r of await Promise.all(giro)){ tutti.push(...r.ev); minuti+=r.minuti; } }
await browser.close(); server.httpServer.close();
if(salva) fs.writeFileSync(salva,JSON.stringify({ev:tutti,minuti,partite,tempo,seme:seme0}));
console.log(`${partite} partite, ${minuti.toFixed(1)} minuti di gioco vivo (12 giocatori di movimento), semi ${seme0}+19k`);
const quota=(l,f)=>l.length?Math.round(100*l.filter(f).length/l.length)+'%':'-';
const mediana=(l,f)=>{ if(!l.length) return 0; const a=l.map(f).sort((x,y)=>x-y); return a[Math.floor(a.length/2)]; };
const alto=(l,f)=>{ if(!l.length) return 0; const a=l.map(f).sort((x,y)=>x-y); return a[Math.floor(a.length*0.9)]; };
for(const tipo of ['giro-fronte','giro-spalle','sfarfallio','scatto','zigzag']){
  const l=tutti.filter(e=>e.tipo===tipo);
  console.log(`\n${tipo.padEnd(12)} ${String(l.length).padStart(5)} (${(l.length/minuti).toFixed(2)} al minuto) · con la palla ${quota(l,e=>e.palla)} · durante un gesto ${quota(l,e=>e.gesto)}`+
    ` · dritti (oriz<0,3) ${quota(l,e=>e.oriz<0.3)} · scivolando ${quota(l,e=>e.scivola)} · sul portatore ${quota(l,e=>e.marcaPortatore)} · lotta ${quota(l,e=>e.lotta)}`+
    ` · in attacco ${quota(l,e=>e.att)} · entro 7 m ${quota(l,e=>e.d<7)} · avversario entro 1,5 m ${quota(l,e=>e.od<1.5)}`);
  if(tipo.startsWith('giro')){
    console.log(`   picco mediano ${mediana(l,e=>e.picco)}°/s (90%: ${alto(l,e=>e.picco)}) · angolo mediano ${mediana(l,e=>e.angolo)}° (90%: ${alto(l,e=>e.angolo)}) · durata mediana ${mediana(l,e=>e.dur)} s`);
    const per={}; for(const e of l) per[e.verso]=(per[e.verso]||0)+1;
    console.log('   verso: '+Object.entries(per).sort((a,c)=>c[1]-a[1]).map(([k,v])=>`${k} ${Math.round(100*v/l.length)}%`).join(' · '));
    const gesti={}; for(const e of l){ const k=e.gesto||e.fine?.gesto||(e.palla?'palla tenuta':'senza palla'); gesti[k]=(gesti[k]||0)+1; }
    console.log('   momento: '+Object.entries(gesti).sort((a,c)=>c[1]-a[1]).map(([k,v])=>`${k} ${Math.round(100*v/l.length)}%`).join(' · '));
  }
  if(tipo==='scatto'){ const per={}; for(const e of l) per[e.parte+(e.palla?' con palla':'')+(e.gesto?' · '+e.gesto:'')]=(per[e.parte+(e.palla?' con palla':'')+(e.gesto?' · '+e.gesto:'')]||0)+1;
    console.log('   '+Object.entries(per).sort((a,c)=>c[1]-a[1]).slice(0,10).map(([k,v])=>`${k} ${v}`).join(' · ')); }
}

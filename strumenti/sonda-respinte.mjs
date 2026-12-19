// Sonda (v1.34, sotto porta): che cosa succede dopo una respinta del portiere e quando il portiere esce. Partite computer contro
// computer (ITA–HUN, tempi da 8 minuti, semi 33, 40, ...):
// - respinte: chi prende per primo la palla (portiere che ha respinto, difensore, attaccante), dopo quanto, gol sulla respinta;
// - seconde conclusioni (tiro della stessa squadra entro 3 s da una sua respinta, senza che la difesa abbia preso palla): esito,
//   distanza;
// - tiri di chi è libero verso la porta entro 9 m (la stessa lettura dell'uscita, USCITA_PORTIERE): esito secondo quanto il
//   portiere è fuori dalla linea al rilascio; palombelle su questi tiri.
// Uso: node strumenti/sonda-respinte.mjs [--dist=dist] [--porta=4535] [--partite=8]
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4535), partite=+(arg('partite')||8);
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
  const r=await pg.evaluate(()=>{
    const H=window.__pallanuoto,B=H.ball,G=H.game;
    H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    G.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{}; H.senzaCorpi=true; H.senzaDisegno=true;
    const gx=t=>12.5*t.dir, porta=t=>H.teams.find(o=>o!==t).players[0];
    const respinte=[], tiri=[]; let frame=0, ultimoContatto=null, resp=null, tiro=null, eraTiro=false, voloPrima=0, liberoChi=null, liberoDa=0;
    const punteggio=()=>H.teams.map(t=>t.score).join('-');
    const chiudiTiro=esito=>{ if(tiro&&!tiro.esito){ tiro.esito=esito; } tiro=null; };
    while(G.state!=='over'&&frame<60*60*80){
      const prima=punteggio();
      window.__passo(); frame++;
      const dopo=punteggio();
      if(dopo!==prima){ if(tiro) chiudiTiro('gol'); if(resp&&!resp.chi){ resp.chi='gol'; resp.dt=G.time-resp.t; } }
      // da quanto chi ha la palla è libero verso la porta tra 2,3 e 9 m (lo spazio dell'uscita): il portiere ha avuto il tempo di uscire?
      if(B.state==='held'&&B.holder&&!B.holder.isGK){
        const h=B.holder, A=h.team, D=H.teams.find(o=>o!==A), ogx=gx(A), dx=ogx-h.x, dz=-h.z, dd=Math.hypot(dx,dz)||1, ux=dx/dd, uz=dz/dd;
        const lib=dd<9&&dd>2.3&&!D.players.some(q=>{ if(q.isGK||q.excluded) return false; const rx=q.x-h.x, rz=q.z-h.z, av=rx*ux+rz*uz;
          return av>-0.5&&av<dd&&Math.abs(rx*uz-rz*ux)<2; });
        if(!lib||liberoChi!==h){ liberoChi=lib?h:null; liberoDa=G.time; }
      } else if(B.state!=='flight'){ liberoChi=null; }
      // tiro nuovo: palla in volo da tiro con un nuovo tiratore o un nuovo lancio
      const ora=B.state==='flight'&&B.kind==='shot'&&B.daTiro&&B.shooter;
      if(ora&&(!eraTiro||B.flightT<voloPrima)){
        {
          if(tiro) chiudiTiro('fuori');
          const A=B.shooter.team, D=H.teams.find(o=>o!==A), gk=porta(A), ogx=gx(A), h=B.shooter;
          const seconda=!!resp&&resp.att===A&&G.time-resp.t<3&&resp.chi!=='difesa'&&resp.chi!=='portiere';
          // stessa lettura di liberoVersoPorta (ia.js, USCITA_PORTIERE: corridoio 2 m, 0,5 m indietro)
          const dx=ogx-h.x, dz=-h.z, dd=Math.hypot(dx,dz)||1, ux=dx/dd, uz=dz/dd;
          const libero=!D.players.some(q=>{ if(q.isGK||q.excluded) return false; const rx=q.x-h.x, rz=q.z-h.z, av=rx*ux+rz*uz;
            return av>-0.5&&av<dd&&Math.abs(rx*uz-rz*ux)<2; });
          // quanto il portiere è uscito verso il tiratore (proiezione sulla linea centro della porta-tiratore; al palo sta a 0,7 m)
          const fuori=-(gk.x-ogx)*ux-(gk.z)*uz;
          tiro={ t:G.time, seconda, rigore:!!B.rigore, d:B.distTiro, lob:!!B.lob, fuoriLinea:fuori, tenuta:G.time-(h.ricevutoT||0), liberoPer:liberoChi===h?G.time-liberoDa:0,
            spostato:Math.abs(gk.z-(B.gkZ0??gk.z)), libero, esito:null };
          tiri.push(tiro);
        }
      }
      eraTiro=!!ora; voloPrima=ora?B.flightT:0;
      // respinta: contatto nuovo con il portiere e palla che non è sua
      const c=B.contattoPortiere;
      if(c&&c!==ultimoContatto){
        ultimoContatto=c;
        if(tiro&&!tiro.esito) tiro.esito=B.holder&&B.holder.isGK?'presa':'respinta';
        if(!(B.holder&&B.holder.isGK)&&B.kind==='rebound'&&B.shooter){
          if(resp&&!resp.chi){ resp.chi='ritocco'; resp.dt=G.time-resp.t; }
          const A=B.shooter.team, D=H.teams.find(o=>o!==A), vicino=tm=>Math.min(...tm.players.filter(q=>!q.isGK&&!q.excluded).map(q=>Math.hypot(q.x-B.x,q.z-B.z)));
          resp={ t:G.time, att:A, chi:null, dt:null, x:B.x, z:B.z, parte:c.parte, att1:vicino(A), dif1:vicino(D) };
          respinte.push(resp);
        }
      }
      if(resp&&!resp.chi){
        if(B.state==='held'&&B.holder){ const h=B.holder; resp.chi=h.team===resp.att?'attacco':h.isGK?'portiere':'difesa'; resp.dt=G.time-resp.t; }
        else if(G.state!=='play'){ resp.chi='fermo'; resp.dt=G.time-resp.t; }
        else if(G.time-resp.t>6){ resp.chi='vagante'; resp.dt=6; }
      }
      if(tiro&&!tiro.esito&&(B.state==='held'||G.state!=='play')&&G.time-tiro.t>0.05) chiudiTiro(B.holder?.isGK?'presa':'fuori');
    }
    return { respinte:respinte.map(({att,...x})=>x), tiri };
  });
  await pg.close(); return r;
}
const tutti=await Promise.all(Array.from({length:partite},(_,k)=>partita(k)));
await browser.close(); await server.httpServer.close();
const R=tutti.flatMap(x=>x.respinte), T=tutti.flatMap(x=>x.tiri);
const pc=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—', media=a=>a.length?(a.reduce((s,x)=>s+x,0)/a.length):NaN;
const conta=(arr,f)=>{ const m={}; for(const x of arr){ const k=f(x); m[k]=(m[k]||0)+1; } return m; };
console.log(`respinte ${R.length} in ${partite} partite (${(R.length/partite).toFixed(1)} a partita)`);
const chi=conta(R,x=>x.chi); console.log('  prima palla dopo la respinta:',Object.entries(chi).map(([k,v])=>`${k} ${v} (${pc(v,R.length)})`).join(' · '));
for(const k of ['portiere','difesa','attacco']){ const a=R.filter(x=>x.chi===k).map(x=>x.dt); if(a.length) console.log(`  ${k}: dopo ${media(a).toFixed(2)} s in media`); }
console.log(`  al momento della respinta: attaccante più vicino alla palla ${media(R.map(x=>x.att1)).toFixed(1)} m, difensore ${media(R.map(x=>x.dif1)).toFixed(1)} m; attaccante entro 2 m ${pc(R.filter(x=>x.att1<2).length,R.length)}`);
console.log('  parte del portiere che respinge:',Object.entries(conta(R,x=>x.parte)).map(([k,v])=>`${k} ${v}`).join(' · '));
const S=T.filter(x=>x.seconda), P=T.filter(x=>!x.seconda);
const esiti=a=>Object.entries(conta(a,x=>x.esito||'?')).map(([k,v])=>`${k} ${v} (${pc(v,a.length)})`).join(' · ');
console.log(`tiri ${T.length}; seconde conclusioni (entro 3 s da una respinta della stessa squadra) ${S.length}`);
console.log('  seconde:',esiti(S),`· distanza ${media(S.map(x=>x.d)).toFixed(1)} m`);
console.log('  altri tiri:',esiti(P));
const L=T.filter(x=>x.libero&&x.d<9&&!x.seconda&&!x.rigore), RG=T.filter(x=>x.rigore);
console.log(`rigori ${RG.length}: ${esiti(RG)}`);
console.log(`tiri di chi è libero verso la porta entro 9 m (rigori esclusi): ${L.length}`);
for(const [tipo,g] of [['libero da meno di 1 s (ricezione e tiro, o tiro da sotto i 2,3 m)',x=>x.liberoPer<1],['libero da 1 s o più tra 2,3 e 9 m (il portiere ha avuto il tempo di uscire)',x=>x.liberoPer>=1]]){
  const LL=L.filter(g); console.log(` ${tipo}: ${LL.length}, distanza ${media(LL.map(x=>x.d)).toFixed(1)} m, portiere uscito in media ${media(LL.map(x=>x.fuoriLinea)).toFixed(2)} m`);
  for(const [nome,f] of [['portiere fino a 1 m',x=>x.fuoriLinea<1],['portiere fuori 1-1,8 m',x=>x.fuoriLinea>=1&&x.fuoriLinea<1.8],['portiere fuori 1,8 m o più',x=>x.fuoriLinea>=1.8]]){
    const a=LL.filter(f); console.log(`  ${nome}: ${a.length} · ${esiti(a)} · palombelle ${a.filter(x=>x.lob).length} (gol ${a.filter(x=>x.lob&&x.esito==='gol').length})`);
  }
}

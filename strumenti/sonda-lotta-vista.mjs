// Sonda della lotta al centro DISEGNATA (v1.19, Ale: «sono molto scattose e non si vede una vera e propria lotta, ma al massimo è il
// difensore che sta davanti alla boa o dietro ma sono praticamente immobili»). Partite computer contro computer ITA–HUN; a ogni
// fotogramma di gioco vivo con la lotta attiva (fight.active), per il centroboa e il suo marcatore, dalle ossa del modello disegnato:
//  - SCATTI: in un fotogramma la mano disegnata si sposta più di 6 cm (3,6 m/s), la testa più di 4 cm, o la velocità del corpo nel gioco
//    cambia più di 4 cm per fotogramma da un fotogramma all'altro (accelerazione di 14 m/s²: un nuotatore fermo arriva a circa 3);
//    al minuto di lotta;
//  - MOVIMENTO: quanto si muovono in un secondo mani, testa e corpo (escursione media, cm), rispetto al proprio corpo e nel campo;
//  - CONTATTO: distanza della mano più vicina del difensore dal busto del centroboa (tra collo e bacino disegnati) e dei due colli;
//    quota del tempo con un polso entro 25 cm dall'asse del busto dell'altro (il palmo è sul suo corpo: trattiene o spinge); a parte
//    la lotta da fermi (i due a meno di 1,1 m e quasi in verticale, assetto sotto 0,35).
// Il confronto è con i giocatori di movimento fermi vicino a un avversario fuori dalla lotta (stesso calcolo).
// Uso: node strumenti/sonda-lotta-vista.mjs [--dist=dist] [--porta=4621] [--partite=2] [--tempo=240] [--seme=401] [--salva=lotta.json] [--da=lotta.json]
import { chromium } from 'playwright';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4621), partite=+(arg('partite')||2);
const tempo=arg('tempo')||'240', salva=arg('salva'), seme0=+(arg('seme')||401);
// --da=lotta.json: riassume righe già salvate con --salva, senza giocare
const da=arg('da');
const server=da?null:await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=da?null:await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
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
    const H=window.__pallanuoto, b=H.ball, g=H.game, F=H.fight;
    H.scegliSquadre('ITA','HUN'); H.imposta('len',window.__TEMPO); document.getElementById('goBtn').click();
    g.autoplay=true; for(const t of H.teams) t.human=false; H.renderer.render=()=>{};
    const V=H.ball3d.position.constructor, st=new Map(), righe=[];
    const PARTI=['manoD','manoS','testa','collo','bacino'];
    const leggi=p=>{ const R=p.mesh,O=R.corpo.ossa,o={};
      for(const n of PARTI){ const w=new V(); O[n].getWorldPosition(w); const l=w.clone(); R.g.worldToLocal(l); o[n]={w,l}; } return o; };
    // distanza di un punto dal segmento collo-bacino (il busto)
    const dalBusto=(P,A,B)=>{ const ab=B.clone().sub(A), t=Math.max(0,Math.min(1,P.clone().sub(A).dot(ab)/(ab.lengthSq()||1))); return P.distanceTo(A.clone().addScaledVector(ab,t)); };
    for(let i=0;i<60*60*40&&g.state!=='over';i++){
      window.__passo();
      if(H.replay?.statoReplay?.()?.fase||g.state!=='play'){ st.clear(); continue; }
      const coppia=F.active&&F.boa&&F.def?[F.boa,F.def]:[];
      // confronto: giocatori di movimento quasi fermi a meno di 1,5 m da un avversario, fuori dalla lotta
      const altri=[];
      for(const p of H.allPlayers){ if(p.isGK||p.excluded||p.uscendo||coppia.includes(p)||!p.mesh?.corpo||Math.hypot(p.vx,p.vz)>0.6) continue;
        if(H.allPlayers.some(q=>q.team!==p.team&&!q.isGK&&!q.excluded&&Math.hypot(q.x-p.x,q.z-p.z)<1.5)) altri.push(p); }
      const vivi=new Set();
      for(const [ruolo,p,o] of [['boa',coppia[0],coppia[1]],['marcatore',coppia[1],coppia[0]],...altri.map(p=>['altro',p,null])]){
        if(!p?.mesh?.corpo) continue; vivi.add(p);
        const L=leggi(p), s=st.get(p)||{n:0,fin:[]}, gesto=!!(p.act&&!p.act.done)||!!p.charging;
        const riga={ruolo,gesto,palla:b.holder===p};
        if(s.L&&s.ruolo===ruolo){
          riga.mano=Math.max(L.manoD.w.distanceTo(s.L.manoD.w),L.manoS.w.distanceTo(s.L.manoS.w));
          riga.testa=L.testa.w.distanceTo(s.L.testa.w);
          if(s.v) riga.acc=Math.hypot(p.x-s.x-s.v[0],p.z-s.z-s.v[1]);
          s.v=[p.x-s.x,p.z-s.z];
        } else s.v=null;
        s.L=L; s.x=p.x; s.z=p.z; s.ruolo=ruolo;
        // finestra di un secondo: escursione di mani e testa rispetto al proprio corpo, e del corpo nel campo
        s.fin.push({mD:L.manoD.l.clone(),mS:L.manoS.l.clone(),t:L.testa.l.clone(),x:p.x,z:p.z}); if(s.fin.length>60) s.fin.shift();
        if(s.fin.length===60&&++s.n%30===0){
          const escursione=f=>{ let mx=0; const a=s.fin.map(f); for(const q of a) for(const w of a) mx=Math.max(mx,q.distanceTo(w)); return mx; };
          riga.finestra={ mani:(escursione(q=>q.mD)+escursione(q=>q.mS))/2, testa:escursione(q=>q.t),
            corpo:Math.max(...s.fin.map(q=>Math.hypot(q.x-s.fin[0].x,q.z-s.fin[0].z))) };
        }
        if(o?.mesh?.corpo){ const Lo=leggi(o);
          riga.manoBusto=Math.min(dalBusto(L.manoD.w,Lo.collo.w,Lo.bacino.w),dalBusto(L.manoS.w,Lo.collo.w,Lo.bacino.w));
          riga.colli=L.collo.w.distanceTo(Lo.collo.w);
          const dx=o.x-p.x,dz=o.z-p.z,l=Math.hypot(dx,dz)||1; riga.davanti=(dx*p.fx+dz*p.fz)/l;      // l'avversario è davanti (1) o dietro (−1)
          riga.dg=l; riga.or=Math.max(p.oriz||0,o.oriz||0);
          riga.ferma=l<1.1&&riga.or<0.35;      // lotta da fermi: vicini e quasi in verticale
        }
        st.set(p,s); righe.push(riga);
      }
      for(const p of [...st.keys()]) if(!vivi.has(p)) st.delete(p);
    }
    return righe;
  });
  await pg.close(); return r;
}
const tutte=da?JSON.parse(fs.readFileSync(da,'utf8')):[];
if(!da){
  for(let k=0;k<partite;k++){ const r=await partita(k); for(const x of r) tutte.push(x); console.error(`partita ${k+1}: ${r.length} righe`); }
  await browser.close(); await server.close();
}
const media=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0, massimo=a=>a.reduce((x,y)=>Math.max(x,y),0), cm=x=>(100*x).toFixed(1), pc=(a,b)=>b?Math.round(100*a/b)+'%':'-';
for(const ruolo of ['boa','marcatore','altro']){
  const q=tutte.filter(x=>x.ruolo===ruolo), minuti=q.length/3600, f=q.filter(x=>x.finestra).map(x=>x.finestra), calmi=q.filter(x=>!x.gesto);
  console.log(`== ${ruolo}: ${minuti.toFixed(1)} minuti`);
  console.log(`  scatti al minuto (fuori dai gesti): mano >6 cm ${(calmi.filter(x=>x.mano>0.06).length/minuti).toFixed(1)}, testa >4 cm ${(calmi.filter(x=>x.testa>0.04).length/minuti).toFixed(1)}, corpo che cambia velocità >4 cm ${(calmi.filter(x=>x.acc>0.04).length/minuti).toFixed(1)}`);
  console.log(`  passo massimo in un fotogramma: mano ${cm(massimo(calmi.map(x=>x.mano||0)))} cm, testa ${cm(massimo(calmi.map(x=>x.testa||0)))} cm; cambio di velocità del corpo ${cm(massimo(calmi.map(x=>x.acc||0)))} cm`);
  console.log(`  in un secondo si muovono (media): mani ${cm(media(f.map(x=>x.mani)))} cm, testa ${cm(media(f.map(x=>x.testa)))} cm sul corpo; corpo nel campo ${cm(media(f.map(x=>x.corpo)))} cm`);
  for(const [titolo,c] of [['tutta la lotta',q.filter(x=>x.manoBusto!=null)],['lotta da fermi',q.filter(x=>x.manoBusto!=null&&x.ferma)]]){
    if(!c.length) continue;
    const quota=(f,a,b)=>pc(c.filter(x=>x[f]!=null&&x[f]>=a&&x[f]<b).length,c.length);
    console.log(`  ${titolo}: ${(c.length/3600).toFixed(1)} minuti`+(c[0].dg!=null?`; distanza di gioco <0,9 m ${quota('dg',0,0.9)}, 0,9-1,2 ${quota('dg',0.9,1.2)}, oltre ${quota('dg',1.2,9)}; assetto <0,35 ${quota('or',0,0.35)}, 0,35-0,75 ${quota('or',0.35,0.75)}, oltre ${quota('or',0.75,9)}`:''));
    for(const [nome,z] of [['avversario dietro',c.filter(x=>x.davanti<-0.3)],['di fianco',c.filter(x=>Math.abs(x.davanti)<=0.3)],['avversario davanti',c.filter(x=>x.davanti>0.3)]]) if(z.length)
      console.log(`    ${nome} (${pc(z.length,c.length)}): polso più vicino al busto dell'altro ${cm(media(z.map(x=>x.manoBusto)))} cm, mano sul corpo (≤25 cm) ${pc(z.filter(x=>x.manoBusto<=0.25).length,z.length)}, colli a ${cm(media(z.map(x=>x.colli)))} cm (sotto 35 cm: ${pc(z.filter(x=>x.colli<0.35).length,z.length)})`);
  }
}
if(salva){ fs.writeFileSync(salva,JSON.stringify(tutte)); console.log('salvato',salva); }

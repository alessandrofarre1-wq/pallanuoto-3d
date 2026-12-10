// Sonda (v1.19, punto 09 della consegna: «rendere selezionabile la boa sul touch evitando che la mira scelga l'ala lontana sulla
// stessa direttrice»): in partite vere computer contro computer, a intervalli, quando l'Italia ha la palla sul perimetro in attacco
// schierato, punta la levetta sullo schermo verso ogni compagno (con un errore da -15° a +15°) e conta chi sceglie humanPassTarget
// con la camera vera. Riporta per la boa e per gli altri: quante volte si serve chi è puntato e chi riceve al suo posto.
// Uso: node strumenti/sonda-mira-boa.mjs [--dist=dist] [--porta=4483] [--secondi=480] [--partite=2] [--seme=7]
import { chromium } from 'playwright';
import { preview } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=k=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3);
const dist=arg('dist')||'dist', porta=+(arg('porta')||4483), secondi=+(arg('secondi')||480), partite=+(arg('partite')||2), seme=+(arg('seme')||7);
// --varianti=10/8,14/10: coni del compagno vicino da provare sulle stesse scene (gradi del cono / scarto ammesso), oltre ai valori del gioco;
// con la «b» davanti (b10/8) il cono del solo centroboa in parità (conoBoa, scartoBoa, v1.19)
const varianti=(arg('varianti')||'').split(',').filter(Boolean).map(x=>{const boa=x.startsWith('b'),[c,s]=x.replace(/^b/,'').split('/').map(Number);
  return boa?{nome:x,conoBoa:c*Math.PI/180,scartoBoa:s*Math.PI/180}:{nome:x,conoVicino:c*Math.PI/180,scartoVicino:s*Math.PI/180};});
const server=await preview({root,logLevel:'warn',build:{outDir:dist},preview:{port:porta,host:'127.0.0.1',strictPort:true}});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const tutti=[];
for(let k=0;k<partite;k++){
  const pg=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1.5});
  await pg.addInitScript(s0=>{
    let s=s0; window.__rnd=()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
    let now=0; performance.now=()=>now; window.requestAnimationFrame=cb=>{ window.__raf=cb; return 1; };
    window.__passo=()=>{ now+=1000/60; window.__raf(now); };
  },seme+k*101);
  await pg.goto(server.resolvedUrls.local[0]);
  await pg.waitForFunction('window.__pallanuoto && window.__raf && window.__pallanuoto.modelloPronto',null,{timeout:120000,polling:100});
  const r=await pg.evaluate(({secondi,varianti})=>{
    const H=window.__pallanuoto; H.scegliSquadre('ITA','HUN'); H.imposta('len','480'); document.getElementById('goBtn').click();
    H.game.autoplay=true; for(const t of H.teams) t.human=false;
    H.renderer.render=()=>{};
    const B=H.ball,T=H.teams[0],P=H.prova,out=[];let ultimo=-9;
    const gx=t=>t.dir>0?12.5:-12.5;
    for(let k=0;k<60*secondi;k++){
      window.__passo();
      const G=H.game,h=B.holder;
      if(G.state!=='play'||B.state!=='held'||!h||h.team!==T||h.isGK||G.time-ultimo<1.5) continue;
      const boa=P.centroAttacco(T); if(!boa||boa===h||boa.excluded) continue;
      const dh=Math.hypot(gx(T)-h.x,h.z), db=Math.hypot(gx(T)-boa.x,boa.z);
      if(dh>10||db>5.5||P.inSuperiorita?.(T)) continue;
      ultimo=G.time;
      const camera=H.camera,e=camera.matrixWorld.elements,L=Math.hypot(e[0],e[2])||1,rx=e[0]/L,rz=e[2]/L;
      const proietta=q=>H.ball3d.position.clone().set(q.x,.2,q.z).project(camera),a=proietta(h);
      const cand=T.players.filter(q=>q!==h&&!q.isGK&&!q.excluded&&!q.uscendo).map(m=>{
        const b=proietta(m),sx=(b.x-a.x)*innerWidth,sz=(a.y-b.y)*innerHeight; return {m,angolo:Math.atan2(sz,sx),d:Math.hypot(m.x-h.x,m.z-h.z)};
      });
      const posto=z=>Math.abs(z)<2.5?'centro':'lato';
      for(const c of cand){
        // compagno quasi in fila sullo schermo (entro 15°) e più lontano: è l'ala che rubava il passaggio alla boa
        const differenza=(x,y)=>Math.abs(Math.atan2(Math.sin(x-y),Math.cos(x-y)));
        const dietro=cand.filter(q=>q!==c&&q.d>c.d&&differenza(q.angolo,c.angolo)<15*Math.PI/180);
        for(const errore of [-15,-10,-5,0,5,10,15]){
          const ang=c.angolo+errore*Math.PI/180,sx=Math.cos(ang),sz=Math.sin(ang);
          const ix=sx*rx-sz*rz,iz=sx*rz+sz*rx, M=P.MIRA_PASSAGGIO, base={conoVicino:M.conoVicino,scartoVicino:M.scartoVicino,conoBoa:M.conoBoa,scartoBoa:M.scartoBoa};
          for(const v of [{nome:'gioco'},...varianti]){
            const {nome,...valori}=v; Object.assign(M,valori); void nome;
            const s=P.humanPassTarget(h,ix,iz,{camera}); Object.assign(M,base);
            out.push({variante:v.nome,boa:c.m===boa,errore,giusto:s===c.m,dietro:dietro.length>0,rubato:!!s&&dietro.some(q=>q.m===s),da:posto(h.z)+(dh>7?'-fuori':''),dh,d:c.d,
              spazio:Math.min(99,...cand.filter(q=>q!==c).map(q=>differenza(q.angolo,c.angolo)*180/Math.PI))});
          }
        }
      }
    }
    return out;
  },{secondi,varianti});
  tutti.push(...r); await pg.close();
}
await browser.close(); await server.close();
const pc=(a,b)=>b?Math.round(100*a/b)+'%':'-';
const riga=(nome,q)=>console.log(`${nome}: ${q.length} puntamenti, giusti ${pc(q.filter(x=>x.giusto).length,q.length)}; con un compagno dietro in fila ${q.filter(x=>x.dietro).length}, rubati da lui ${pc(q.filter(x=>x.rubato).length,q.filter(x=>x.dietro).length)}`);
for(const v of ['gioco',...varianti.map(x=>x.nome)]){
  console.log(`== coni ${v==='gioco'?'del gioco':v+' gradi'}`);
  for(const boa of [true,false]){
    const q=tutti.filter(x=>x.variante===v&&x.boa===boa); riga(boa?'BOA':'altri',q);
    for(const e of [0,5,10,15]) riga(`  errore ±${e}°`,q.filter(x=>Math.abs(x.errore)===e));
    if(v==='gioco') for(const da of ['lato','centro','lato-fuori','centro-fuori']) { const z=q.filter(x=>x.da===da); if(z.length) riga(`  da ${da}`,z); }
  }
  const lontani=tutti.filter(x=>x.variante===v&&!x.boa&&x.spazio<22&&Math.abs(x.errore)<=5);
  riga('  compagno puntato vicino ad altri (meno di 22°), errore fino a 5°',lontani);
}
const salva=arg('salva'); if(salva){ (await import('node:fs')).writeFileSync(salva,JSON.stringify(tutti)); console.log('salvato',salva); }

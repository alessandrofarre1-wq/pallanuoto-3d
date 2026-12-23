// Training center (v1.71): gioca le sei sfide da sole, per tarare tempi, posti e stelle (ALLENAMENTO in taratura.js, SFIDE in allenamento.js).
// Uomo in più, Controfuga e Ultimo attacco: li gioca il computer al posto del giocatore. Rigori, In porta, Finta e tiro: dita finte sui
// tasti veri, con tre mani: «prima volta» (tempi a caso), «discreta», «pratica».
// Uso: node strumenti/sonda-sfide.mjs [--sfide=rigori,uomo] [--volte=8] [--squadra=ITA] [--seme=23]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const arg=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
const volte=+arg('volte',8), squadra=arg('squadra','ITA'), seme=+arg('seme',23);
const quali=arg('sfide','rigori,porta,finta,uomo,controfuga,ultimo').split(',');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errori=[];
const lavori=quali.flatMap(id=>(['rigori','porta','finta'].includes(id)?[0,1,2]:id==='controfuga'?[null,0,1]:[null]).map(mano=>({id,mano})));
const righe=[];
async function lavora(){
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(180000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(s=>{
    let seed=s,bot=s*7+1;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__caso=()=>{bot=(Math.imul(bot,1664525)+1013904223)>>>0;return(bot+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};
  },seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.evaluate(q=>{ const H=window.__pallanuoto;H.senzaDisegno=true;H.senzaCorpi=true;H.renderer.render=()=>{};H.scegliSquadre(q,'HUN'); },squadra);
  while(lavori.length){
    const L=lavori.shift(); const t=Date.now();
    const r=await page.evaluate(async({id,mano,volte})=>{
      const H=window.__pallanuoto,G=H.game,c=window.__caso,prove=[],motivi={};
      const tasto=(code,giu)=>window.dispatchEvent(new KeyboardEvent(giu?'keydown':'keyup',{code,key:code,bubbles:true}));
      const giu=new Set(),tieni=(code,si)=>{ if(si===giu.has(code)) return; si?giu.add(code):giu.delete(code); tasto(code,si); };
      const gauss=()=>c()+c()+c()-1.5;
      for(let n=0;n<volte;n++){
        document.querySelector('[data-va="allenamento"]').click();G.autoplay=mano===null;document.querySelector(`.sf-sfida[data-sfida="${id}"]`).click();
        let P=null,chi=null,passi=0,esiti=0;
        while(G.sfida&&G.sfida.fase!=='finita'&&passi++<60*60*6){
          window.__passo();
          const S=G.sfida; if(!S) break;
          if(S.esiti.length>esiti){ esiti=S.esiti.length; const m=S.ultimoMotivo||''; motivi[m]=(motivi[m]||0)+1; }
          if(mano===null) continue;
          const ora=passi/60*1.1;      // la serie dei rigori non fa avanzare game.time
          const A=G.arcade,chiave=['finta','controfuga'].includes(id)?S.tentativo:G.rigoriFinali?.tiro;
          if(chiave!==chi){ chi=chiave; P=null; for(const k of [...giu]) tieni(k,false); }
          if(id==='finta'){
            if(S.fase!=='gioco'){ for(const k of [...giu]) tieni(k,false); P=null; continue; }
            const s=H.ball.holder; if(!s||s.team!==H.teams[0]) { tieni('KeyK',false); continue; }
            // prima volta: tiro diretto; discreta: tiene TIRO e rilascia quando capita; pratica: rilascia appena il portiere abbocca, dall'altra parte
            P||={inizio:G.time+.2+c()*.5,tieni:mano===0?.1+c()*.5:.9+c()*1.6,lato:c()<.5?-1:1};
            const gk=H.teams[1].players[0],abbocca=(gk.abboccaT||0)>=S.t0;
            tieni(P.lato<0?'ArrowUp':'ArrowDown',mano>0&&G.time>P.inizio);
            tieni('KeyK',G.time>P.inizio&&(mano===2?!(abbocca&&G.time-gk.abboccaT>.05)&&G.time<P.inizio+4:G.time<P.inizio+P.tieni));
          }else if(id==='controfuga'){
            // prima volta: nuota dritto e tira dai 6-7 metri; discreta: attira il difensore, passa a chi è libero e tira da vicino
            const s=H.ball.holder,[t,o]=H.teams,via=()=>{ for(const k of [...giu]) tieni(k,false); };
            if(S.fase!=='gioco'||s?.team!==t){ via(); P=null; continue; }
            if(P?.s!==s) { via(); P={s,da:G.time,tiro:mano?4.6+c()*1.2:5.5+c()*1.5}; }
            const gx=t.dir*12.5,d=Math.hypot(gx-s.x,s.z),campo=o.players.filter(p=>!p.isGK&&!p.excluded),verso=(x,z)=>{ const n=Math.hypot(x,z)||1; x/=n;z/=n;
              tieni('ArrowRight',x>.38);tieni('ArrowLeft',x<-.38);tieni('ArrowDown',z>.38);tieni('ArrowUp',z<-.38); };
            const libero=(p,r)=>campo.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>r),m=t.players.filter(p=>p!==s&&!p.isGK&&(gx-p.x)*t.dir<(gx-s.x)*t.dir+1.5&&(gx-p.x)*t.dir>2&&libero(p,2.2)).sort((a,b)=>Math.abs(a.z)-Math.abs(b.z))[0];
            const chiuso=campo.some(q=>(q.x-s.x)*t.dir>-.3&&Math.hypot(q.x-s.x,q.z-s.z)<2.4);
            if(P.k){ tieni('KeyK',G.time<P.k); if(G.time>P.k+.4) P.k=0; continue; }
            if(P.d){ tieni('KeyD',G.time<P.d); if(G.time>P.d+.5) P.d=0; continue; }
            if(mano&&m&&chiuso&&G.time-P.da>.5){ verso(m.x-s.x,m.z-s.z); P.d=G.time+.08; tieni('KeyD',true); continue; }
            if(d<P.tiro||mano&&G.time-S.t0>9){ verso(0,s.z>0?-1:1); P.k=G.time+(mano?.35:.15); tieni('KeyK',true); continue; }
            verso(gx-s.x,-s.z*.5); tieni('KeyS',Math.floor(G.time*8)%2===0);
          }else if(A?.fase==='mira'){
            const err=[.32,.14,.06][mano], [zx,yx]=[A.mira.z,A.mira.y];
            P||={z:(c()<.5?-1:1)*[.6,1.05,1.2][mano]+gauss()*err*.5,y:(c()<.5?[.35,.24,.2]:[.55,.66,.74])[mano],inizio:ora+.4+c()*.5,tieni:.9+gauss()*err*1.3,ritardo:.02+gauss()*err*.9};
            if(id==='rigori'){
              const d=A.s.team.dir,ex=(P.z-zx)*d,ey=yx-P.y;
              tieni('ArrowRight',ex>.06);tieni('ArrowLeft',ex<-.06);tieni('ArrowUp',ey<-.04);tieni('ArrowDown',ey>.04);
              tieni('KeyK',ora>P.inizio&&ora<P.inizio+P.tieni);
            }else{
              // in porta: sceglie un angolo (chi ha pratica guarda il braccio e azzecca più spesso il lato) e si tuffa intorno al rilascio
              const vero=A.tiratore.bersaglio; P.giusto??=c()<[.5,.55,.65][mano];
              const z=P.giusto?Math.sign(vero.z)*1.05:-Math.sign(vero.z)*1.05,d=A.s.team.dir,ex=(z-zx)*d,ey=yx-P.y;
              tieni('ArrowRight',ex>.06);tieni('ArrowLeft',ex<-.06);tieni('ArrowUp',ey<-.04);tieni('ArrowDown',ey>.04);
              if(A.s.charging&&P.via===undefined) P.via=ora+A.tiratore.durata+P.ritardo;
              tieni('KeyK',P.via!==undefined&&ora>P.via&&ora<P.via+.1);
            }
          }else for(const k of [...giu]) tieni(k,false);
        }
        for(const k of [...giu]) tieni(k,false);
        prove.push({punti:G.sfida?.punti??null,secondi:Math.round(passi/60),esiti:(G.sfida?.esiti||[]).join('')});
        G.autoplay=false; document.getElementById('altreSfide').click(); await new Promise(r=>setTimeout(r,0));
      }
      return {prove,motivi};
    },{...L,volte});
    const p=r.prove.map(x=>x.punti),ord=[...p].sort((a,b)=>a-b);
    righe.push({...L,testo:`${L.id.padEnd(11)}${(L.mano===null?'computer':['prima volta','discreta','pratica'][L.mano]).padEnd(13)}media ${(p.reduce((a,b)=>a+b,0)/p.length).toFixed(1).padStart(4)}  da ${ord[0]} a ${ord.at(-1)}  [${p.join(' ')}]  ${Math.round(r.prove.reduce((a,x)=>a+x.secondi,0)/volte)} s a prova  ${JSON.stringify(r.motivi)}  (${((Date.now()-t)/1000).toFixed(0)} s)`});
    console.log(righe.at(-1).testo);
  }
}
await Promise.all([lavora(),lavora(),lavora()]);
await browser.close();await server.close();
if(errori.length){ console.log('ERRORI',[...new Set(errori)]);process.exitCode=1; }

// v2.46 (Ale 28/12: «quella giravolta che viene fatta per non perdere la marcatura non mi convince molto […] sugli altri giocatori in difesa non la vedo una soluzione efficace e
// bella da vedere»). In una partita vera fra computer: chi difende vicino al suo uomo non gli dà le spalle da fermo e non fa più giri interi su se stesso. Il confronto è con il fronte
// del gioco, che il disegno prima seguiva tale e quale (GIRO_MARCA e fronteMarca in grafica/pose.js). Solo disegno: il fronte del gioco non cambia. Uso: npm run senza-giravolte
import assert from 'node:assert/strict';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),FOTOGRAMMI=5400,FINESTRA=100;      // 90 secondi di partita; un giro intero conta se sta in 1,7 s
const server=await createServer({root,logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const errori=[];
const partita=async seme=>{
  const page=await browser.newPage({viewport:{width:160,height:90}});page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(seme=>{ let seed=seme;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; },seme);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async ({FOTOGRAMMI,FINESTRA})=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),En=await import('/src/entrate.js'),Ce=await import('/src/centroboa.js'),{GIRO_MARCA:M}=await import('/src/grafica/pose.js');
    const G=H.game,V3=H.camera.position.constructor,a=new V3(),b=new V3(),w=x=>Math.atan2(Math.sin(x),Math.cos(x)),gradi=57.3;H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const st=new Map(),out={vicino:0,spalle:0,spalleGioco:0,giri:0,giriGioco:0,secondi:0,dorso:0,altri:0,scatto:0,strappi:0};
    for(let i=0;i<FOTOGRAMMI;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'||!G.possTeam){st.clear();continue;}out.secondi+=1/60;const boa=En.centroAttacco(G.possTeam),suo=boa&&Ce.difensoreCentro(boa);
      for(const p of St.other(G.possTeam).players){
        if(p.isGK||p.excluded||p.uscendo){st.delete(p);continue;}
        const O=p.mesh.corpo.ossa,s=p.mesh.corpo.pallaVideo;O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b).sub(a);
        const petto=Math.atan2(b.x,-b.z),gioco=Math.atan2(p.fz,p.fx);let q=st.get(p);if(q&&i-q.i>1)q=null;if(!q){st.set(p,{i,petto,gioco,somma:[],sommaGioco:[],ult:-999,ultGioco:-999});continue;}q.i=i;      // chi torna in difesa dopo aver attaccato riparte da capo
        if(s.ritorno>=0){out.dorso++;if(p!==suo)out.altri++;st.delete(p);continue;}
        const d=w(petto-q.petto);out.scatto=Math.max(out.scatto,Math.abs(d)*gradi);if(Math.abs(d)*gradi>21)out.strappi++;q.somma.push(d);q.sommaGioco.push(w(gioco-q.gioco));q.petto=petto;q.gioco=gioco;
        for(const [k,u,n] of [['somma','ult','giri'],['sommaGioco','ultGioco','giriGioco']]){if(q[k].length>FINESTRA)q[k].shift();if(q[k].length===FINESTRA&&i-q[u]>FINESTRA&&Math.abs(q[k].reduce((x,y)=>x+y,0))*gradi>300){out[n]++;q[u]=i;}}
        const o=s.uomo;if(o&&(p.oriz||0)<.4&&Math.hypot(o.x-p.x,o.z-p.z)<M.vicino){const uomo=Math.atan2(o.z-p.z,o.x-p.x);out.vicino++;if(Math.abs(w(petto-uomo))>2.1)out.spalle++;if(Math.abs(w(gioco-uomo))>2.1)out.spalleGioco++;}
      }
    }
    return out;
  },{FOTOGRAMMI,FINESTRA});
  await page.close();return r;
};
let r;try{ r=await Promise.all([21,77].map(partita)); }finally{ await browser.close();await server.close(); }
assert.deepEqual(errori,[]);if(process.argv.includes('--misura'))console.log(r);
const S=Object.fromEntries(Object.keys(r[0]).map(k=>[k,k==='scatto'?Math.max(...r.map(x=>x[k])):r.reduce((s,x)=>s+x[k],0)])),pc=x=>(100*x/S.vicino).toFixed(1)+'%',min=S.secondi/60;
const riga=`in ${min.toFixed(1)} minuti di gioco: di spalle al suo uomo ${pc(S.spalle)} del tempo in cui gli è vicino (il fronte del gioco ${pc(S.spalleGioco)}); giri interi ${S.giri} (il gioco ${S.giriGioco}); ${S.strappi} passi oltre 21 gradi, il più lungo ${S.scatto.toFixed(0)}`;
assert.ok(S.vicino>3000&&S.spalleGioco/S.vicino>.06,'la partita ha le situazioni da misurare: '+riga);
// v2.58: da 0,03 a 0,04. Su quattro coppie di partite: v2.57 2,3-2,9%, v2.58 3,2-3,8%
assert.ok(S.spalle/S.vicino<.04,'chi marca non dà le spalle al suo uomo: '+riga);
assert.ok(S.giri<=Math.max(3,S.giriGioco*.6),'niente giravolte: '+riga);
assert.equal(S.altri,0,'il ritorno a dorso con il giro lo fa solo chi marca il centroboa');
// v2.58: quanti fotogrammi oltre 21 gradi e non il più lungo: su quattro coppie di partite la v2.57 ne ha 0, 2, 3 e 18 (fino a 31 gradi), la v2.58 0, 2, 2 e 7 (fino a 48)
assert.ok(S.strappi<=8&&S.scatto<60,'il corpo gira senza scatti: '+riga);
console.log('OK CHI DIFENDE NON FA GIRAVOLTE · '+riga);

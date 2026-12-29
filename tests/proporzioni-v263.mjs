// v2.63 (Ale, 29/12: «la testa mi sembra troppo grande rispetto al corpo», «le spalle di un giocatore sono più larghe», «la testa [sia] più avanti
// dell'asse delle spalle»): misure del corpo disegnato. Una partita vera fra computer, senza guardare le immagini: quanto è grande la testa, quanto sono
// larghe le spalle e quanto l'orecchio sta davanti al loro asse, per il portiere e per gli altri. Poi le spalle sotto l'accappatoio della presentazione.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errori=[];
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let s=77;window.__rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}?telecronaca=0`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,{spalleSottoVeste}=await import('/src/grafica/forma-atleta.js');H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');document.getElementById('goBtn').click();for(const t of H.teams)t.human=false;H.game.autoplay=true;
    const V=H.allPlayers[0].mesh.g.position.constructor,Q=H.allPlayers[0].mesh.g.quaternion.constructor,W=o=>o.getWorldPosition(new V()),G={},med=(a,t=.5)=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor((a.length-1)*t)];};
    // grandezza della testa: i punti del modello che seguono solo quell'osso, nella posa di riposo e con la scala con cui si disegna
    const C0=H.allPlayers[1].mesh.corpo,geo=C0.geometriaCompleta,P=geo.getAttribute('position'),I=geo.getAttribute('skinIndex'),P1=geo.getAttribute('skinWeight'),ossa=C0.maglia.skeleton.bones,it=ossa.indexOf(C0.ossa.testa);
    let su=-9,giu=9,cima=-9,piedi=9;for(let i=0;i<P.count;i++){const y=P.getY(i);cima=Math.max(cima,y);piedi=Math.min(piedi,y);let w=0;for(let k=0;k<4;k++)if(I.getComponent(i,k)===it)w+=P1.getComponent(i,k);if(w>.95){su=Math.max(su,y);giu=Math.min(giu,y);}}
    const scala=C0.ossa.testa.scale.x,testa=(su-giu)*scala,statura=cima-piedi-(su-giu)*(1-scala);
    for(let f=0;f<60*60;f++){
      window.__passo();H.replay.interrompiReplay?.();if(f%12||f<120)continue;
      for(const p of H.allPlayers){
        const C=p.mesh.corpo;if(!C||p.excluded)continue;p.mesh.g.updateWorldMatrix(true,true);const O=C.ossa,D=W(O.bracD),S=W(O.bracS),mezzo=D.clone().add(S).multiplyScalar(.5),lato=S.clone().sub(D),largo=lato.length();lato.normalize();
        const q=O.testa.getWorldQuaternion(new Q()),k=O.testa.getWorldScale(new V()).x/scala,orecchio=W(O.testa).add(new V(0,.09,-.005).multiplyScalar(k*scala).applyQuaternion(q));
        const petto=O.bracD.parent.parent.getWorldQuaternion(new Q()),avanti=new V().crossVectors(W(O.collo).sub(W(O.bacino)).normalize(),lato).normalize();if(avanti.dot(new V(0,0,1).applyQuaternion(petto))<0)avanti.negate();
        const g=(G[p.isGK?'portiere':p.oriz>.5?'nuota':p.act?'gesto':'fermo']??=[[],[]]);g[0].push(orecchio.sub(mezzo).dot(avanti)/k);g[1].push(largo/k);
      }
    }
    const C=H.allPlayers[1].mesh.corpo,largo=()=>{C.radice.updateWorldMatrix(true,true);return W(C.ossa.bracD).distanceTo(W(C.ossa.bracS))/C.radice.getWorldScale(new V()).x;};
    const nude=largo();spalleSottoVeste(C,true);const vestite=largo();spalleSottoVeste(C,false);const tornate=largo();
    return {testa,statura,quota:testa/statura,nude,vestite,tornate,gruppi:Object.fromEntries(Object.entries(G).map(([k,[a,b]])=>[k,{n:a.length,orecchio:med(a),alto:med(a,.9),spalle:med(b)}]))};
  });
  console.log(JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(3):v));
  if(!process.env.MISURA){
    assert.deepEqual(errori,[]);
    assert.ok(r.quota>.125&&r.quota<.15,`la testa con la calotta è il ${(r.quota*100).toFixed(1)}% della statura (un uomo vero circa il 13, prima 17)`);
    for(const [k,g] of Object.entries(r.gruppi)){
      assert.ok(g.n>60,`${k}: visto ${g.n} volte`);
      assert.ok(g.orecchio<.04,`${k}: di solito l'orecchio è ${(g.orecchio*100).toFixed(1)} cm davanti all'asse delle spalle`);
    }
    assert.ok(r.gruppi.portiere.alto<.09,`portiere: una volta su dieci l'orecchio è oltre ${(r.gruppi.portiere.alto*100).toFixed(1)} cm davanti alle spalle`);
    assert.ok(r.nude-r.vestite>.04,'con l\'accappatoio le spalle restano larghe come in acqua');assert.ok(Math.abs(r.nude-r.tornate)<1e-6,'tolto l\'accappatoio le spalle non tornano larghe');
    console.log('PASS proporzioni: testa, spalle e orecchio in asse, veste.');
  }
}finally{await browser.close();await server.close();}

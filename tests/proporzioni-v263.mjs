// v2.63 (Ale, 29/12: «la testa mi sembra troppo grande rispetto al corpo», «le spalle di un giocatore sono più larghe», «la testa [sia] più avanti
// dell'asse delle spalle»): misure del corpo disegnato. Una partita vera fra computer, senza guardare le immagini: quanto è grande la testa, quanto sono
// larghe le spalle e quanto l'orecchio sta davanti al loro asse, per il portiere e per gli altri. Poi le spalle sotto l'accappatoio della presentazione.
// v2.71 (foto di giocatori veri mandate da Ale): anche le gambe hanno misure da pallanuotista, e un uomo di 2 metri e 94 kg non ha il corpo di uno di 125.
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
    // v2.70: circonferenze del braccio nella posa di riposo, riportate a un uomo di 1,80 m: contorno esterno del taglio a quella distanza dal centro del corpo
    const T3=geo.index.array,giro=(x0,A=0,lato=0)=>{ const B=A?0:1,pt=[];for(let i=0;i<T3.length;i+=3){const v=[0,1,2].map(k=>[P.getX(T3[i+k]),P.getY(T3[i+k]),P.getZ(T3[i+k])]);if(A?v.every(q=>q[0]*lato<.004||Math.abs(q[0])>.35):v.every(q=>q[1]<1.1))continue;for(let k=0;k<3;k++){const a=v[k],b=v[(k+1)%3];if((a[A]-x0)*(b[A]-x0)<0){const t=(x0-a[A])/(b[A]-a[A]);pt.push([a[B]+t*(b[B]-a[B]),a[2]+t*(b[2]-a[2])]);}}}
      pt.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),mezzo=L=>{const h=[];for(const p of L){while(h.length>1&&cr(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}h.pop();return h;};
      const h=[...mezzo(pt),...mezzo([...pt].reverse())];return h.reduce((s,p,i)=>s+Math.hypot(p[0]-h[(i+1)%h.length][0],p[1]-h[(i+1)%h.length][1]),0)*180/(cima-piedi);};
    const braccia=[1,-1].map(l=>({braccio:giro(l*.34),avambraccio:giro(l*.49),polso:giro(l*.71)})),gambe=[1,-1].map(l=>({polpaccio:giro(.38,1,l),ginocchio:giro(.50,1,l),coscia:giro(.70,1,l)}));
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
    // v2.71: il corpo di chi pesa 94 kg e di chi ne pesa 125, alti uguali
    const {profiloVisivo,valoriDisegno}=await import('/src/aspetto.js'),{aggiornaColori}=await import('/src/grafica/corpo.js'),R=H.allPlayers[1].mesh,suo=R.profiloVoluto;
    const fisici=[94,125].map(peso=>{const profilo=profiloVisivo({id:'prova-fisico',ruolo:1,altezza:200,peso},'ITA'),v=valoriDisegno(profilo);aggiornaColori(R,R.coloriVoluti,R.numVoluto,profilo);const senza=largo();spalleSottoVeste(C,true);const veste=largo();spalleSottoVeste(C,false);return {spalle:senza,veste,tornate:largo(),vita:v.fisico[0],volume:v.fisico[1]};});
    aggiornaColori(R,R.coloriVoluti,R.numVoluto,suo);const alSuo=largo();
    return {braccia,gambe,fisici,alSuo,testa,statura,quota:testa/statura,nude,vestite,tornate,gruppi:Object.fromEntries(Object.entries(G).map(([k,[a,b]])=>[k,{n:a.length,orecchio:med(a),alto:med(a,.9),spalle:med(b)}]))};
  });
  console.log(JSON.stringify(r,(k,v)=>typeof v==='number'?+v.toFixed(3):v));
  if(!process.env.MISURA){
    assert.deepEqual(errori,[]);
    for(const b of r.braccia){      // un pallanuotista vero: braccio circa 36 cm, avambraccio 30, polso 17; prima della v2.70 45, 39 e 14
      assert.ok(b.braccio>33&&b.braccio<38,`braccio ${b.braccio.toFixed(1)} cm`);assert.ok(b.avambraccio>27&&b.avambraccio<31.5,`avambraccio ${b.avambraccio.toFixed(1)} cm`);assert.ok(b.polso>14&&b.polso<18,`polso ${b.polso.toFixed(1)} cm`);
    }
    for(const g of r.gambe){        // un pallanuotista vero: polpaccio circa 38 cm, ginocchio 38, coscia sopra il ginocchio 53; prima della v2.71 48, 38 e 59
      assert.ok(g.polpaccio>35&&g.polpaccio<40,`polpaccio ${g.polpaccio.toFixed(1)} cm`);assert.ok(g.ginocchio>34&&g.ginocchio<40,`ginocchio ${g.ginocchio.toFixed(1)} cm`);assert.ok(g.coscia>49&&g.coscia<56,`coscia ${g.coscia.toFixed(1)} cm`);
    }
    const [asciutto,massiccio]=r.fisici;
    assert.ok(massiccio.spalle-asciutto.spalle>.02,`31 kg in più allargano le spalle di ${((massiccio.spalle-asciutto.spalle)*100).toFixed(1)} cm`);
    assert.ok(massiccio.vita-asciutto.vita>.3&&massiccio.volume-asciutto.volume>.3,'31 kg in più si vedono su vita e muscoli');
    assert.ok(Math.abs(massiccio.veste-asciutto.veste)<1e-6,'sotto l\'accappatoio le spalle sono uguali per tutti');
    for(const f of r.fisici)assert.ok(Math.abs(f.spalle-f.tornate)<1e-6,'tolto l\'accappatoio ognuno ritrova le sue spalle');
    assert.ok(Math.abs(r.alSuo-r.nude)<1e-6,'il giocatore di prima ritrova le sue spalle');
    assert.ok(r.quota>.14&&r.quota<.156,`la testa con la calotta è il ${(r.quota*100).toFixed(1)}% della statura (un uomo vero circa il 13, prima 17)`);
    for(const [k,g] of Object.entries(r.gruppi)){
      assert.ok(g.n>60,`${k}: visto ${g.n} volte`);
      assert.ok(g.orecchio<.04,`${k}: di solito l'orecchio è ${(g.orecchio*100).toFixed(1)} cm davanti all'asse delle spalle`);
    }
    assert.ok(r.gruppi.portiere.alto<.09,`portiere: una volta su dieci l'orecchio è oltre ${(r.gruppi.portiere.alto*100).toFixed(1)} cm davanti alle spalle`);
    assert.ok(r.nude-r.vestite>.04,'con l\'accappatoio le spalle restano larghe come in acqua');assert.ok(Math.abs(r.nude-r.tornate)<1e-6,'tolto l\'accappatoio le spalle non tornano larghe');
    console.log('PASS proporzioni: testa, spalle e orecchio in asse, veste.');
  }
}finally{await browser.close();await server.close();}

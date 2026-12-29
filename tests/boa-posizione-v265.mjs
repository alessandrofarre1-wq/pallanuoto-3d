// v2.65, il marcatore di boa. Ale, 29/12: «sta sdraiato con la faccia in acqua […] con una gamba sempre dritta anche quando si muove (non passa neanche più a fare
// bicicletta)», e con la foto del centroboa che sembrava senza braccia: «Cos'è sta roba?». In una partita vera del computer: chi marca il centroboa ha sempre la testa
// fuori dall'acqua; disteso, sta su un fianco con il petto verso il campo, non a pancia sotto; le ginocchia lavorano, tutte e due, anche quando si sposta piano; le
// braccia restano entro la guida delle giunture, quella di sotto davanti al petto e non dietro la schiena, quella alta lontana dal viso; al centroboa nessun braccio passa attraverso il petto. Solo disegno. Uso: npm run boa-posizione
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[];
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const SEME=+(process.argv.find(a=>a.startsWith('--seme='))?.slice(7)||21),SECONDI=+(process.argv.find(a=>a.startsWith('--secondi='))?.slice(10)||150);
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(sm=>{ let seed=sm;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; },SEME);
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}?telecronaca=0`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async secondi=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),E=await import('/src/entrate.js'),{misuraGiunture,fuoriGiunture,leggiCorpo}=await import('/src/grafica/giunture.js');H.renderer.render=()=>{};
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();const G=H.game;G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const V=H.allPlayers[0].mesh.g.position.constructor,GR=180/Math.PI,pos=(O,k)=>O[k].getWorldPosition(new V()),arr=v=>[v.x,v.y,v.z];
    const testa=[],prono=[],dritte=[],braccia=[],viso=[],torce=[],attraverso=[],storia=new Map(),ferme=[];let fianco=0,seduto=0;
    for(let i=0;i<60*secondi;i++){
      window.__passo();H.replay.interrompiReplay();if(G.state!=='play'||!G.possTeam)continue;
      const boa=E.centroAttacco(G.possTeam);if(!boa||boa.excluded||Math.abs(boa.x)<8)continue;
      const m=St.other(G.possTeam).players.filter(q=>!q.isGK&&!q.excluded).sort((a,b)=>Math.hypot(a.x-boa.x,a.z-boa.z)-Math.hypot(b.x-boa.x,b.z-boa.z))[0];if(!m||Math.hypot(m.x-boa.x,m.z-boa.z)>1.5)continue;
      const C=m.mesh.corpo,O=C.ossa,sd=C.duello,h=pos(O,'testa').y;if(!m.stunUntil||G.time>m.stunUntil)testa.push(h);
      const gin=['D','S'].map(l=>{const a=pos(O,'coscia'+l),k=pos(O,'gamba'+l),p=pos(O,'piede'+l);return k.clone().sub(a).angleTo(p.sub(k))*GR;});
      // le gambe di chi si sposta piano: quanto si muovono le ginocchia in un secondo
      const lento=Math.hypot(m.vx,m.vz)<1.2,s=storia.get(m)||[];if(!lento||s.length&&s.at(-1).i!==i-1)s.length=0;s.push({i,gin});if(s.length>60){s.shift();ferme.push(Math.max(...[0,1].map(j=>Math.max(...s.map(e=>e.gin[j]))-Math.min(...s.map(e=>e.gin[j]))))<20?1:0);}storia.set(m,s);
      if(sd?.stato==='fianco'&&sd.peso>=1&&sd.mix===1){
        fianco++;const D=pos(O,'bracD'),Z=pos(O,'bracS'),su=D.clone().add(Z).multiplyScalar(.5).sub(pos(O,'bacino'));prono.push(-su.cross(D.sub(Z)).normalize().y*(1));      // quanto il petto guarda il fondo
        dritte.push(Math.min(...gin)<25?1:0);
        braccia.push(fuoriGiunture(misuraGiunture(leggiCorpo(C))).some(f=>/^(spalla|avambraccio|gomito)/.test(f.quale))?1:0);
        // quanto l'osso del braccio alto è girato su se stesso rispetto alla posa di riposo del modello: oltre 70 gradi la pelle della spalla si accartoccia
        {const o=O['brac'+sd.alto],d=C.riposo['brac'+sd.alto].clone().invert().multiply(o.quaternion),x=O['avam'+sd.alto].position.clone().normalize();let t=2*Math.atan2(d.x*x.x+d.y*x.y+d.z*x.z,d.w)*GR;t=Math.abs(t>180?t-360:t<-180?t+360:t);torce.push(t);}
        // il braccio alto non passa davanti al viso: distanza fra il centro del viso e braccio e avambraccio
        const l=sd.alto,sp=pos(O,'brac'+l),go=pos(O,'avam'+l),ma=pos(O,'mano'+l),vi=pos(O,'testa').add(new V(0,.09,0)),dal=(a,b)=>{const ab=b.clone().sub(a),t=Math.max(0,Math.min(1,vi.clone().sub(a).dot(ab)/ab.lengthSq()));return vi.distanceTo(a.clone().addScaledVector(ab,t));};
        viso.push(Math.min(dal(sp,go),dal(go,ma)));
      }
      const B=boa.mesh.corpo.ossa,bd=boa.mesh.corpo.duello;
      if(bd?.stato==='seduto'&&bd.peso>=1&&H.ball.holder!==boa){
        seduto++;const D=pos(B,'bracD'),Z=pos(B,'bracS'),mezzo=D.clone().add(Z).multiplyScalar(.5),lx=D.sub(Z).normalize();
        // il gomito di un braccio che passa dal petto finisce oltre la metà del corpo
        attraverso.push([['D',1],['S',-1]].some(([l,v])=>pos(B,'avam'+l).sub(mezzo).dot(lx)*v<.05)?1:0);
      }
    }
    const el=(a,p)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))],media=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
    return {momenti:testa.length,testa1:el(testa,.01),testa50:el(testa,.5),fianco,prono50:el(prono,.5),prono95:el(prono,.95),dritte:media(dritte),ferme:media(ferme),lenti:ferme.length,braccia:media(braccia),viso10:el(viso,.1),torce95:el(torce,.95),seduto,attraverso:media(attraverso)};
  },SECONDI);
  console.log('misure '+Object.entries(r).map(([k,v])=>`${k} ${(+v).toFixed(3)}`).join(' · '));
  assert.ok(r.momenti>1000&&r.fianco>400&&r.seduto>400,`ci sono abbastanza momenti accanto al centroboa: ${r.momenti}, ${r.fianco}, ${r.seduto}`);
  assert.ok(r.testa1>.04&&r.testa50>.08,`chi marca il centroboa ha la testa fuori dall'acqua: ${r.testa50.toFixed(2)} m di solito, ${r.testa1.toFixed(2)} nei momenti peggiori (prima -0,04 di solito)`);
  assert.ok(Math.abs(r.prono50)<.3&&r.prono95<.45,`disteso sta su un fianco, non a pancia sotto: ${r.prono50.toFixed(2)} di solito, ${r.prono95.toFixed(2)} al massimo (1 = petto verso il fondo; prima 0,73)`);
  assert.ok(r.dritte<.1,`nessuna gamba resta dritta: ${(r.dritte*100).toFixed(0)}% dei momenti (prima 58%)`);
  assert.ok(r.lenti>300&&r.ferme<.05,`anche quando si sposta piano le gambe lavorano: ferme nel ${(r.ferme*100).toFixed(0)}% dei momenti`);
  assert.ok(r.braccia<.1,`spalle, gomiti e avambracci restano quelli di una persona: oltre la guida nel ${(r.braccia*100).toFixed(0)}% dei momenti (prima quasi sempre)`);
  assert.ok(r.torce95<70,`la spalla del braccio alto non si accartoccia: braccio girato su se stesso di ${r.torce95.toFixed(0)} gradi (era quasi 100)`);
  assert.ok(r.viso10>.15,`il braccio alto non passa davanti al viso: ${(r.viso10*100).toFixed(0)} cm`);
  assert.ok(r.attraverso<.05,`nessun braccio del centroboa gli passa attraverso il petto: ${(r.attraverso*100).toFixed(0)}% dei momenti`);
  assert.deepEqual(errori,[]);console.log('OK');
}finally{ await browser.close();await server.close(); }

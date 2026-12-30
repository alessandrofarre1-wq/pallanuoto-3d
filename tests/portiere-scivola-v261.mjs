// v2.61, lo scivolamento lungo del portiere dai video con l'uomo in meno: da un palo all'altro gira il busto, lancia il braccio, si distende a pancia
// sotto con una sforbiciata, poi raccoglie le ginocchia e torna dritto sulle anche. Nel gioco vero, ai due lati: corpo come nel video, testa dritta,
// nessuna giuntura fuori misura, niente scatti, di nuovo in piedi poco dopo l'arrivo; se arriva un tiro mentre è disteso para lo stesso. Uno
// spostamento corto resta la scivolata di prima. Solo disegno. Uso: npm run portiere-scivola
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
  await page.addInitScript(()=>{ window.__caso=null;let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return window.__caso??(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}?telecronaca=0`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Tiri=await import('/src/tiri.js'),{leggiCorpo,misuraGiunture,fuoriGiunture}=await import('/src/grafica/giunture.js'),{default:D}=await import('/src/grafica/dati/portiere-video.js');
    H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();const g=H.game,B=H.ball,A=H.teams[0],k=H.teams[1].players[0],c=A.players[4];
    g.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;for(let i=0;i<240;i++)window.__passo();
    const d=A.dir,gx=12.5*d,V=k.mesh.g.position.clone().constructor,Q=k.mesh.g.quaternion.clone().constructor;
    const bytes=Uint8Array.from(atob(D.packed),x=>x.charCodeAt(0)),I=new Int16Array(bytes.buffer),N=D.ossa.length,altro=D.ossa.map(n=>D.ossa.indexOf(n.replace(/_l$|_r$/,x=>x==='_l'?'_r':'_l'))),clip=Object.fromEntries(D.clips.map(x=>[x.nome,x]));
    const leggi=(nome,f,osso,specchio)=>{const C=clip[nome],s=specchio?altro[osso]:osso,i=Math.floor(f),l=h=>{const o=((C.offset+Math.min(h,C.frames-1))*N+s)*4;return new Q(I[o],I[o+1],I[o+2],I[o+3]).normalize();},x=l(i).slerp(l(i+1),f-i);return specchio?new Q(-x.x,-x.y,x.z,x.w):x;};
    const parte_=['pelvis','spine_01','spine_02','spine_03','thigh_l','calf_l','thigh_r','calf_r'],qa=new Q(),qb=new Q(),v=new V();
    const caso=(tipo,verso)=>{ H.replay.interrompiReplay();Object.assign(g,{penalty:null,after:null,state:'play',possTeam:A,possT:g.time,rigoriFinali:null});H.fight.active=false;for(const t of H.teams)t.contro=null;B.tentativoPortiere=null;
      const b=A.players[5],largo=tipo==='corto'?.6:2.3,tiro=tipo==='tiro';
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,tentativoPortiere:null,stamina:1,fakedUntil:0,fintaLato:null,abboccaT:-9,saltoFinta:-9});
      const via=()=>{let i=0;for(const p of H.allPlayers)if(p!==c&&p!==b&&p!==k){p.x=(p.team===A?-1:1)*-d*(1+(i%6)*.9);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;i++;}};
      // da che parte va: «verso» 1 = verso la destra del portiere
      const xx=gx-d*2.1,lato=verso*(k.team.dir>0?1:-1),e={tipo,verso,clip:{},video:[],giunture:[],salto:0,disteso:0,testa:0,arriva:null,dritto:null,tuffo:false,contatto:null};let prima=null,parte=null;
      H.regole.giveBall(c);
      for(let f=0;f<210;f++){ via();g.shot=25;g.clock=200;for(const q of [c,b])Object.assign(q,{vx:0,vz:0,decideT:9,act:null,x:xx});c.z=-largo*lato;b.z=largo*lato;if(B.state==='held')B.holdTime=.05;
        if(f<=40)Object.assign(k,{x:gx-d*.4,z:-lato*(tipo==='corto'?.3:1.2),vx:0,vz:0,oriz:0});
        if(f===40)H.regole.giveBall(b);
        if(tiro&&parte===null&&f>60&&Math.abs(k.vz)<.3){parte=f;Tiri.launch(b,gx,.3,-lato*.2,.3,'shot',0);Object.assign(B,{distTiro:3,tipoTiro:'teso',finteTiro:0,gkZ0:k.z,gkVz0:0,gkFuoriPosto:0,angoloTiro:1,liberato:false,shotPower:.6});}
        window.__caso=parte!==null&&!k.tentativoPortiere?.bersaglio?.02:null;window.__passo();H.replay.interrompiReplay();if(f<40)continue;
        const C=k.mesh.corpo,s=C.portiereVideo,O=C.ossa,G=k.mesh.g;G.updateWorldMatrix(true,true);if(s.peso<1){prima=null;continue;}
        const pos=o=>o.getWorldPosition(new V()),nome=s.modo==='scivolata'?s.clipScivola:s.modo;e.clip[nome]=(e.clip[nome]||0)+1;if(nome==='tuffo'||nome==='alta'||k.tentativoPortiere?.riuscita)e.tuffo=true;if(B.contattoPortiere)e.contatto=B.contattoPortiere.parte;
        const ora={};for(const o of ['piedeD','piedeS','gambaD','gambaS','testa','bacino','manoD','manoS','avamD','avamS'])ora[o]=pos(O[o]);
        if(prima)for(const o in ora){const L=ora[o].distanceTo(prima[o])/(/mano|avam/.test(o)?1.5:1);if(L>e.salto){e.salto=L;e.quandoSalto=f+' '+nome+' '+o;}}prima=ora;
        if(s.raccordo===0&&parte===null)for(const q of fuoriGiunture(misuraGiunture(leggiCorpo(C))))e.giunture.push([q.quale,+q.oltre.toFixed(1),f,nome]);
        const sp=pos(O.bracD).add(pos(O.bracS)).multiplyScalar(.5),bc=pos(O.bacino),pende=Math.atan2((sp.z-bc.z)*lato,sp.y-bc.y)*180/Math.PI;
        if(nome==='lunga')e.disteso=Math.max(e.disteso,pende);
        if(e.arriva===null&&f>50&&Math.abs(k.vz)<.1&&Math.abs(k.stradaZ||0)<.05)e.arriva=f;
        if(e.arriva!==null&&e.dritto===null&&Math.abs(pende)<25)e.dritto=(f-e.arriva)/60*1.1;
        G.getWorldQuaternion(qb);v.set(0,1,0).applyQuaternion(O.testa.getWorldQuaternion(new Q()).multiply(qa.copy(s.nodi[D.ossa.indexOf('head')].riposo).invert()));if(nome==='lunga'&&s.raccordo===0)e.testa=Math.max(e.testa,Math.acos(Math.min(1,v.y))*180/Math.PI);
        if(nome==='lunga'&&s.raccordo===0)for(const o of parte_){const i=D.ossa.indexOf(o),n=s.nodi[i],vero=leggi('lunga',s.faseScivola,i,s.versoScivola>0);
          G.getWorldQuaternion(qb).invert();const mio=n.osso.getWorldQuaternion(new Q()).premultiply(qb).multiply(qa.copy(n.riposo).invert());G.getWorldQuaternion(qb);v.set(1,0,0).applyQuaternion(qb);
          mio.premultiply(new Q().setFromAxisAngle(new V(0,1,0),Math.atan2(-v.z,v.x)-(k.team.dir>0?0:Math.PI)));e.video.push(mio.angleTo(vero)*180/Math.PI);}
      }
      window.__caso=null;e.video=e.video.length?{n:e.video.length,medio:e.video.reduce((a,b)=>a+b,0)/e.video.length}:null;return e; };
    const out=[];for(const verso of [1,-1])for(const tipo of ['lungo','tiro','corto'])out.push(caso(tipo,verso));return out; });
  for(const e of r)console.log(JSON.stringify(e,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  for(const e of r){ const chi=`${e.tipo} ${e.verso>0?'a destra':'a sinistra'}`;
    assert.ok(e.salto<.3,`${chi}: nessuno scatto (${(e.salto*100).toFixed(0)} cm in un fotogramma, ${e.quandoSalto})`);
    for(const [quale,oltre,f,nome] of e.giunture)assert.ok(oltre<(quale.startsWith('anca')?6:3),`${chi}: ${quale} oltre misura di ${oltre}° (fotogramma ${f}, ${nome})`);
    if(e.tipo==='corto'){assert.ok(!e.clip.lunga,`${chi}: uno spostamento corto non è uno scivolamento lungo (${JSON.stringify(e.clip)})`);continue;}
    assert.ok(e.clip.lunga>40,`${chi}: da un palo all'altro si vede il movimento del video (${JSON.stringify(e.clip)})`);
    assert.ok(e.video.n>20&&e.video.medio<1.5,`${chi}: gambe e busto come nel video (${e.video.medio.toFixed(1)}°)`);
    assert.ok(e.disteso>45,`${chi}: si distende dalla parte dove va (${e.disteso.toFixed(0)}°)`);
    assert.ok(e.testa<2,`${chi}: la testa resta dritta (${e.testa.toFixed(0)}°)`);
    if(e.tipo==='lungo')assert.ok(e.dritto!==null&&e.dritto<.9,`${chi}: arrivato torna subito dritto (${e.dritto?.toFixed(2)} s)`);
    else assert.ok(e.contatto,`${chi}: se il tiro parte mentre è disteso lo para lo stesso`);
  }
  assert.deepEqual(errori,[]);
  console.log('PASS scivolamento lungo del portiere: da un palo all\'altro come nel video, ai due lati');
}finally{ await browser.close();await server.close(); }
process.exit(0);

// v2.60, tre parate copiate dai video del portiere di Ale: due mani insieme davanti al viso, affondo sull'angolo basso con l'avambraccio a pelo
// d'acqua, palombella presa con la mano opposta che passa sopra la testa. Nel gioco vero, ai due lati: gambe e busto come nel video, il corpo va
// sempre verso la palla (Ale, 29/12, sul primo tentativo: «questa posizione non mi torna», si piegava dall'altra parte), la mano arriva dove il
// gioco para, nessuna giuntura fuori misura, niente scatti. Solo disegno. Uso: npm run parate-video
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
    const parte=['pelvis','spine_01','spine_02','spine_03','thigh_l','calf_l','thigh_r','calf_r'],qa=new Q(),qb=new Q(),v=new V();
    const caso=(tipo,verso,n=0)=>{ H.replay.interrompiReplay();Object.assign(g,{penalty:null,after:null,state:'play',possTeam:A,possT:g.time,rigoriFinali:null});H.fight.active=false;for(const t of H.teams)t.contro=null;B.tentativoPortiere=null;
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,tentativoPortiere:null,stamina:1,fakedUntil:0,fintaLato:null,abboccaT:-9,saltoFinta:-9});
      const via=()=>{let i=0;for(const p of H.allPlayers)if(p!==c&&p!==k){p.x=(p.team===A?-1:1)*-d*(1+(i%6)*.9);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;i++;}};
      const lob=tipo==='palombella',zc=lob?-2.5*verso:0,xc=gx-d*(lob?8.12:5.2),e={tipo,verso,clip:{},video:[],giunture:[],salto:0,pende:0,braccioTesta:9,mano:null,sopra:null,spalle:-9,gomito:9,pari:0,davanti:9,contatto:null,lato:0};let prima=null;
      Object.assign(c,{x:xc,z:zc,fx:d,fz:0});H.regole.giveBall(c);
      for(let f=0;f<150;f++){ via();g.shot=25;g.clock=200;c.vx=c.vz=0;c.decideT=9;Object.assign(c,{x:xc,z:zc});if(f<=40)Object.assign(k,{x:gx-d*(lob?1:.8),z:lob?-verso*(.3+.1*(n>>2)):0,vx:0,vz:0,oriz:0});
        if(f===40){ k.fakedUntil=0;if(lob){c.act=null;Tiri.doShoot(c,.55,true,verso*[.8,1,.6,1.2][n%4]);}else Tiri.launch(c,gx,tipo==='due'?.82:.2,(tipo==='due'?.1:1.2)*verso,tipo==='due'?.43:.36,'shot',0);
          Object.assign(B,{distTiro:5.2,tipoTiro:'teso',finteTiro:0,gkZ0:k.z,gkVz0:0,gkFuoriPosto:0,angoloTiro:1,liberato:false,shotPower:.7}); }
        window.__caso=f>=40&&!k.tentativoPortiere?.bersaglio?(lob?.6:.02):null;window.__passo();H.replay.interrompiReplay();if(f<40)continue;
        const C=k.mesh.corpo,s=C.portiereVideo,O=C.ossa,G=k.mesh.g,t=k.tentativoPortiere;G.updateWorldMatrix(true,true);if(s.peso<1){prima=null;continue;}
        const pos=o=>o.getWorldPosition(new V()),nome=s.modo==='tuffo'||s.modo==='alta'?s.clip:s.modo;e.clip[nome]=(e.clip[nome]||0)+1;
        const ora={};for(const o of ['piedeD','piedeS','gambaD','gambaS','testa','bacino','manoD','manoS','avamD','avamS'])ora[o]=pos(O[o]);if(prima)for(const o in ora){const L=ora[o].distanceTo(prima[o]);if(!o.startsWith('mano')&&!o.startsWith('avam')&&L>e.salto){e.salto=L;e.quandoSalto=f+' '+nome+' '+o;}}prima=ora;
        if(nome==='attesa'&&s.raccordo===0)for(const q of fuoriGiunture(misuraGiunture(leggiCorpo(C))))e.giunture.push([q.quale+' in attesa',+q.oltre.toFixed(1),f]);
        if(nome!==tipo)continue;
        const Mg=misuraGiunture(leggiCorpo(C));if(s.raccordo===0)for(const q of fuoriGiunture(Mg))e.giunture.push([q.quale,+q.oltre.toFixed(1),f,+s.faseTuffo.toFixed(1),q.quale.startsWith('spallaGira')?Math.round(Mg['gomito'+q.quale.at(-1)]):0]);
        if(s.raccordo===0)for(const o of parte){const i=D.ossa.indexOf(o),n=s.nodi[i],spec=(tipo==='bassa'?s.versoTuffo:-s.versoTuffo)>0,vero=leggi(tipo,/thigh|calf|pelvis/.test(o)?s.faseGambe:s.faseTuffo,i,spec);
          G.getWorldQuaternion(qb).invert();const mio=n.osso.getWorldQuaternion(new Q()).premultiply(qb).multiply(qa.copy(n.riposo).invert());G.getWorldQuaternion(qb);v.set(1,0,0).applyQuaternion(qb);
          mio.premultiply(new Q().setFromAxisAngle(new V(0,1,0),Math.atan2(-v.z,v.x)-s.fronteTuffo));e.video.push(mio.angleTo(vero)*180/Math.PI);}
        const sp=pos(O.bracD).add(pos(O.bracS)).multiplyScalar(.5),x=s.versoTuffo>0?'D':'S',m=C.prese[x].getWorldPosition(new V()),altra=C.prese[x==='D'?'S':'D'].getWorldPosition(new V()),testa=pos(O.testa),av=pos(O['avam'+x]);
        const avanti=k.team.dir;if(t?.bersaglio&&t.fine===undefined&&t.progresso>.9&&!e.lato)e.lato=Math.sign(lob?t.bersaglio[2]-s.zVolo:t.bersaglio[2]-k.z)||1;
        for(let u=0;u<=1;u+=.125){const q=av.clone().lerp(pos(O['mano'+x]),u),L=testa.distanceTo(q);if(L<e.braccioTesta){e.braccioTesta=L;e.quandoTesta=[f,+s.faseTuffo.toFixed(1),u,+((q.x-testa.x)*avanti).toFixed(2),+(q.y-testa.y).toFixed(2),+((q.z-testa.z)*(x==='D'?1:-1)*avanti).toFixed(2)];}}
        if(t?.sfere&&t.fine===undefined&&t.progresso>.9){ e.pende=(sp.z-pos(O.bacino).z)*e.lato;e.mano=x;e.latoMano=(pos(O['brac'+x]).z-pos(O['brac'+(x==='D'?'S':'D')]).z)*e.lato;e.sopra=m.y-testa.y;e.spalle=sp.y;e.gomito=av.y;
          const Z=t.sfere[t.latoMano>0?24:25].centro;e.palmo=Math.hypot(m.x-Z[0],m.y-Z[1],m.z-Z[2]);e.bersaglio=t.bersaglio[1]; }
        if(tipo==='due'&&s.faseTuffo<22){ e.pari=Math.max(e.pari,Math.abs(m.y-altra.y));if(m.y>testa.y-.15&&m.y<testa.y+.2)e.davanti=Math.min(e.davanti,(m.x-testa.x)*avanti,(altra.x-testa.x)*avanti); }
        if(!e.contatto&&B.contattoPortiere)e.contatto=B.contattoPortiere.parte;
      }
      window.__caso=null;e.video=e.video.length?{n:e.video.length,medio:e.video.reduce((a,b)=>a+b,0)/e.video.length}:null;return e; };
    const out=[];for(const verso of [1,-1])for(const tipo of ['due','bassa','palombella']){ let e;for(let i=0;i<16;i++){e=caso(tipo,verso,i);if((e.clip[tipo]||0)>15&&e.mano)break;}out.push(e); }return out; });
  for(const e of r)console.log(JSON.stringify(e,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  for(const e of r){ const chi=`${e.tipo} ${e.verso>0?'a destra':'a sinistra'}`,cm=x=>(x*100).toFixed(0)+' cm';
    assert.ok((e.clip[e.tipo]||0)>10&&e.mano,`${chi}: si vede il movimento del video (${JSON.stringify(e.clip)})`);
    assert.ok(e.video.n>20&&e.video.medio<1.5,`${chi}: gambe e busto come nel video (${e.video.medio.toFixed(1)}°)`);
    assert.ok(e.palmo<.15,`${chi}: il palmo è dove il gioco para (${cm(e.palmo)})`);
    // la guida delle giunture (5 gradi di margine già tolti); il braccio che segue la palombella oltre la testa va indietro qualche grado in più
    for(const [quale,oltre,f] of e.giunture)assert.ok(oltre<(quale.startsWith('spallaDietro')?9:3),`${chi}: ${quale} oltre misura di ${oltre}° (fotogramma ${f})`);      // anche in attesa: anche e caviglie erano fuori fino a 24 gradi
    assert.ok(e.salto<.37,`${chi}: nessuno scatto (${cm(e.salto)} in un fotogramma, ${e.quandoSalto})`);
    // Ale, 29/12: il corpo va verso la palla, mai dall'altra parte
    if(e.tipo!=='due')assert.ok(e.pende>.12,`${chi}: le spalle stanno dalla parte della palla rispetto al bacino (${cm(e.pende)})`);
    if(e.tipo==='due'){assert.ok(Math.abs(e.pende)<.08,`${chi}: il corpo resta dritto (${cm(e.pende)})`);assert.ok(e.pari<.12,`${chi}: le due mani salgono insieme (${cm(e.pari)})`);assert.ok(e.davanti>.2,`${chi}: le mani escono davanti al viso (${cm(e.davanti)})`);}
    if(e.tipo==='bassa'){assert.ok(e.latoMano>0,`${chi}: para il braccio dalla parte della palla`);assert.ok(e.gomito<.32&&e.spalle<.32,`${chi}: avambraccio a pelo d'acqua e corpo poco fuori (${cm(e.gomito)}, ${cm(e.spalle)})`);}
    if(e.tipo==='palombella'){assert.ok(e.latoMano<0,`${chi}: la prende con la mano opposta`);assert.ok(e.sopra>.4,`${chi}: la mano passa sopra la testa (${cm(e.sopra)})`);assert.ok(e.braccioTesta>.2,`${chi}: il braccio non copre la faccia (${cm(e.braccioTesta)})`);}
  }
  assert.deepEqual(errori,[]);
  console.log('PASS parate dai video: due mani, angolo basso e palombella, ai due lati');
}finally{ await browser.close();await server.close(); }
process.exit(0);

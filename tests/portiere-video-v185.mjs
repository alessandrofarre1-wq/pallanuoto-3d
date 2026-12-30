// v1.85, portiere copiato dai video di Ale: nel gioco vero, nel browser, il corpo disegnato è quello letto nel video (gambe e busto entro
// pochi gradi), il petto resta verso il campo, la testa resta dritta, i polsi non si spezzano, ginocchia e piedi restano sott'acqua, la mano arriva sulla palla, niente
// scatti fra un movimento e l'altro, ai due lati della porta. Solo disegno: la partita non cambia. Uso: npm run portiere-video
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import dati from '../src/grafica/dati/portiere-video.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),gradi=x=>x*180/Math.PI;

// --- Dati: ossa, quaternioni e giro dell'attesa che si chiude
const crudi=Buffer.from(dati.packed,'base64'),Q=new Int16Array(crudi.buffer,crudi.byteOffset,crudi.length/2),n=dati.ossa.length;
const fra=(a,b)=>{let d=0;for(let i=0;i<4;i++)d+=Q[a+i]*Q[b+i];return gradi(2*Math.acos(Math.min(1,Math.abs(d)/32767**2)));};
assert.equal(n,20);assert.deepEqual(dati.clips.map(c=>c.nome),['attesa','scivolata','tuffo','alta','due','bassa','palombella','lunga']);
assert.equal(Q.length,dati.clips.reduce((s,c)=>s+c.frames,0)*n*4);
for(let i=0;i<Q.length;i+=4)assert.ok(Math.abs(Math.hypot(Q[i],Q[i+1],Q[i+2],Q[i+3])/32767-1)<.001,'rotazione valida');
for(const c of dati.clips){assert.equal(c.orma.length,c.frames*6);assert.equal(dati.ossa[0],'pelvis');}
const giro=dati.clips[0];let passo=0,chiusura=0;
for(let k=0;k<n;k++){for(let f=1;f<giro.frames;f++)passo=Math.max(passo,fra((giro.offset+f)*n*4+k*4,(giro.offset+f-1)*n*4+k*4));chiusura=Math.max(chiusura,fra(giro.offset*n*4+k*4,(giro.offset+giro.frames-1)*n*4+k*4));}
assert.ok(chiusura<=passo*1.1,`il giro dell'attesa si chiude: ${chiusura.toFixed(0)}° contro ${passo.toFixed(0)}°`);

const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errori=[];
try{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return window.__caso??(seed+.5)/4294967296;};
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async()=>{ const H=window.__pallanuoto,St=await import('/src/stato.js'),Tiri=await import('/src/tiri.js'),THREE=await import('/node_modules/.vite/deps/three.js').catch(()=>null)||{},{default:D}=await import('/src/grafica/dati/portiere-video.js');
    H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();H.game.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;for(let i=0;i<240;i++)window.__passo();
    const A=H.teams[0],B=H.ball,R=H.regole,g=H.game,d=A.dir,gx=12.5*d,k=H.teams[1].players[0],K=()=>k.mesh.corpo,V=k.mesh.g.position.clone().constructor,q=k.mesh.g.quaternion.clone().constructor;
    const bytes=Uint8Array.from(atob(D.packed),c=>c.charCodeAt(0)),I=new Int16Array(bytes.buffer),N=D.ossa.length,altro=D.ossa.map(n=>D.ossa.indexOf(n.replace(/_l$|_r$/,x=>x==='_l'?'_r':'_l')));
    const clip=Object.fromEntries(D.clips.map(c=>[c.nome,c]));
    const leggi=(nome,f,osso,specchio)=>{const c=clip[nome],s=specchio?altro[osso]:osso,i=Math.floor(f),l=h=>{const o=((c.offset+Math.min(h,c.frames-1))*N+s)*4;return new q(I[o],I[o+1],I[o+2],I[o+3]).normalize();},x=l(i).slerp(l(i+1),f-i);return specchio?new q(-x.x,-x.y,x.z,x.w):x;};
    const v=new V(),w=new V(),u=new V(),qa=new q(),qb=new q(),gambe=['thigh_l','calf_l','thigh_r','calf_r'],busto=['pelvis','spine_01','spine_02','spine_03'],davanti=['sopra','centro','petto'];
    const caso=(tipo,verso)=>{ H.replay.interrompiReplay();Object.assign(g,{penalty:null,after:null,state:'play',possTeam:A,possT:g.time});H.fight.active=false;for(const t of H.teams)t.contro=null;
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,tentativoPortiere:null});
      const c=A.players[4],e=A.players[5],esito={tipo,verso,testa:0,polso:0,ginocchio:-9,piede:-9,salto:0,saltoMano:0,gomito:-1,croce:0,petto:1,quando:'',schiena:1,oscilla:[9,-9],posa:{gambe:[],busto:[]},contatto:null,modi:{},giro:0,scatto:0};let prima=null,girava=null,dalPrima=null,nuota=-99;
      const via=()=>{let i=0;for(const p of H.allPlayers)if(p!==c&&p!==k&&p!==e){p.x=-d*(4+(i%6)*1.4);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;i++;}};
      k.x=gx-d*.7;k.z=0;const lato=tipo==='scivola'?-5.4*verso:verso>0?0:-.66;      // la palla parte dalla mano destra: spostato, i due lati sono uguali
      Object.assign(c,{x:gx-d*5.2,z:lato,fx:d,fz:0});Object.assign(e,{x:gx-d*5.2,z:5.4*verso,fx:d,fz:0});R.giveBall(c);
      for(let f=0;f<=(tipo==='scivola'?170:190);f++){ via();g.shot=25;if(g.state!=='play'&&f<90)g.state='play';c.vx=c.vz=e.vx=e.vz=0;c.decideT=e.decideT=9;Object.assign(c,{x:gx-d*5.2,z:lato});Object.assign(e,{x:gx-d*5.2,z:5.4*verso});
        if(tipo==='scivola'&&f===60)R.giveBall(e);
        if(tipo!=='scivola'&&tipo!=='dietro'&&f===72){k.z=k.vz=0;const zp=davanti.includes(tipo)?.1*verso:1.2*verso;Tiri.launch(c,gx,{sopra:.82,alto:.72,centro:.55,petto:.3}[tipo]||.2,zp,tipo==='alto'?.43:.5,'shot',0);Object.assign(B,{distTiro:5.2,tipoTiro:'perimetro',crossZ:zp,shotPower:.73,angoloTiro:1,marcato:0,gkZ0:k.z,gkVz0:0,gkFuoriPosto:0,sorpresa:0,lob:false});}
        // (v2.60: «alto» parte a 12 m/s; prima a 10, una palla lenta che il gioco legge come palombella e che ora ha il suo movimento: tests/parate-video-v260.mjs)
        // la palla cade fra lui e la porta: il gioco lo gira verso la porta, poi la raccoglie
        if(tipo==='dietro'&&f>=60&&f<=72){const a=(f-60)/12*Math.PI*verso;k.fx=k.team.dir*Math.cos(a);k.fz=Math.sin(a);if(f===72)R.giveBall(k);}
        window.__caso=tipo==='alto'&&f>=72&&!k.tentativoPortiere?.bersaglio?.02:null;      // il tiro forte lo legge bene
        window.__passo();H.replay.interrompiReplay();if(f<50)continue;
        if((k.oriz||0)>=.25)nuota=f;      // arrivato a nuoto sulla palla fra lui e la porta: mezzo secondo per rimettersi verso il campo
        if(B.holder===k&&f-nuota>30){const G=k.mesh.g;G.getWorldQuaternion(qb);v.set(1,0,0).applyQuaternion(qb);esito.tiene=Math.min(esito.tiene??1,v.x*k.team.dir/Math.hypot(v.x,v.z));esito.presa=Math.max(esito.presa||0,f>95&&k.ballVistaW?Math.hypot(...K().prese[k.mano==='S'?'S':'D'].getWorldPosition(w).toArray().map((x,i)=>x-k.ballVistaW[i])):0);}
        const C=K(),s=C.portiereVideo,O=C.ossa,G=k.mesh.g,pos=o=>o.getWorldPosition(new V());G.updateWorldMatrix(true,true);
        // quanto girano le spalle in un fotogramma, anche quando riparte a nuoto verso la palla caduta dietro di lui
        w.copy(pos(O.bracD)).sub(pos(O.bracS));if(Math.hypot(w.x,w.z)>.2){const r=Math.atan2(-w.z,w.x),g=girava===null?0:Math.abs(Math.atan2(Math.sin(r-girava),Math.cos(r-girava)))*180/Math.PI;girava=r;if(g>esito.giro){esito.giro=g;esito.quandoGiro=f+' '+s.modo+' '+s.peso.toFixed(2);}}else girava=null;
        // e quanto si spostano testa e piedi rispetto al bacino: dalla parata al nuoto senza passare di colpo da corpo dritto a corpo disteso
        const dal={};for(const o of ['testa','piedeD','piedeS']){dal[o]=pos(O[o]).sub(pos(O.bacino));const L=dalPrima?dal[o].distanceTo(dalPrima[o]):0;if(L>esito.scatto){esito.scatto=L;esito.quandoScatto=f+' '+s.modo+' '+o;}}dalPrima=dal;
        if(s.peso<1)continue;esito.modi[s.modo]=(esito.modi[s.modo]||0)+1;if(s.modo==='tuffo')esito.clip=s.clip;
        // testa dritta: quanto il suo asse si scosta dalla verticale
        const nodo=n=>s.nodi[D.ossa.indexOf(n)],ruota=n=>{const x=nodo(n);G.getWorldQuaternion(qb).invert();return x.osso.getWorldQuaternion(new q()).premultiply(qb).multiply(qa.copy(x.riposo).invert());};
        if(s.centro===0){const t=ruota('head');v.set(0,1,0).applyQuaternion(t);esito.testa=Math.max(esito.testa,Math.acos(Math.min(1,v.y))*180/Math.PI);}
        for(const x of ['D','S']){const a=pos(O['avam'+x]),m=pos(O['mano'+x]),b=pos(O['brac'+x]);
          // gomito: di quanto sporge dalla parte sbagliata della linea fra spalla e mano (quella giusta è sotto e di fuori)
          if(s.mani[x]>.05){const l=m.clone().sub(b).normalize(),g=a.clone().sub(b);g.addScaledVector(l,-g.dot(l));const giusto=b.clone().sub(pos(O[x==='D'?'bracS':'bracD'])).normalize().multiplyScalar(.45);giusto.y-=1;giusto.addScaledVector(l,-giusto.dot(l)).normalize();const w=-g.dot(giusto);if(w>esito.gomito){esito.gomito=w;esito.quandoGomito=f+' '+s.modo+' '+s.mani[x].toFixed(2);}}
          const z=pos(s.nocche[x==='D'?0:1]);esito.polso=Math.max(esito.polso,z.sub(m).angleTo(m.clone().sub(a))*180/Math.PI);esito.ginocchio=Math.max(esito.ginocchio,pos(O['gamba'+x]).y);esito.piede=Math.max(esito.piede,pos(O['piede'+x]).y);}
        // un braccio non passa davanti al collo o dentro il petto, nella parata di lato e nel tuffo (quella centrale va bene ad Ale così): gomito dalla sua parte, mano al massimo poco oltre la metà
        if(s.centro===0){const p=nodo('spine_03'),t=p.osso.getWorldQuaternion(new q()).multiply(qa.copy(p.riposo).invert()).invert(),metaP=pos(O.bracD).add(pos(O.bracS)).multiplyScalar(.5);
          for(const [x,l] of [['D',1],['S',-1]])for(const [o,quanto] of [['avam',.04],['mano',.2]]){const z=-w.copy(pos(O[o+x])).sub(metaP).applyQuaternion(t).z*l-quanto;if(z>esito.croce){esito.croce=z;esito.quandoCroce=f+' '+s.modo+' '+o+x;}}}
        // (v2.31: esclusi i pochi fotogrammi in cui si gira perché parte a nuoto verso una respinta lontana, «volge»)
        // mai le spalle al campo, nemmeno quando la palla parata gli finisce dietro; mai una mano dietro la schiena
        if(s.centro===0&&!s.volge){const p=nodo('spine_03'),t=p.osso.getWorldQuaternion(new q()).multiply(qa.copy(p.riposo).invert());v.set(1,0,0).applyQuaternion(t);const verso=v.x*k.team.dir/Math.hypot(v.x,v.z);if(verso<esito.petto){esito.petto=verso;esito.quando=f+' '+s.modo;}
          t.invert();
          for(const [x,l] of [['D',1],['S',-1]]){w.copy(pos(O['mano'+x])).sub(pos(O.bracD).add(pos(O.bracS)).multiplyScalar(.5)).applyQuaternion(t);if(w.z*l<.12)esito.schiena=Math.min(esito.schiena,w.x);}}
        // identità con il video quando nessun raccordo è in corso
        if(s.raccordo===0&&s.modo!=='attesa'){const salto=s.modo!=='scivolata',quale=salto?s.clip:s.modo==='scivolata'?s.clipScivola:s.modo,spec=(!salto?s.versoScivola:['tuffo','bassa'].includes(quale)?s.versoTuffo:-s.versoTuffo)>0,giro=salto?0:s.giroScivola,su=new q().setFromAxisAngle(new V(0,1,0),giro);
          for(const [nome,lista] of [['gambe',gambe],['busto',busto]])for(const o of lista){const f0=salto?nome==='gambe'||o==='pelvis'?s.faseGambe:s.faseTuffo:s.faseScivola,vero=leggi(quale,f0,D.ossa.indexOf(o),spec).premultiply(su);let mio=ruota(o);
            mio=mio.premultiply(new q().setFromAxisAngle(new V(0,1,0),mioFronte(G)-(salto?s.fronteTuffo:s.fronte)));esito.posa[nome].push(mio.angleTo(vero)*180/Math.PI);}}
        const ora={};for(const o of ['piedeD','piedeS','gambaD','gambaS','testa','bacino','manoD','manoS'])ora[o]=G.worldToLocal(pos(O[o]));
        if(prima)for(const o in ora){const L=ora[o].distanceTo(prima[o]);if(o.startsWith('mano'))esito.saltoMano=Math.max(esito.saltoMano,L);else esito.salto=Math.max(esito.salto,L);}
        if(s.modo==='attesa'&&s.raccordo===0&&s.parata===0&&tipo!=='scivola'){const y=pos(O.testa).y;esito.oscilla=[Math.min(esito.oscilla[0],y),Math.max(esito.oscilla[1],y)];}
        prima=ora;const T=k.tentativoPortiere;if(!esito.contatto&&B.contattoPortiere?.punto&&T){u.fromArray(Array.isArray(B.contattoPortiere.punto)?B.contattoPortiere.punto:[B.contattoPortiere.punto.x,B.contattoPortiere.punto.y,B.contattoPortiere.punto.z]);const x=(T.dueMani?T.latoMano:s.mano)===1?'D':'S';esito.contatto={mano:x,parte:B.contattoPortiere.parte,modo:s.modo,gesto:T.gesto,centro:+s.centro.toFixed(2),cm:100*Math.min(...(T.dueMani?['D','S']:[x]).map(l=>C.prese[l].getWorldPosition(w).distanceTo(u)))};}
      }
      for(const nome of ['gambe','busto']){const l=esito.posa[nome];esito.posa[nome]=l.length?{n:l.length,medio:l.reduce((a,b)=>a+b,0)/l.length,massimo:Math.max(...l)}:null;}
      return esito; };
    const mioFronte=G=>{G.getWorldQuaternion(qb);v.set(1,0,0).applyQuaternion(qb);return Math.atan2(-v.z,v.x);};
    const out=[];for(const verso of [1,-1])for(const tipo of ['sopra','centro','petto','alto','basso','scivola','dietro']){
      // il portiere può leggere male il tiro e restare al centro: si tira finché si tuffa
      let c;for(let i=0;i<8;i++){c=caso(tipo,verso);if(tipo==='dietro')break;if(davanti.includes(tipo)){if(c.contatto?.parte==='mano')break;continue;}if(c.modi[tipo==='scivola'?'scivolata':'tuffo']>20&&(tipo==='scivola'||c.contatto?.modo==='tuffo'&&c.contatto.parte==='mano'))break;}out.push(c);}return out; });
  for(const c of r)console.log(JSON.stringify(c,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
  for(const c of r){ const chi=`${c.tipo} ${c.verso>0?'a destra':'a sinistra'}`;
    // raccoglie la palla caduta alle sue spalle senza dare la schiena al campo
    if(c.tiene!==undefined)assert.ok(c.tiene>.4,`${chi}: con la palla in mano il corpo resta verso il campo (${c.tiene.toFixed(2)})`);
    // v1.88: prima, ripartendo a nuoto, fino a 46° in un fotogramma e le gambe da dritte a distese in uno (174 cm)
    assert.ok(c.giro<28,`${chi}: il corpo gira con continuità (${c.giro.toFixed(0)}° in un fotogramma, ${c.quandoGiro})`);
    assert.ok(c.scatto<.32,`${chi}: gambe e testa senza scatti (${(c.scatto*100).toFixed(0)} cm in un fotogramma, ${c.quandoScatto})`);
    if(c.tipo==='dietro'){assert.ok(c.tiene!==undefined&&c.presa<.35,`la palla resta in mano (${(c.presa*100).toFixed(0)} cm)`);continue;}
    if(c.tipo!=='petto')assert.ok(c.modi[{scivola:'scivolata',sopra:'alta',centro:'alta'}[c.tipo]||'tuffo']>8,chi+': il movimento del video si vede');
    if(c.tipo==='alto')assert.equal(c.clip,'tuffo',`${chi}: il tuffo della palla alta`);
    assert.ok(c.testa<2,`${chi}: testa dritta (${c.testa.toFixed(1)}°)`);
    // nella scivolata del video il petto arriva a 80 gradi dal campo (0,17), nel tuffo a 75: mai oltre 84, nemmeno nei raccordi
    assert.ok(c.petto>.1,`${chi}: il petto resta verso il campo (${c.petto.toFixed(2)}, fotogramma ${c.quando})`);
    assert.ok(c.schiena>-.12,`${chi}: nessuna mano dietro la schiena (${(c.schiena*100).toFixed(0)} cm)`);
    assert.ok(c.gomito<.05,`${chi}: gomito sotto e di fuori (${(c.gomito*100).toFixed(0)} cm dalla parte sbagliata, fotogramma ${c.quandoGomito})`);
    assert.ok(c.croce<=0,`${chi}: nessun braccio attraversa il petto (${(c.croce*100).toFixed(0)} cm di troppo, fotogramma ${c.quandoCroce})`);
    assert.ok(c.polso<31,`${chi}: polso naturale (${c.polso.toFixed(0)}°)`);
    assert.ok(c.ginocchio<-.05&&c.piede<-.05,`${chi}: gambe sott'acqua (${c.ginocchio.toFixed(2)}, ${c.piede.toFixed(2)})`);
    if(c.tipo!=='petto')assert.ok(c.posa.gambe.n>20&&c.posa.gambe.medio<3&&c.posa.busto.medio<3,`${chi}: gambe e busto come nel video`);
    assert.ok(c.salto<.33,`${chi}: nessuno scatto (${(c.salto*100).toFixed(0)} cm in un fotogramma)`);
    if(c.tipo!=='scivola'){ // il palmo sta nel volume che ferma la palla (raggio 11 cm), e la palla può averlo toccato fra due fotogrammi
      assert.ok(c.contatto&&c.contatto.cm<16,`${chi}: la mano arriva sulla palla`);assert.ok(c.oscilla[1]-c.oscilla[0]<.06,`${chi}: in attesa la testa sta ferma`); }
  }
  // v1.86, battuto sul palo lontano (Ale: «il braccio rimane bloccato e si sovrappone con il corpo e la faccia»): da quando la palla gli arriva fino a
  // 0,7 s dopo il gol l'avambraccio resta lontano dalla testa e il petto non gira verso la porta. Prima il braccio finiva a 17-30 cm e ci restava
  const battuto=await page.evaluate(async()=>{ const H=window.__pallanuoto,Tiri=await import('/src/tiri.js'),A=H.teams[0],B=H.ball,R=H.regole,g=H.game,d=A.dir,gx=12.5*d,k=H.teams[1].players[0],c=A.players[4],V=k.mesh.g.position.constructor;
    const pos=n=>k.mesh.corpo.ossa[n].getWorldPosition(new V()),out=[];
    for(const [zT,zM,yM] of [[3.5,-1.3,.6],[-3.5,1.3,.6],[2,-1.3,.6],[-2,1.3,.35],[2,-1.3,.6],[1,-1.2,.7],[-1,1.2,.7],[1,-1.2,.7]]){ let e=null;
      for(let prova=0;prova<12&&!(e?.gol&&!e.tocco);prova++){      // gol pulito, non una palla che lui ha deviato e che entra lo stesso
        H.replay.interrompiReplay();Object.assign(g,{penalty:null,after:null,state:'play',possTeam:A,possT:g.time});H.fight.active=false;for(const t of H.teams)t.contro=null;B.tentativoPortiere=null;
        for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,tentativoPortiere:null});
        k.x=gx-d*.7;k.z=zT*.12;Object.assign(c,{x:gx-d*5.2,z:zT,fx:d,fz:0});R.giveBall(c);e={zT,testa:9,dopo:9,quando:0,petto:1,gol:0};
        for(let f=0;f<=150&&(!e.gol||f<e.gol+38);f++){ let i=0;for(const p of H.allPlayers)if(p!==c&&p!==k){p.x=-d*(4+(i%6)*1.4);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;i++;}
          g.shot=25;if(g.state!=='play'&&f<=60)g.state='play';c.vx=c.vz=0;c.decideT=9;Object.assign(c,{x:gx-d*5.2,z:zT});
          if(f===60){Tiri.launch(c,gx,yM,zM,.34,'shot',0);Object.assign(B,{distTiro:Math.hypot(5.2,zT),tipoTiro:'perimetro',crossZ:zM,shotPower:.9,angoloTiro:1,marcato:0,gkZ0:k.z,gkVz0:0,gkFuoriPosto:0,sorpresa:0,lob:false});}
          window.__passo();H.replay.interrompiReplay();if(f>60&&!e.gol&&B.contattoPortiere?.punto)e.tocco=1;if(f<69)continue;if(!e.gol&&g.state!=='play')e.gol=f;k.mesh.g.updateWorldMatrix(true,true);
          const t=pos('testa');for(const x of ['D','S']){const a=pos('avam'+x),m=pos('mano'+x);for(let u=0;u<=1;u+=.125){const L=t.distanceTo(a.clone().lerp(m,u));if(e.gol)e.dopo=Math.min(e.dopo,L);if(L<e.testa){e.testa=L;e.quando=f;}}}
          if(k.mesh.corpo.portiereVideo.modo==='tuffo')e.petto=Math.min(e.petto,Math.cos(k.mesh.corpo.portiereVideo.fronte-(k.team.dir>0?0:Math.PI))); } }
      out.push(e); }
    return out; });
  for(const e of battuto){ const chi=`gol sul palo lontano da ${e.zT} m`;console.log(JSON.stringify(e,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
    assert.ok(e.gol&&e.gol<82&&!e.tocco,`${chi}: la palla entra senza che la tocchi`);assert.ok(e.dopo>.36,`${chi}: dopo il gol il braccio è lontano dalla faccia (${(e.dopo*100).toFixed(0)} cm)`);
    // mentre cerca la palla la mano gli va davanti; con il portiere uscito di due metri nella v1.86 l'avambraccio passava a 17-26 cm dal centro della testa
    assert.ok(e.testa>.33,`${chi}: il braccio che cerca la palla non copre la faccia (${(e.testa*100).toFixed(0)} cm, fotogramma ${e.quando}, gol al ${e.gol})`);
    assert.ok(e.petto>.8,`${chi}: nel tuffo il petto resta verso il campo (${e.petto.toFixed(2)})`); }
  // lo schizzo nasce dove la mano tocca la palla: su una parata alta nessuna goccia parte davanti al viso
  const gocce=await page.evaluate(async()=>{const A=await import('/src/grafica/acqua-eventi.js'),m=A.gocceMesh.instanceMatrix.array,a=A.gocceMesh.geometry.attributes.aAlfa.array;
    for(let i=0;i<120;i++)A.aggiornaGocce(1/60);A.evento('parata',3,1.05,0,1);A.aggiornaGocce(1/600);const y=[];for(let i=0;i<a.length;i++)if(a[i]>0)y.push(m[i*16+13]);return y;});
  assert.ok(gocce.length>2&&gocce.length<9&&Math.min(...gocce)>.95,`schizzo della parata alta dalla mano: ${gocce.length} gocce da ${Math.min(...gocce).toFixed(2)} m`);
  assert.deepEqual(errori,[]);
  console.log('PASS portiere dal video: attesa, scivolata, tuffo, parata alta e gol sul palo lontano ai due lati');
}finally{ await browser.close();await server.close(); }
process.exit(0);

// v2.31, la parata a due mani (Ale, 28/12: «una vera e propria umiliazione per chi subisce e una goduria per chi para»; «il portiere la può bloccare o semplicemente
// parare a due mani con una respinta. E non tutti i tiri devono essere parati a due mani … il movimento è più lento»; «vale per tutto e non solo per i rigori»).
// Prima le regole senza browser, poi il gioco vero: tiro centrale lento bloccato, forte respinto, da vicino o nell'angolo mai a due mani; la palla resta fra i due
// palmi senza salti e con le giunture nei limiti (giunture.js), e quando è al sicuro il portiere esulta; nella serie la alza sopra la testa.
// Uso: node tests/due-mani-v231.mjs [--foto=cartella] [--dettagli]
import assert from 'node:assert/strict';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
globalThis.window??={};
const {presaConDueMani}=await import('../src/decisione-parata.js'),{DUE_MANI}=await import('../src/taratura.js'),{valutaAzione}=await import('../src/highlights.js'),{valoreRigore,trovaSfida}=await import('../src/allenamento.js');
const [piano,forte]=DUE_MANI.velocita;
assert.ok(presaConDueMani(piano)>=.85&&presaConDueMani(forte)<=.15,'piano si blocca, forte si respinge');
for(let v=5;v<30;v++)assert.ok(presaConDueMani(v+1)<=presaConDueMani(v),'più forte è, meno si blocca');
const parata=e=>valutaAzione({periodo:2,secondi:80,scarto:3,tipo:'parata',distanza:6,velocita:15,volo:.5,tuffo:.3,laterale:.3,altezza:.3,...e});
assert.ok(parata({dueMani:true,trattenuta:true})>parata({dueMani:true})&&parata({dueMani:true})>parata({}),'negli highlights: bloccata, poi respinta a due mani, poi una mano');
assert.deepEqual([valoreRigore('porta',{gol:true}),valoreRigore('porta',{gol:false}),valoreRigore('porta',{gol:false,dueMani:true}),valoreRigore('rigori',{gol:true}),valoreRigore('rigori',{gol:false,dueMani:true})],[0,1,2,1,0],'In porta: due mani vale 2');
assert.equal(trovaSfida('porta').massimo,20);
const FOTO=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),errori=[];
try{
  // due pagine: la partita con i suoi casi e la sfida «In porta», quella vera, dal menu
  const apri=async()=>{ const page=await browser.newPage({viewport:{width:640,height:360}});page.setDefaultTimeout(240000);page.on('pageerror',e=>errori.push(e.message));
    await page.addInitScript(()=>{ window.__caso=null;let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return window.__caso??(seed+.5)/4294967296;};window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;
      window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}?telecronaca=0`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});return page; };
  const page=await apri(),palestra=await apri();
  const {casi:r,riviste,rivista}=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),Tiri=await import('/src/tiri.js'),{leggiCorpo,misuraGiunture,fuoriGiunture}=await import('/src/grafica/giunture.js'),{raggioVistaPalla:RP}=await import('/src/grafica/dimensioni-palla.js');
    H.renderer.render=()=>{};H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();const g=H.game,B=H.ball,A=H.teams[0],D=H.teams[1],k=D.players[0],c=A.players[4];
    g.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;for(let i=0;i<240;i++)window.__passo();
    const d=A.dir,gx=12.5*d,V=k.mesh.g.position.clone().constructor,avvisi=[];H.cronaca.ascoltatori.push((tipo,_t,n)=>{ if(tipo==='parata'&&n?.extra?.esitoConfermato)avvisi.push([n.extra.nome||null,n.dettaglio]); });
    // un tiro da «x» m, verso z,y, che ci mette «tempo» s; il portiere legge bene; «mani» decide se la tiene (basso) o se la respinge (alto)
    const caso=(nome,{x,z=0,y=.6,tempo,mani=.02,rivede=false})=>{ H.replay.interrompiReplay();H.cronaca.svuota();Object.assign(g,{penalty:null,after:null,state:'play',possTeam:A,possT:g.time,rigoriFinali:null});H.fight.active=false;for(const t of H.teams)t.contro=null;avvisi.length=0;
      for(const p of H.allPlayers)Object.assign(p,{act:null,charging:false,girata:null,scarto:null,cut:null,stunUntil:0,excluded:false,vx:0,vz:0,oriz:0,tentativoPortiere:null,stamina:1,parataDaFesteggiare:null,grandeParata:null,fakedUntil:0,fintaLato:null,abboccaT:-9,saltoFinta:-9});
      const fuori=()=>{let i=0;for(const p of H.allPlayers)if(p!==c&&p!==k){p.x=(p.team===D?1:-1)*d*(1+(i%6)*.9);p.z=i<6?-8.6:8.6;p.vx=p.vz=0;p.act=null;i++;}};
      Object.assign(k,{x:gx-d*.7,z:0});Object.assign(c,{x:gx-d*x,z:0,fx:d,fz:0});H.regole.giveBall(c);
      const o={nome,passo:0,palmo:0,presa:false,dueMani:false,giunture:[],esulta:null,alza:0,tiene:null,parte:null,x0:null,avvisi:null,piano:null};let prima=null,t0=null,f0=0;
      for(let f=0;f<430;f++){ if(t0===null)fuori();g.shot=25;c.vx=c.vz=0;c.decideT=9;if(f<=40){Object.assign(c,{x:gx-d*x,z:0});k.x=gx-d*.7;k.z=k.vz=k.vx=0;}
        if(f===40){k.fakedUntil=0;window.__caso=.02;Tiri.launch(c,gx,y,z*d,tempo,'shot',0);Object.assign(B,{distTiro:x,tipoTiro:'teso',finteTiro:0,gkZ0:0,gkVz0:0,gkFuoriPosto:0,angoloTiro:1,liberato:false,shotPower:.7});if(rivede)registraTiroReplay(c,{tipo:'shot',distanza:x});}
        window.__passo();if(!rivede)H.replay.interrompiReplay();if(f===41){o.piano=!!k.tentativoPortiere?.dueMani;window.__caso=mani;}const C=B.contattoPortiere;
        if(f>41&&C&&t0===null){t0=C.t;f0=f;}
        if(t0!==null&&f===f0+2){window.__caso=null;Object.assign(o,{presa:!!C?.presa,dueMani:!!C.dueMani,parte:C.parte,v:+C.velocita.toFixed(1),x0:k.x});
        }
        if(t0===null)continue;const dt=(f-f0)/60,M=k.mesh.corpo,s=M.dueMani,tiene=s?.peso>0&&s.contatto===C;if(!tiene&&o.tiene===null&&dt>.1)o.tiene=+dt.toFixed(2);
        const palla=H.ball3d.position.clone();
        if(o.presa&&(tiene||dt<1.6)&&B.holder!==c&&B.holder===k&&dt>.02){ k.mesh.g.updateWorldMatrix(true,true);if(prima){const L=palla.distanceTo(prima);if(L>o.passo){o.passo=L;o.quando=+dt.toFixed(2);}}prima=palla;
          if(tiene&&s.peso===1&&dt>.12){for(const l of ['D','S'])o.palmo=Math.max(o.palmo,Math.abs(M.prese[l].getWorldPosition(new V()).distanceTo(palla)-RP));
            for(const G of fuoriGiunture(misuraGiunture(leggiCorpo(M))))if(!o.giunture.includes(G.quale))o.giunture.push(G.quale+' '+G.oltre);
            o.alza=Math.max(o.alza,palla.y-M.ossa.testa.getWorldPosition(new V()).y);}
        }else prima=null;
        const es=M.esultanzaRegistrata;if(es?.attivo&&es.parata&&o.esulta===null)o.esulta=[+dt.toFixed(2),B.holder===k?'in mano':'al sicuro',B.holder?.team===D];
      }
      window.__caso=null;o.avvisi=avvisi.slice();o.scivola=+Math.abs(k.x-(o.x0??k.x)).toFixed(2);return o; };
    const {elencoHighlights}=await import('/src/highlights.js'),{registraTiroReplay}=await import('/src/replay.js');
    const casi=[caso('bloccata',{x:7,tempo:.6}),caso('bloccata di lato',{x:7.5,z:.3,y:.65,tempo:.65}),caso('respinta',{x:8.5,tempo:.42,mani:.95}),caso('da vicino',{x:3,tempo:.16}),caso('nell’angolo',{x:7,z:1.15,y:.7,tempo:.5})];
    H.replay.forzaRegistrazione=true;const rivista=caso('rivista',{x:9,tempo:.42,rivede:true});
    return {casi,rivista:[rivista.v,rivista.presa,rivista.dueMani,Math.round(k.grandeParata?.valore??0)],riviste:elencoHighlights().map(a=>[a.fascia?.esito,Math.round(a.valore??a.punti??0)])};
  });
  // La sfida: il cerchio va sulla palla e lo slancio parte nel verde. La palla bloccata non cade in acqua: la tiene, la alza sopra la testa e il tentativo vale 2
  const sfida=await palestra.evaluate(async foto=>{ const H=window.__pallanuoto,g=H.game,B=H.ball,V=H.camera.position.constructor,{leggiCorpo,misuraGiunture,fuoriGiunture}=await import('/src/grafica/giunture.js'),{raggioVistaPalla:RP}=await import('/src/grafica/dimensioni-palla.js');
    const vero=H.renderer.render.bind(H.renderer),tasto=(c,giu)=>window.dispatchEvent(new KeyboardEvent(giu?'keydown':'keyup',{code:c,key:c,bubbles:true})),o={passo:0,palmo:0,alza:-1,giunture:[],foto:[]};H.renderer.render=()=>{};
    document.querySelector('#vHome [data-va="allenamento"]').click();document.querySelector('.sf-sfida[data-sfida="porta"]').click();for(let i=0;i<900&&!H.arcade.stato();i++)window.__passo();
    const A=g.arcade,P=A.tiratore,d=A.s.team.dir,k=A.gk,avvisi=[];Object.assign(P,{attesa:.3,palomba:false,potenza:.35,precisione:1,durata:1.09,bersaglio:{z:.25*d,y:.62}});H.cronaca.ascoltatori.push((tipo,_t,n)=>avvisi.push([tipo,n?.extra?.nome||n?.titolo||_t]));
    let f0=null,prima=null;for(let f=0;f<600&&!(f0!==null&&f-f0>85);f++){ const m=A.mira,x=m.z*d-.25,y=m.y-.62,mira=A.fase==='mira'&&A.inizio;tasto('ArrowRight',mira&&x<-.04);tasto('ArrowLeft',mira&&x>.04);tasto('ArrowUp',mira&&y<-.03);tasto('ArrowDown',mira&&y>.03);
      tasto('KeyK',mira&&H.arcade.stato()?.gambe?.fase==='verde'&&A.tenuto>1.2);if(B.state==='flight'&&B.shooter===A.s)window.__caso=.02;
      const C=B.contattoPortiere;if(C&&f0===null&&B.state==='dead'){f0=f;window.__caso=null;Object.assign(o,{presa:!!C.presa,dueMani:!!C.dueMani,v:+C.velocita.toFixed(1),stato:B.state});}
      const scatta=foto&&f0!==null&&(f-f0)%8===0;if(foto&&f0!==null)H.vista={pos:[k.x-k.team.dir*-2.6,.8,k.z+1.3],look:[k.x,.4,k.z],fov:38};if(scatta)H.renderer.render=vero;window.__passo();if(scatta){o.foto.push(H.renderer.domElement.toDataURL('image/jpeg',.85));H.renderer.render=()=>{};}
      if(f0===null)continue;const M=k.mesh.corpo,palla=H.ball3d.position.clone();k.mesh.g.updateWorldMatrix(true,true);if(prima)o.passo=Math.max(o.passo,palla.distanceTo(prima));prima=palla;
      if(f-f0>6){for(const l of ['D','S'])o.palmo=Math.max(o.palmo,Math.abs(M.prese[l].getWorldPosition(new V()).distanceTo(palla)-RP));o.alza=palla.y-M.ossa.testa.getWorldPosition(new V()).y;
        for(const G of fuoriGiunture(misuraGiunture(leggiCorpo(M))))if(!o.giunture.some(x=>x[0]===G.quale&&x[1]>=G.oltre))o.giunture=[...o.giunture.filter(x=>x[0]!==G.quale),[G.quale,+G.oltre.toFixed(1)]];}
    }
    return Object.assign(o,{esiti:g.sfida.esiti.slice(),punti:g.sfida.punti,avvisi:avvisi.map(a=>a.join(': '))}); },FOTO?1:0);
  if(FOTO){const fs=await import('node:fs');fs.mkdirSync(FOTO,{recursive:true});sfida.foto.forEach((f,i)=>fs.writeFileSync(path.join(FOTO,`due-mani-${String(i).padStart(2,'0')}.jpg`),Buffer.from(f.split(',')[1],'base64')));}delete sfida.foto;
  if(process.argv.includes('--dettagli'))for(const o of [...r,sfida])console.log(JSON.stringify(o));
  const [bloccata,lato,respinta,vicino,angolo]=r;
  for(const o of [bloccata,lato]){ const n=o.nome+': ';
    assert.ok(o.piano&&o.dueMani&&o.presa&&o.parte==='mano',n+'la prende con tutte e due le mani '+JSON.stringify(o));assert.deepEqual(o.avvisi,[['Parata a due mani!','a due mani!']],n+'la notifica ha il suo nome');
    assert.ok(o.palmo<.07,n+`i due palmi restano sulla palla (${o.palmo.toFixed(3)} m)`);assert.ok(o.passo<.22,n+`la palla non salta, nemmeno quando rilancia (${o.passo.toFixed(2)} m in un fotogramma)`);
    assert.ok(o.tiene>.8&&o.tiene<1.25,n+'la tiene davanti al petto e poi la rimette in gioco: '+o.tiene);assert.deepEqual(o.giunture,[],n+'giunture nei limiti di una persona');
    assert.ok(o.esulta&&o.esulta[1]==='al sicuro'&&o.esulta[2]&&o.esulta[0]>1&&o.esulta[0]<8,n+'esulta quando la palla è di un compagno: '+o.esulta); }
  assert.ok(respinta.dueMani&&!respinta.presa,'il tiro forte: due mani, ma respinto');assert.deepEqual(respinta.avvisi,[[null,'respinta a due mani']]);
  if(process.argv.includes('--dettagli'))console.log(JSON.stringify([rivista,riviste]));
  assert.ok(riviste.some(x=>x[0]==='PARATA A DUE MANI'),'è fra le azioni da rivedere a fine tempo: '+JSON.stringify(riviste));
  assert.ok(vicino.parte&&!vicino.piano&&!vicino.dueMani,'da vicino non c’è il tempo: para con una mano, la testa o il petto');assert.ok(!angolo.piano&&!angolo.dueMani,'nell’angolo ci va con una mano');
  assert.ok(sfida.presa&&sfida.dueMani,'In porta: cerchio sulla palla e slancio nel verde, bloccata a due mani '+JSON.stringify(sfida));assert.deepEqual([sfida.esiti,sfida.punti],[[2],2],'vale 2');assert.ok(sfida.avvisi.includes('rigore: Parato a due mani'),sfida.avvisi.join());
  assert.ok(sfida.passo<.1&&sfida.palmo<.07&&sfida.alza>.4,`nella serie non gli cade: la tiene e la alza sopra la testa (${sfida.alza.toFixed(2)} m)`);
  assert.deepEqual(sfida.giunture.filter(x=>!/^(anca|ginocchio|caviglia|gambe)/.test(x[0])),[],'braccia, polsi, collo e busto nei limiti');
  assert.deepEqual(errori,[]);
  console.log(`PASS parata a due mani: bloccata, respinta, da vicino e nell’angolo; tenuta ${bloccata.tiene} s, esultanza dopo ${bloccata.esulta[0]} s, nella sfida vale 2 e la alza`);
}finally{ await browser.close();await server.close(); }
process.exit(0);

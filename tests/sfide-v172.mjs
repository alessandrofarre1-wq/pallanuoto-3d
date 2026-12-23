// Training center (v1.72): le altre nove sfide. Prima quanto vale un gol in ciascuna. Poi nel gioco vero, con i comandi della partita: la
// scena parte come deve, il gesto richiesto vale doppio, chi difende vince con la palla recuperata o con il tempo e perde con il gol subito
// o con il fallo. Alla fine l'elenco si riapre sulla sfida appena giocata e la partita non porta tracce.
// Uso: node tests/sfide-v172.mjs [--foto=cartella]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { SFIDE, esitoGolSfida, trovaSfida, valoreGol } from '../src/allenamento.js';
import { ALLENAMENTO as A } from '../src/taratura.js';
const foto=process.argv.find(a=>a.startsWith('--foto='))?.slice(7);if(foto)fs.mkdirSync(foto,{recursive:true});

// ---------- quanto vale un gol ----------
const vale=(id,S={},portiere={})=>[valoreGol({id,t0:5,...S},portiere),esitoGolSfida({id,t0:5,fase:'gioco',punti:0,totale:trovaSfida(id).tentativi,...S},portiere)];
assert.deepEqual(vale('finta',{}, {abboccaT:6}),[2,'2 punti']);assert.deepEqual(vale('finta',{},{abboccaT:4}),[1,'1 punto · senza finta']);
assert.deepEqual(vale('volo',{gesto:{volo:true}}),[2,'2 punti · al volo']);assert.equal(vale('volo',{gesto:{volo:false}})[0],1);assert.equal(vale('volo')[0],1);
assert.deepEqual(vale('palombella',{gesto:{lob:true}}),[2,'2 punti']);assert.equal(vale('palombella',{gesto:{lob:false}})[0],1);
assert.deepEqual(vale('schemi',{schema:true}),[2,'2 punti · dallo schema']);assert.equal(vale('schemi')[0],1);
assert.deepEqual(vale('centro',{dallaBoa:true}),[2,'2 punti']);assert.deepEqual(vale('centro'),[0,'0 punti · non è passata dalla boa']);
assert.deepEqual(vale('alza'),[1,'1 su 10']);assert.deepEqual(vale('boa'),[2,'2 punti']);
assert.equal(esitoGolSfida({id:'meno',fase:'gioco',punti:0,totale:5},{},1),'gol subito');assert.equal(esitoGolSfida(null,{}),null,'in partita la scritta resta il punteggio');
for(const s of SFIDE)assert.ok(s.massimo===s.tentativi*(s.punti?2:1)&&s.cosa.length<=46&&s.obiettivo.length<=60,`${s.id}: massimo giusto e testi corti`);

// ---------- nel gioco ----------
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null}});
await server.listen();
let browser;
try{
  browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await (await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:foto?2:1})).newPage(),errori=[];
  page.setDefaultTimeout(60000);page.on('pageerror',e=>errori.push(e.message));page.on('console',m=>{ if(m.type()==='error')errori.push(m.text()); });
  await page.addInitScript(()=>{
    let seed=41;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__ritmo=1;window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};
    window.__passi=n=>{ for(let i=0;i<n;i++){window.__now+=1000/60;window.__raf(window.__now);} };
    window.__finche=(f,max=1500)=>{ let n=0;while(!f()&&n<max){window.__passi(1);n++;} if(n>=max)throw new Error('mai successo: '+f);return n; };
    window.__tasto=(c,giu)=>window.dispatchEvent(new KeyboardEvent(giu?'keydown':'keyup',{code:c,key:c,bubbles:true}));
    window.__tocca=(c,n=4)=>{ window.__tasto(c,true);window.__passi(n);window.__tasto(c,false);window.__passi(1); };
  });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  await page.addStyleTag({content:'#menu *,.vista{animation:none!important;transition:none!important}'});
  await page.evaluate(async()=>{ const H=window.__pallanuoto;window.__disegna=H.renderer.render.bind(H.renderer);H.senzaCorpi=true;H.senzaDisegno=true;H.renderer.render=()=>{};
    window.M=Object.fromEntries(await Promise.all(['stato','entrate','tiri','ia','chiamate-attacco'].map(async n=>[n,await import(`/src/${n}.js`)]))); });
  const scatto=async nome=>{ if(!foto)return;
    await page.evaluate(()=>{ const H=window.__pallanuoto,c=H.renderer.domElement;H.senzaCorpi=H.senzaDisegno=false;H.renderer.render=window.__disegna;window.__passi(1);H.__ridisegna();
      const i=new Image();i.id='fotoProva';i.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';i.src=c.toDataURL('image/jpeg',.92);c.after(i);H.senzaCorpi=H.senzaDisegno=true;H.renderer.render=()=>{};return i.decode(); });
    await page.screenshot({path:path.join(foto,nome+'.png')});await page.evaluate(()=>document.getElementById('fotoProva')?.remove()); };
  await page.locator('#vHome [data-va="allenamento"]').tap();
  const avvia=async id=>{ await page.evaluate(id=>{ document.querySelector(`.sf-sfida[data-sfida="${id}"]`).click();window.__finche(()=>window.__pallanuoto.game.sfida.fase==='gioco'); },id); };
  const prossimo=()=>page.evaluate(()=>{ const G=window.__pallanuoto.game,n=G.sfida.tentativo;window.__finche(()=>G.sfida.tentativo>n&&G.sfida.fase==='gioco',900); });
  const S=()=>page.evaluate(()=>{ const {game:G,ball:B}=window.__pallanuoto,{teams:[t,o],ctrl}=window.M.stato,s=G.sfida,meta=p=>12.5-t.dir*p.x;
    return {...s,giro:null,libero:null,fermi:s.fermi?.size,schiera:null,mio:null,autore:null,stato:G.state,shot:G.shot,
      palla:B.holder?{i:B.holder.i,nostra:B.holder.team===t,mio:B.holder===ctrl,m:meta(B.holder),libero:B.holder.freeThrow}:null,ctrl:ctrl&&{nostro:ctrl.team===t,m:meta(ctrl),x:ctrl.x},
      portiere:{m:meta(o.players[0]),z:o.players[0].z},espulsi:[t,o].map(q=>q.players.filter(p=>p.excluded).length),def:o.defPlay,
      davanti:t.players.filter(p=>!p.isGK&&!p.excluded&&t.dir*p.x<t.dir*(B.holder||B).x-1).length,schemi:!document.getElementById('chiamateAttacco').hidden,cronaca:document.getElementById('cronaca').innerText}; });
  const segna=(di=0)=>page.evaluate(di=>{ const H=window.__pallanuoto,t=H.teams[di],B=H.ball;B.shooter=B.holder?.team===t?B.holder:t.players[3];B.holder=null;B.state='flight';H.regole.goalScored(t);window.__passi(2); },di);
  const dai=(di,i)=>page.evaluate(([di,i])=>{ const H=window.__pallanuoto;H.regole.giveBall(H.teams[di].players[i]);window.__passi(2); },[di,i]);
  const esci=async()=>{ await page.evaluate(()=>{ window.__tocca('KeyP',2);document.getElementById('esciPartita').click(); }); };
  // un gol vero dopo il gesto: il portiere si toglie di mezzo, così conta solo che cosa si è fatto
  const senzaPortiere=()=>page.evaluate(()=>{ const g=window.M.stato.teams[1].players[0];g.excluded=true;g.exclUntil=1e9;g.z=9; });

  // --- Tiro al volo: PASSA a chi è dall'altra parte, TIRO mentre la palla è in volo ---
  await avvia('volo');let s=await S();await scatto('volo');
  assert.deepEqual([s.fermi,s.palla.mio,s.palla.nostra],[10,true,true]);assert.ok(s.palla.m>5&&s.palla.m<7.5&&s.portiere.m<1.3,'il portiere resta fra i pali');
  await senzaPortiere();
  await page.evaluate(()=>{ const {ball:B}=window.__pallanuoto;window.__passi(10);window.__tocca('KeyD');window.__finche(()=>B.state==='flight'&&B.kind==='pass',60);window.__tocca('KeyK');window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',400); });
  s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[2],'gol'],'tiro al volo: due punti '+JSON.stringify(s.gesto));assert.match(s.cronaca,/2 punti · al volo/);
  await prossimo();await senzaPortiere();
  await page.evaluate(()=>{ const {ball:B,game:G}=window.__pallanuoto;window.__passi(10);const da=window.M.stato.ctrl;window.__tocca('KeyD');window.__finche(()=>B.holder&&B.holder!==da&&B.holdTime>.4,300);window.__tocca('KeyK',20);window.__finche(()=>G.sfida.fase==='esito',400); });
  s=await S();assert.deepEqual(s.esiti,[2,1],'ricevuta e poi tirata: un punto');
  // PASSA e TIRO toccati uno dopo l'altro, con la palla ancora in mano a chi passa: è lo stesso tiro al volo
  await prossimo();await senzaPortiere();
  await page.evaluate(()=>{ window.__passi(10);window.__tocca('KeyD',3);window.__tocca('KeyK',3);if(window.__pallanuoto.ball.state!=='held')throw new Error('la palla è già partita');window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',400); });
  s=await S();assert.equal(s.gesto.volo,true,'TIRO subito dopo PASSA');assert.equal(s.esiti[2],2);await esci();

  // --- Palombella: il portiere comincia fuori dai pali; PALOMB. compare e vale doppio ---
  await avvia('palombella');s=await S();await scatto('palombella');assert.ok(s.portiere.m>2.3&&s.palla.m>8&&s.fermi===11,JSON.stringify(s.portiere));
  await page.evaluate(()=>{ window.__tasto('ArrowRight',true);window.__finche(()=>window.M.stato.ctrl?.qte?.tipo==='lob'&&12.5-Math.abs(window.M.stato.ctrl.x)<6.5,400);window.__tasto('ArrowRight',false);
    const g=window.M.stato.teams[1].players[0];g.z=8;window.__tocca('KeyL');window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',500); });
  s=await S();assert.equal(s.gesto.lob,true);assert.ok(s.esiti[0]===2||s.ultimoMotivo==='persa','palombella: due punti o fuori');await prossimo();
  await page.evaluate(()=>{ const B=window.__pallanuoto.ball;B.holdTime=1; });await page.evaluate(()=>window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',700));assert.equal((await S()).ultimoMotivo,'tempo');await esci();

  // --- Alza e tira: tiro libero vero da fuori dei 6 metri; la levetta tenuta al fischio è la mira, chi nuota ha battuto ---
  await avvia('alza');s=await S();await scatto('alza');assert.ok(s.palla.libero&&s.palla.m>6.2&&s.palla.m<7.5&&Math.abs(s.portiere.z)>.8,JSON.stringify([s.palla,s.portiere]));assert.equal(s.fermi,10);
  await page.evaluate(()=>{ window.__tasto('ArrowUp',true);window.__passi(12); });s=await S();assert.ok(s.palla.libero,'mirare al fischio non è battere');
  await page.evaluate(()=>{ window.__tocca('KeyK');window.__finche(()=>window.__pallanuoto.ball.kind==='shot'&&window.__pallanuoto.ball.state==='flight',60);window.__tasto('ArrowUp',false);window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',400); });
  s=await S();assert.ok(['gol','persa'].includes(s.ultimoMotivo),s.ultimoMotivo);await prossimo();
  await page.evaluate(()=>{ window.__tasto('ArrowUp',true);window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',120);window.__tasto('ArrowUp',false); });s=await S();
  assert.deepEqual([s.ultimoMotivo,s.esiti[1]],['battuta',0]);assert.match(s.cronaca,/Hai nuotato/);await esci();

  // --- Beduina e sciarpa: boa spalle alla porta con il marcatore; gol 2, espulsione guadagnata 1 ---
  await avvia('boa');s=await S();await scatto('boa');assert.ok(s.palla.mio&&s.palla.m<3.2&&s.fermi===10,JSON.stringify(s.palla));
  assert.ok(await page.evaluate(()=>{ window.__passi(3);return window.M.tiri.diSchiena(window.M.tiri.shotKind(window.M.stato.ctrl))&&window.M.stato.fight.active; }),'si tira di spalle, nella lotta');
  await segna();assert.deepEqual((await S()).esiti,[2]);await prossimo();
  await page.evaluate(()=>{ const {fight,teams}=window.M.stato;window.__passi(5);window.__pallanuoto.regole.exclude(fight.def||teams[1].players[1],window.M.stato.ctrl,'prova','centro');window.__passi(2); });
  s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[2,1],'espulsione']);assert.match(s.cronaca,/Espulsione guadagnata/);await prossimo();assert.deepEqual((await S()).espulsi,[0,0]);await esci();

  // --- Contrasto: tocca con calma e non tira; fermo a guardare tira; tre tocchi di fila sono fallo; palla rubata due punti ---
  await avvia('contrasto');s=await S();await scatto('contrasto');assert.ok(s.difendi&&!s.palla.nostra&&s.ctrl.nostro&&s.fermi===10,JSON.stringify(s));
  await page.evaluate(()=>window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',400));s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[0],'tiro'],'lasciato solo, tira');
  await prossimo();
  // il difensore resta addosso; un tocco ogni secondo tiene la pressione senza arrivare al terzo in un secondo e mezzo
  const addosso=ogni=>page.evaluate(ogni=>{ const {game:G,ball:B}=window.__pallanuoto;let n=0;while(G.sfida.fase==='gioco'&&n<1200){ const h=B.holder,c=window.M.stato.ctrl;if(h&&h.team!==c.team){ c.x=h.x+c.team.dir*-.9;c.z=h.z; }
    window.__tasto('KeyD',n%ogni<3);window.__passi(1);n++; } window.__tasto('KeyD',false);return n; },ogni);
  const n=await addosso(58);s=await S();assert.ok(s.esiti[1]>=1&&['fermato','rubata'].includes(s.ultimoMotivo),`${s.ultimoMotivo} dopo ${n/60} s`);
  await prossimo();await addosso(14);s=await S();assert.deepEqual([s.esiti[2],s.ultimoMotivo],[0,'fallo'],'tre tocchi di fila');
  await prossimo();await dai(0,6);s=await S();assert.deepEqual([s.esiti[3],s.ultimoMotivo],[2,'rubata']);await esci();

  // --- Uomo in meno: cinque contro sei per diciotto secondi; si resiste, si recupera o si subisce ---
  await avvia('meno');s=await S();await scatto('meno');assert.deepEqual([s.espulsi,s.palla.nostra,s.ctrl.nostro],[[1,0],false,true]);assert.ok(s.shot>17&&s.shot<=18);assert.match(await page.locator('#hud').innerText(),/6 c 5/);
  await segna(1);s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[0],'subito']);assert.match(s.cronaca,/gol subito/);await prossimo();
  await dai(0,0);s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[0,1],'recuperata']);await prossimo();
  const passi=await page.evaluate(()=>{ const H=window.__pallanuoto;return window.__finche(()=>{ if(H.game.sfida.fase==='gioco'&&H.ball.holder?.team!==H.teams[1]||H.ball.holdTime>.5)H.regole.giveBall(H.teams[1].players[H.ball.holder?.i===4?5:4]);return H.game.sfida.fase==='esito'; },1400); });
  s=await S();assert.ok(s.ultimoMotivo==='resistito'&&s.esiti[2]===1&&Math.abs(passi/60-18)<1.5,`${s.ultimoMotivo} dopo ${passi/60} s`);await esci();

  // --- Rientro in difesa: uno contro due, poi due contro tre; si guida chi è rimasto dietro ---
  await avvia('rientro');s=await S();await scatto('rientro');assert.deepEqual([s.dettaglio,s.davanti,s.palla.nostra],['1 contro 2',1,false]);assert.ok(s.ctrl.m>17,'si guida il difensore davanti alla nostra porta');
  assert.ok(await page.evaluate(()=>!!window.M.stato.teams[1].contro&&!window.M.stato.teams[0].contro));await dai(0,1);assert.deepEqual((await S()).esiti,[1]);await prossimo();s=await S();assert.deepEqual([s.dettaglio,s.davanti],['2 contro 3',2]);await esci();

  // --- Schemi: le chiamate sono pronte subito; servire chi si libera vale doppio; ogni volta altri tre schemi ---
  await avvia('schemi');await page.evaluate(()=>window.__passi(4));s=await S();await scatto('schemi');assert.ok(s.schemi&&s.palla.mio&&s.palla.i===4&&s.def===2,JSON.stringify(s));
  const nomi=()=>page.evaluate(()=>[...document.querySelectorAll('#chiamateAttacco button')].map(b=>b.dataset.chiamata));const primi=await nomi();assert.equal(primi.length,3);
  const servito=await page.evaluate(()=>{ const {game:G,ball:B}=window.__pallanuoto,{teams:[t]}=window.M.stato;let presi=0;
    for(let k=0;k<4&&!presi;k++){ if(k){ window.__finche(()=>G.sfida.tentativo>k&&G.sfida.fase==='gioco',2400);window.__passi(3); }
      const n=[...document.querySelectorAll('#chiamateAttacco button')].findIndex(b=>!b.disabled&&b.classList.contains('giusto')&&['U','T','I','G','V'].includes(b.dataset.chiamata));if(n>=0)window.__tocca(['KeyQ','KeyW','KeyE'][n]);
      for(let i=0;i<500&&G.sfida.fase==='gioco';i++){ if(G.sfida.libero&&B.holder?.team===t&&!window.M.stato.ctrl.act)window.__tocca('KeyD');else window.__passi(1);if(G.sfida.schema&&B.holder?.team===t){ presi=k+1;break; } }
      if(!presi&&G.sfida.fase==='gioco')window.__pallanuoto.regole.giveBall(window.M.stato.teams[1].players[3]); }
    return presi; });
  assert.ok(servito>0,'uno schema libera un compagno e lo si serve');await segna();s=await S();assert.equal(s.esiti.at(-1),2);assert.match(s.cronaca,/dallo schema/);
  await prossimo();await page.evaluate(()=>window.__passi(4));const dopo=await nomi();assert.notDeepEqual(dopo,primi,'a rotazione: '+primi+' poi '+dopo);await esci();

  // --- Palla alla boa: conta solo passando dal centro ---
  await avvia('centro');s=await S();await scatto('centro');assert.ok(s.palla.mio&&!s.dallaBoa);
  await segna();s=await S();assert.deepEqual(s.esiti,[0]);assert.match(s.cronaca,/non è passata dalla boa/);await prossimo();
  const boa=await page.evaluate(()=>window.M.entrate.centroAttacco(window.M.stato.teams[0]).i);await dai(0,boa);assert.equal((await S()).dallaBoa,true);await segna();assert.deepEqual((await S()).esiti,[0,2]);
  await prossimo();assert.equal((await S()).def,1,'la terza volta la difesa è a zona');await esci();

  // --- L'elenco si riapre sulla sfida appena giocata; la partita dopo non porta tracce ---
  const carta=await page.locator('.sf-sfida[data-sfida="centro"]').boundingBox();assert.ok(carta.y>=0&&carta.y+carta.height<=390,'la sfida giocata è sotto gli occhi');await page.evaluate(()=>window.__passi(2));if(foto)await page.screenshot({path:path.join(foto,'ritorno.png')});
  await page.locator('#vAllenamento [data-home]').click();
  assert.deepEqual(await page.evaluate(()=>{ const H=window.__pallanuoto;H.scegliSquadre('ITA','ESP');document.getElementById('goBtn').click();window.__passi(400);return [H.game.sfida,H.game.state,H.allPlayers.filter(p=>p.excluded).length,H.teams[0].rotazioneChiamate]; }),[null,'play',0,null]);
  assert.deepEqual(errori,[]);
  console.log('OK training center v1.72: le altre nove sfide');
}finally{ await browser?.close();await server.close(); }

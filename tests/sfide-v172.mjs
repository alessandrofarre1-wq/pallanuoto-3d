// Training center (v1.72): le altre nove sfide, e Palla a fianco (v1.76). Prima quanto vale un gol in ciascuna. Poi nel gioco vero, con i comandi della partita: la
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
assert.deepEqual(vale('emme',{gesto:{metri:3.4}}),[2,'2 punti']);assert.deepEqual(vale('emme',{gesto:{metri:6.2}}),[1,'1 punto · da lontano']);      // v1.83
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
    const acqua=window.__pallanuoto.allPlayers.filter(p=>p.mesh.g.visible);      // v1.76: quanti atleti ci sono in acqua, e quanti portieri
    return {...s,acqua:`${acqua.filter(p=>!p.isGK).length}+${acqua.filter(p=>p.isGK).length}p`,giro:null,libero:null,fermi:s.fermi?.size,schiera:null,mio:null,autore:null,stato:G.state,shot:G.shot,
      palla:B.holder?{i:B.holder.i,nostra:B.holder.team===t,mio:B.holder===ctrl,m:meta(B.holder),libero:B.holder.freeThrow}:null,ctrl:ctrl&&{nostro:ctrl.team===t,m:meta(ctrl),x:ctrl.x},
      portiere:{m:meta(o.players[0]),z:o.players[0].z},espulsi:[t,o].map(q=>q.players.filter(p=>p.excluded).length),def:o.defPlay,
      davanti:t.players.filter(p=>!p.isGK&&!p.excluded&&!p.uscendo&&t.dir*p.x<t.dir*(B.holder||B).x-1).length,schemi:!document.getElementById('chiamateAttacco').hidden,cronaca:document.getElementById('cronaca').innerText}; });
  const segna=(di=0)=>page.evaluate(di=>{ const H=window.__pallanuoto,t=H.teams[di],B=H.ball;B.shooter=B.holder?.team===t?B.holder:t.players[3];B.holder=null;B.state='flight';H.regole.goalScored(t);window.__passi(2); },di);
  const dai=(di,i)=>page.evaluate(([di,i])=>{ const H=window.__pallanuoto;H.regole.giveBall(H.teams[di].players[i]);window.__passi(2); },[di,i]);
  const esci=async()=>{ await page.evaluate(()=>{ window.__tocca('KeyP',2);document.getElementById('esciPartita').click(); }); };
  // un gol vero dopo il gesto: il portiere si toglie di mezzo, così conta solo che cosa si è fatto
  const senzaPortiere=()=>page.evaluate(()=>{ const g=window.M.stato.teams[1].players[0];g.excluded=true;g.exclUntil=1e9;g.z=9; });

  // --- Tiro al volo: PASSA a chi è dall'altra parte, TIRO mentre la palla è in volo ---
  await avvia('volo');let s=await S();await scatto('volo');
  assert.deepEqual([s.fermi,s.acqua,s.palla.mio,s.palla.nostra],[11,'2+1p',true,true]);assert.ok(s.palla.m>5&&s.palla.m<7.5&&s.portiere.m<1.3,'il portiere resta fra i pali');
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
  await avvia('palombella');s=await S();await scatto('palombella');assert.ok(s.portiere.m>2.3&&s.palla.m>8&&s.acqua==='1+1p',JSON.stringify(s.portiere));
  await page.evaluate(()=>{ window.__tasto('ArrowRight',true);window.__finche(()=>window.M.stato.ctrl?.qte?.tipo==='lob'&&12.5-Math.abs(window.M.stato.ctrl.x)<6.5,400);window.__tasto('ArrowRight',false);
    const g=window.M.stato.teams[1].players[0];g.z=8;window.__tocca('KeyL');window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',500); });
  s=await S();assert.equal(s.gesto.lob,true);assert.ok(s.esiti[0]===2||s.ultimoMotivo==='persa','palombella: due punti o fuori');await prossimo();
  await page.evaluate(()=>{ const B=window.__pallanuoto.ball;B.holdTime=1; });await page.evaluate(()=>window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',700));assert.equal((await S()).ultimoMotivo,'tempo');await esci();

  // --- Alza e tira: tiro libero vero da fuori dei 6 metri; la levetta tenuta al fischio è la mira, chi nuota ha battuto ---
  await avvia('alza');s=await S();await scatto('alza');assert.ok(s.palla.libero&&s.palla.m>6.2&&s.palla.m<7.5&&Math.abs(s.portiere.z)>.8,JSON.stringify([s.palla,s.portiere]));assert.equal(s.acqua,'2+1p');
  await page.evaluate(()=>{ window.__tasto('ArrowUp',true);window.__passi(12); });s=await S();assert.ok(s.palla.libero,'mirare al fischio non è battere');
  await page.evaluate(()=>{ window.__tocca('KeyK');window.__finche(()=>window.__pallanuoto.ball.kind==='shot'&&window.__pallanuoto.ball.state==='flight',60);window.__tasto('ArrowUp',false);window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',400); });
  s=await S();assert.ok(['gol','persa'].includes(s.ultimoMotivo),s.ultimoMotivo);await prossimo();
  await page.evaluate(()=>{ window.__tasto('ArrowUp',true);window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',120);window.__tasto('ArrowUp',false); });s=await S();
  assert.deepEqual([s.ultimoMotivo,s.esiti[1]],['battuta',0]);assert.match(s.cronaca,/Hai nuotato/);await esci();

  // --- Beduina e sciarpa: boa spalle alla porta con il marcatore; gol 2, espulsione guadagnata 1 ---
  await avvia('boa');s=await S();await scatto('boa');assert.ok(s.palla.mio&&s.palla.m<3.2&&s.acqua==='2+1p',JSON.stringify(s.palla));
  assert.ok(await page.evaluate(()=>{ window.__passi(3);return window.M.tiri.diSchiena(window.M.tiri.shotKind(window.M.stato.ctrl))&&window.M.stato.fight.active; }),'si tira di spalle, nella lotta');
  await segna();assert.deepEqual((await S()).esiti,[2]);await prossimo();
  await page.evaluate(()=>{ const {fight,teams}=window.M.stato;window.__passi(5);window.__pallanuoto.regole.exclude(fight.def||teams[1].players[1],window.M.stato.ctrl,'prova','centro');window.__passi(2); });
  s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[2,1],'espulsione']);assert.match(s.cronaca,/Espulsione guadagnata/);await prossimo();assert.deepEqual((await S()).espulsi,[0,0]);await esci();

  // --- Contrasto: tocca con calma e non tira; fermo a guardare tira; il terzo tocco di fila dalla parte sbagliata è fallo; palla rubata due punti ---
  await avvia('contrasto');s=await S();await scatto('contrasto');assert.ok(s.difendi&&!s.palla.nostra&&s.ctrl.nostro&&s.acqua==='2+1p',JSON.stringify(s));
  await page.evaluate(()=>window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',400));s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[0],'tiro'],'lasciato solo, tira');
  await prossimo();
  // il difensore resta addosso; un tocco ogni secondo tiene la pressione senza arrivare al terzo in un secondo e mezzo
  const addosso=(ogni,lontano=false)=>page.evaluate(({ogni,lontano})=>{ const {game:G,ball:B}=window.__pallanuoto;let n=0;while(G.sfida.fase==='gioco'&&n<1200){ const h=B.holder,c=window.M.stato.ctrl;if(h&&h.team!==c.team){ c.x=h.x+c.team.dir*-.9;c.z=h.z;
      if(lontano&&h.ballW){ const l=Math.sign((h.ballW[0]-h.x)*-h.fz+(h.ballW[2]-h.z)*h.fx)||1;c.x=h.x+h.fz*l*.9;c.z=h.z-h.fx*l*.9; } }      // v2.58: dalla parte opposta alla palla
    window.__tasto('KeyD',n%ogni<3);window.__passi(1);n++; } window.__tasto('KeyD',false);return n; },{ogni,lontano});
  const n=await addosso(58);s=await S();assert.ok(s.esiti[1]>=1&&['fermato','rubata'].includes(s.ultimoMotivo),`${s.ultimoMotivo} dopo ${n/60} s`);
  await prossimo();await addosso(14,true);s=await S();assert.deepEqual([s.esiti[2],s.ultimoMotivo],[0,'fallo'],'tre tocchi di fila dalla parte sbagliata');
  await prossimo();await dai(0,6);s=await S();assert.deepEqual([s.esiti[3],s.ultimoMotivo],[2,'rubata']);await esci();

  // --- Palla a fianco (v1.76): si nuota accanto a chi scende; bordo oro su CONTRASTA e anello sulla palla nel momento giusto, un tocco e la palla si stacca ---
  await avvia('fianco');s=await S();await scatto('fianco');assert.ok(s.difendi&&!s.palla.nostra&&s.ctrl.nostro&&s.acqua==='2+1p'&&Math.abs(s.palla.m-10.5)<.3,JSON.stringify(s));
  // chi difende resta alla sua altezza; tocca = quando toccare CONTRASTA (true nel momento giusto, false nel momento sbagliato)
  const accanto=giusto=>page.evaluate(async giusto=>{ const {game:G,ball:B}=window.__pallanuoto,F=await import('/src/palla-a-fianco.js'),St=window.M.stato,{passMark}=await import('/src/grafica/scena.js'),tasto=document.querySelector('.tb[data-b="pass"]');
    const r={oro:0,anello:0,spento:0,esito:null};let n=0;St.ctrl.s={...St.ctrl.s,dif:99};if(giusto&&B.holder)B.holder.s={...B.holder.s,frz:40,pas:40};
    while(G.sfida.fase==='gioco'&&n++<400){ const h=B.holder,c=St.ctrl;if(!h){ r.esito='staccata';r.stato=B.state;r.pos=[B.x-c.x,B.z-c.z].map(v=>Math.abs(v));break; }
      Object.assign(c,{x:h.x+h.fx*.2-h.fz*.85,z:h.z+h.fz*.2+h.fx*.85,vx:h.vx,vz:h.vz,fx:h.fx,fz:h.fz,oriz:h.oriz});
      const ora=tasto.classList.contains('ora');if(F.momentoFianco(c,h)&&ora){ r.oro++;if(passMark.visible)r.anello++; }else if(!ora)r.spento++;
      const a=F.affiancato(c,h),scoperta=a&&F.pallaScoperta(h,a);if(a&&n>30&&scoperta===giusto&&(giusto?ora:F.braccioVicino(h,a.lato)>.8)&&!c.manoFianco){ window.__tocca('KeyD',2);if(c.manoFianco&&B.holder){ if(!giusto){ r.esito='disturbo';break; } Object.assign(c,{manoFianco:null,colpi:[],tackleCD:0}); } continue; }      // nel momento giusto riesce quasi sempre: se no si riprova
      window.__passi(1); }
    return r; },giusto);
  let f=await accanto(true);assert.equal(f.esito,'staccata',JSON.stringify(f));assert.ok(f.oro>3&&f.anello>3&&f.spento>3,'il segnale si accende e si spegne '+JSON.stringify(f));
  await page.evaluate(()=>{ const {game:G,ball:B}=window.__pallanuoto,c=window.M.stato.ctrl;window.__finche(()=>{ if(B.state==='free'&&Math.hypot(B.x-c.x,B.z-c.z)>.3){ c.x=B.x;c.z=B.z; }return G.sfida.fase==='esito'; },300); });
  s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[2],'rubata']);assert.match(s.cronaca,/rubata/i);await prossimo();
  f=await accanto(false);assert.equal(f.esito,'disturbo','la mano trova il braccio');assert.equal((await S()).palla.nostra,false);
  await dai(0,6);await prossimo();await page.evaluate(()=>window.__finche(()=>window.__pallanuoto.game.sfida.fase==='esito',700));s=await S();assert.deepEqual([s.esiti[2],s.ultimoMotivo],[0,'tiro'],'lasciato solo arriva e tira');await esci();

  // --- Uomo in meno: cinque contro sei per diciotto secondi; si resiste, si recupera o si subisce ---
  await avvia('meno');s=await S();await scatto('meno');assert.deepEqual([s.espulsi,s.palla.nostra,s.ctrl.nostro,s.acqua],[[1,0],false,true,'12+2p']);assert.ok(s.shot>17&&s.shot<=18);assert.match(await page.locator('#hud').innerText(),/6 c 5/);
  await segna(1);s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[0],'subito']);assert.match(s.cronaca,/gol subito/);await prossimo();
  await dai(0,0);s=await S();assert.deepEqual([s.esiti,s.ultimoMotivo],[[0,1],'recuperata']);await prossimo();
  const passi=await page.evaluate(()=>{ const H=window.__pallanuoto;return window.__finche(()=>{ if(H.game.sfida.fase==='gioco'&&H.ball.holder?.team!==H.teams[1]||H.ball.holdTime>.5)H.regole.giveBall(H.teams[1].players[H.ball.holder?.i===4?5:4]);return H.game.sfida.fase==='esito'; },1400); });
  s=await S();assert.ok(s.ultimoMotivo==='resistito'&&s.esiti[2]===1&&Math.abs(passi/60-18)<1.5,`${s.ultimoMotivo} dopo ${passi/60} s`);await esci();

  // --- Rientro in difesa: uno contro due, poi due contro tre; si guida chi è rimasto dietro ---
  await avvia('rientro');s=await S();await scatto('rientro');assert.deepEqual([s.dettaglio,s.davanti,s.palla.nostra,s.acqua],['1 contro 2',1,false,'5+2p']);assert.ok(s.ctrl.m>17,'si guida il difensore davanti alla nostra porta');
  assert.ok(await page.evaluate(()=>!!window.M.stato.teams[1].contro&&!window.M.stato.teams[0].contro));await dai(0,1);assert.deepEqual((await S()).esiti,[1]);await prossimo();s=await S();assert.deepEqual([s.dettaglio,s.davanti,s.acqua],['2 contro 3',2,'7+2p']);await esci();

  // --- Schemi: le chiamate sono pronte subito; servire chi si libera vale doppio; ogni volta altri tre schemi ---
  await avvia('schemi');await page.evaluate(()=>window.__passi(4));s=await S();await scatto('schemi');assert.ok(s.schemi&&s.palla.mio&&s.palla.i===4&&s.def===2&&s.acqua==='12+2p',JSON.stringify(s));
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

  // --- Contro la zona M (v1.83): difesa a M dall'inizio, «Doppio centroboa» subito fra i tre; il 3 difeso; da vicino vale 2 ---
  await avvia('emme');s=await S();await scatto('emme');assert.ok(s.palla.mio);assert.equal(s.def,3,'la difesa è a M');
  await page.evaluate(()=>window.__passi(4));      // i tasti si ridisegnano ogni pochi fotogrammi: al fischio ci sono ancora quelli di prima
  const offerti=await nomi();assert.ok(offerti.includes('W'),'c’è il doppio centroboa: '+offerti);
  const forma=await page.evaluate(()=>{ const {game:G}=window.__pallanuoto,t=window.M.stato.teams[0];
    for(let k=0;k<4;k++){ if(k){ window.__finche(()=>G.sfida.tentativo>k&&G.sfida.fase==='gioco',2400);window.__passi(3); }
      const n=[...document.querySelectorAll('#chiamateAttacco button')].findIndex(b=>b.dataset.chiamata==='W'&&!b.disabled);if(n>=0)window.__tocca(['KeyQ','KeyW','KeyE'][n]);
      for(let i=0;i<400&&G.sfida.fase==='gioco'&&!t.doppio;i++)window.__passi(1);
      if(t.doppio)return {volta:k+1,davanti:Math.abs(window.M.stato.goalX(t)-t.doppio.dentro.x)};
      if(G.sfida.fase==='gioco')window.__pallanuoto.regole.giveBall(window.M.stato.teams[1].players[3]); }
    return null; });
  assert.ok(forma&&forma.davanti<4.5,'chi entra resta davanti alla porta: '+JSON.stringify(forma));await esci();

  // --- L'elenco si riapre sulla sfida appena giocata; la partita dopo non porta tracce ---
  const carta=await page.locator('.sf-sfida[data-sfida="centro"]').boundingBox();assert.ok(carta.y>=0&&carta.y+carta.height<=390,'la sfida giocata è sotto gli occhi');await page.evaluate(()=>window.__passi(2));if(foto)await page.screenshot({path:path.join(foto,'ritorno.png')});
  await page.locator('#vAllenamento [data-home]').click();
  assert.deepEqual(await page.evaluate(()=>{ const H=window.__pallanuoto;H.scegliSquadre('ITA','ESP');document.getElementById('goBtn').click();window.__passi(400);return [H.game.sfida,H.game.state,H.allPlayers.filter(p=>p.excluded||p.uscendo||p.assente||!p.mesh.g.visible).length,H.teams[0].rotazioneChiamate]; }),[null,'play',0,null]);
  assert.deepEqual(errori,[]);
  console.log('OK training center v1.72: le altre nove sfide');
}finally{ await browser?.close();await server.close(); }

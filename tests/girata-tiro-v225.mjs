// v2.25, GIRATA DI SCHIENA DA FUORI (Ale: «la girata di schiena del primo video - ti direi farla ma é un tiro speciale che dobbiamo capire come inserire»;
// telefono e tastiera: TIRO oro, un tocco; controller: «una combinazione di tasti, come quando si FIFA devi fare il tiro di precisione»; chi la fa: «ci sono
// giocatori che hanno più estro: quindi fanno dribbling o tiri più creativi (come questo)»). Gioco vero: un destro e un mancino con estro nuotano via dalla porta
// con l'uomo sulla schiena. Si controlla chi ha l'estro, quando il tasto diventa oro, che il tocco faccia la girata e il tasto tenuto il tiro di sempre, RB e X
// sul controller, che il computer porti via l'uomo e poi la faccia, una volta per possesso; e il gesto: il corpo gira da una parte sola, la palla parte
// di lato all'uomo mentre il petto è ancora di fianco alla porta, spinta dal palmo, dalla mano disegnata; niente scatti, giunture nella guida, mano lontana
// dalla testa di chi marca. Uso: npm run girata-tiro [-- --misura [--quadri]]
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),errori=[],misura=process.argv.includes('--misura');
const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let r;
try{
  const page=await browser.newPage({viewport:{width:844,height:390}});page.setDefaultTimeout(400000);page.on('pageerror',e=>errori.push(e.message));
  await page.addInitScript(()=>{ let seed=33;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
    window.__pad=null;navigator.getGamepads=()=>window.__pad?[window.__pad]:[];
    window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
  await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  r=await page.evaluate(async()=>{
    const H=window.__pallanuoto,St=await import('/src/stato.js'),In=await import('/src/input.js'),Re=await import('/src/regole.js'),Gt=await import('/src/girata-tiro.js'),Es=await import('/src/estro.js'),
      Ta=await import('/src/taratura.js'),Ro=await import('/src/dati/rose.js'),S=await import('/src/grafica/scena.js'),Gi=await import('/src/grafica/giunture.js'),G=H.game,B=H.ball;
    H.renderer.render=()=>{};
    const estro=(await import('/src/dati/squadre.json')).default.squadre.flatMap(q=>Ro.tutti(q.codice).map(g=>({...g,sq:q.codice}))).filter(g=>g.ruolo!=='POR');
    H.scegliSquadre('HUN','ITA');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    for(let i=0;i<400;i++){window.__passo();H.replay.interrompiReplay();}
    const V3=H.camera.position.constructor,v=new V3();
    const tasto=n=>({pressed:n,touched:n,value:n?1:0});
    // `come`: tocco, tenuto, pad, computer. Chi tira nuota via dalla porta (verso il centro) con chi lo marca a 1,1 m dalla parte della porta
    const scena=(mano,come,{sa=true}={})=>{
      const t=H.teams[0],a=H.teams[1],gx=St.goalX(t);
      const h=t.players.filter(p=>!p.isGK&&!p.excluded&&(p.mano==='S')===(mano==='S')&&Gt.saGirare(p)===sa).sort((p,q)=>Es.estro(q.scheda)-Es.estro(p.scheda))[0];
      const o={mano,come,nome:h?.name,estro:h?Es.estro(h.scheda):null,q:[],lancio:null,note:[],kind:null,oro:0,pillola:''};if(!h){o.note.push('nessuno');return o;}
      const d=a.players.filter(p=>!p.isGK&&!p.excluded).sort((p,q)=>Math.hypot(p.x-h.x,p.z-h.z)-Math.hypot(q.x-h.x,q.z-h.z))[0];
      const fx=t.dir,lz=-t.dir*(mano==='S'?-1:1),umano=come!=='computer';      // avanti = verso la porta; di lato = da dove esce la palla
      const via=()=>{let k=0;for(const q of [...t.players,...a.players])if(q!==h&&q!==d&&!q.isGK&&!q.excluded){q.x=h.x-t.dir*(1+k*1.1);q.z=h.z-t.dir*7;q.vx=q.vz=0;k++;}};
      for(const k in In.keys)In.keys[k]=false;window.__pad=null;
      G.state='play';G.penalty=null;G.shot=26;h.x=gx-t.dir*(umano?4.7:5);h.z=1;h.fx=umano?-t.dir:t.dir;h.fz=0;h.vx=h.vz=0;Re.giveBall(h);
      Object.assign(h,{freeThrow:false,act:null,charging:false,stamina:1,oriz:umano?1:0,pressatoUntil:0,viaGirata:null});d.x=h.x+t.dir*1.12;d.z=1;d.fx=-t.dir;d.fz=0;d.vx=d.vz=0;
      if(umano){St.setCtrl(h);t.human=true;G.autoplay=false;}else{t.girataT=G.possT;h.viaGirata={possT:G.possT,fino:G.time+Ta.GIRATA_TIRO.via};}
      const freccia=t.dir>0?'ArrowLeft':'ArrowRight',O=h.mesh.corpo.ossa,mondo=k=>{O[k].getWorldPosition(v);return [v.x,v.y,v.z];},rel=k=>{const w=mondo(k);return [(w[0]-h.x)*fx,w[1],(w[2]-h.z)*lz];};
      const btn=document.querySelector('.tb[data-b="shoot"]');let avvio=-1,premuto=-1,atto=null;
      for(let i=0;i<170;i++){
        if(avvio<0&&umano){
          d.x=h.x+t.dir*1.12;d.z=h.z;d.vx=h.vx;d.vz=h.vz;d.tackleCD=1;h.pressatoUntil=0;h.stunUntil=0;
          if(come==='pad'){window.__pad={connected:true,mapping:'standard',index:0,id:'prova',axes:[-t.dir,0,0,0],buttons:Array.from({length:17},()=>tasto(false))};if(premuto>=0){window.__pad.buttons[5]=tasto(true);window.__pad.buttons[2]=tasto(i>premuto+2);}}
          else In.keys[freccia]=true;
          if(premuto<0&&i>=26&&(sa?Gt.girataPossibile(h):i>34))premuto=i;
          if(come!=='pad'&&premuto>=0)In.keys[mano==='D'?'Space':'KeyK']=i>premuto&&i<=premuto+(come==='tenuto'?26:3);
        }else{for(const k in In.keys)In.keys[k]=false;window.__pad=null;}
        via();window.__passo();H.replay.interrompiReplay();via();
        if(avvio<0&&premuto>=0&&i===premuto){o.oro+=btn?.classList.contains('premi')?1:0;o.pillola=document.getElementById('qte').textContent;}
        if(h.act&&h.act!==atto&&h.act.kind!=='fake'){atto=h.act;if(avvio<0){avvio=i;o.kind=atto.kind;o.attesaS=(i-Math.max(0,premuto))/60;}}
        if(avvio<0){if(B.holder!==h){o.note.push('palla persa '+i);break;}continue;}
        const b=S.ball3d.position,fronte=Math.acos(Math.max(-1,Math.min(1,h.fx*fx)));
        if(B.state==='flight'&&!o.lancio&&B.shooter===h){const R=B.raccordoVista;o.lancio={i:i-avvio,vel:Math.hypot(B.vx,B.vz),scarto:R?Math.hypot(R.x,R.y,R.z):null,
          vero:R&&[(R.origine[0]-h.x)*fx,R.origine[1],(R.origine[2]-h.z)*lz],uomo:R&&(R.origine[2]-d.z)*lz};}
        const testa=O.testa&&d.mesh.corpo.ossa.testa.getWorldPosition(new V3()),mt=mondo('mano'+mano);
        o.q.push({i:i-avvio,st:B.state,fronte,verso:Math.atan2(h.fz,h.fx),palla:[(b.x-h.x)*fx,b.y,(b.z-h.z)*lz],tira:rel('mano'+mano),spalla:rel('brac'+mano),testa:rel('testa'),
          m:{testa:mondo('testa'),bacino:mondo('bacino'),tira:mt,altra:mondo('mano'+(mano==='S'?'D':'S'))},bacino:rel('bacino')[1],
          daTesta:Math.hypot(mt[0]-testa.x,mt[1]-testa.y,mt[2]-testa.z),fuori:Gi.fuoriGiunture(Gi.misuraGiunture(Gi.leggiCorpo(h.mesh.corpo))).map(f=>[f.quale,f.oltre])});
        if(i-avvio>58)break;
      }
      for(const k in In.keys)In.keys[k]=false;window.__pad=null;o.volte=t.girataT===G.possT;
      St.setCtrl(null);t.human=false;G.autoplay=true;h.act=null;h.charging=false;h.viaGirata=null;
      for(let i=0;i<50;i++){window.__passo();H.replay.interrompiReplay();}
      return o;
    };
    const o={estro:estro.map(g=>[g.cognome||g.nome,Es.estro(g),g.sq,g.ruolo]),scene:{destro:scena('D','tocco'),mancino:scena('S','tocco'),tenuto:scena('D','tenuto'),pad:scena('D','pad'),computer:scena('D','computer'),normale:scena('D','tocco',{sa:false})}};
    return o;
  });
}finally{await browser.close();await server.close();}
assert.deepEqual(errori,[],'nessun errore nella pagina');
const cm=x=>Math.round(x*100),gradi=x=>Math.round(x*180/Math.PI),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),R=r.scene;
const leggi=(nome,o)=>{
  assert.deepEqual(o.note,[],`${nome}: la scena parte`);const q=o.q;if(!o.lancio)return {nome,o,q};
  const L=o.lancio.i,prima=q.filter(f=>f.i<L),dopo=q.filter(f=>f.i>=L),allo=prima.at(-1);let scatto=0,frusta=0,dove='',indietro=0,verso=0;
  for(let k=1;k<q.length;k++){for(const n of ['testa','bacino','altra','tira']){const s=dist(q[k].m[n],q[k-1].m[n]);if(n==='tira')frusta=Math.max(frusta,s);else if(s>scatto){scatto=s;dove=n+' '+q[k].i;}}
    let g=q[k].verso-q[k-1].verso;g=Math.atan2(Math.sin(g),Math.cos(g));if(Math.abs(g)>.002){if(!verso)verso=Math.sign(g);if(q[k].i<L+20)indietro=Math.max(indietro,-g*verso);}}
  // nei primi fotogrammi le braccia e le gambe escono ancora dalla nuotata: la guida si controlla dall'ottavo a mezzo secondo dopo lo stacco
  const guida={},gambe={};for(const f of q)if(f.i>=8&&f.i<=L+24)for(const [n,x] of f.fuori){const G=/^(anca|ginocchio|caviglia|gambe)/.test(n)?gambe:guida;if(!(G[n]>=x))G[n]=x;}
  return {nome,o,q,L,allo,scatto,dove,frusta,verso,indietro,guida,gambe,largo:Math.max(...prima.map(f=>f.palla[2])),su:Math.max(...q.map(f=>f.bacino)),
    spinge:allo.palla[0]-allo.tira[0],fine:Math.min(...dopo.map(f=>f.fronte)),testa:Math.min(...dopo.slice(0,24).map(f=>f.daTesta))};
};
const A=Object.fromEntries(Object.entries(R).map(([n,o])=>[n,leggi(n,o)]));
const alti=r.estro.filter(([,e])=>e>=.7).sort((a,b)=>b[1]-a[1]);
if(misura){
  console.log('estro ≥ 0,7:',alti.map(([n,e,q,ru])=>`${n} ${q} ${ru} ${e.toFixed(2)}`).join(', '),'su',r.estro.length);
  for(const x of Object.values(A)){console.log(`\n== ${x.nome} ${x.o.nome} (${x.o.estro?.toFixed(2)}) ${x.o.come} · ${x.o.kind} · oro ${x.o.oro} · «${x.o.pillola}» · attesa ${x.o.attesaS?.toFixed(2)} s`);if(!x.L)continue;
    console.log(`   stacco al quadro ${x.L}, ${x.o.lancio.vel.toFixed(1)} m/s, vero ${x.o.lancio.vero.map(cm)}, scarto ${cm(x.o.lancio.scarto)} cm, dall'uomo ${cm(x.o.lancio.uomo)} · petto a ${gradi(x.allo.fronte)}°, alla fine ${gradi(x.fine)}° · indietro ${gradi(x.indietro)}°`);
    console.log(`   palla larga ${cm(x.largo)} · palmo dietro la palla di ${cm(x.spinge)} · bacino ${cm(x.su)} · scatto ${cm(x.scatto)} (${x.dove}) · mano ${cm(x.frusta)} · dalla testa dell'uomo ${cm(x.testa)} · guida ${JSON.stringify(x.guida)} · gambe ${JSON.stringify(x.gambe)}`);
    if(process.argv.includes('--quadri'))for(const f of x.q)console.log('   ',f.i,f.st,gradi(f.fronte),'palla',f.palla.map(cm).join(' '),'mano',f.tira.map(cm).join(' '),'bacino',cm(f.bacino),"testaUomo",cm(f.daTesta),JSON.stringify(f.fuori));}
}

// CHI HA ESTRO: pochi, dai dati del database e dai gol veri a partita; il primo segna più di due gol a partita
assert.ok(r.estro.length>300&&r.estro.every(([,e])=>e>=0&&e<=1),'l\'estro di tutti i giocatori di movimento è fra 0 e 1');
assert.ok(alti.length>=6&&alti.length<=16,`la girata è di pochi (${alti.length})`);
assert.ok(['Mandic','Sanahuja','Manhercz'].every(n=>alti.some(([x])=>x===n)),'chi segna di più nel database ce l\'ha');
// I COMANDI
for(const n of ['destro','mancino','pad'])assert.ok(R[n].kind==='girataTiro'&&R[n].oro===1&&R[n].attesaS<.12,`${n}: TIRO è oro e il comando fa partire subito la girata (${R[n].kind}, ${R[n].attesaS?.toFixed(2)} s)`);
assert.ok(/^Girata.*Spazio/.test(R.destro.pillola)&&/^Girata.*RB \+ X/.test(R.pad.pillola),`la pillola dice il tasto giusto (${R.destro.pillola}, ${R.pad.pillola})`);
assert.ok(R.tenuto.oro===1&&R.tenuto.kind&&R.tenuto.kind!=='girataTiro',`TIRO tenuto resta il tiro di sempre (${R.tenuto.kind})`);
assert.ok(R.normale.estro<.7&&R.normale.oro===0&&R.normale.kind!=='girataTiro',`senza estro niente oro e niente girata (${R.normale.kind})`);
// IL COMPUTER porta via l'uomo sulla schiena per almeno mezzo secondo e poi tira
assert.ok(R.computer.kind==='girataTiro'&&R.computer.attesaS>=.35&&R.computer.attesaS<1.9,`il computer si gira, porta via l'uomo e tira (${R.computer.kind}, ${R.computer.attesaS?.toFixed(2)} s)`);
// IL GESTO
for(const n of ['destro','mancino','pad','computer']){
  const x=A[n],l=x.o.lancio;
  assert.ok(x.verso===(x.o.mano==='S'?-1:1)&&x.indietro<.02,`${n}: il corpo gira da una parte sola, quella del braccio che tira (${x.verso}, indietro ${gradi(x.indietro)}°)`);
  assert.ok(x.allo.fronte>1.5&&x.allo.fronte<2.5&&x.fine<1.05,`${n}: la palla parte con il petto di fianco alla porta (${gradi(x.allo.fronte)}°) e poi il corpo si gira (${gradi(x.fine)}°)`);
  assert.ok(x.largo>.7&&l.vero[2]>.55&&Math.abs(l.uomo)>.6,`${n}: la palla sta larga (${cm(x.largo)} cm) e parte di lato all'uomo (${cm(l.uomo)} cm)`);
  assert.ok(l.scarto<.13&&l.vero[1]>.48&&l.vero[1]<.68,`${n}: la palla vera parte dalla mano disegnata (scarto ${cm(l.scarto)} cm, alta ${cm(l.vero[1])})`);
  assert.ok(x.spinge>.06,`${n}: allo stacco il palmo è dietro la palla (${cm(x.spinge)} cm)`);
  assert.ok(x.su>-.1,`${n}: il corpo esce fino al costume (bacino ${cm(x.su)} cm)`);
  assert.ok(x.scatto<.15&&x.frusta<.24,`${n}: niente scatti (${cm(x.scatto)} cm in un fotogramma, ${x.dove}; la mano che tira ${cm(x.frusta)})`);
  for(const [g,v] of Object.entries(x.guida))assert.ok(v<=6,`${n}: ${g} oltre la guida di ${v}°`);
  for(const [g,v] of Object.entries(x.gambe))assert.ok(v<=24,`${n}: ${g} oltre la guida di ${v}°`);
  assert.ok(x.testa>.26,      // v2.63: 28 fino alla v2.62; la testa è più piccola di un quinto (raggio 2-3 cm meno), dalla mano alla testa c'è la stessa acqua di prima
    `${n}: dopo il tiro la mano passa lontano dalla testa di chi marca (${cm(x.testa)} cm)`);
}
console.log('OK girata di schiena: '+alti.length+' giocatori con l\'estro; '+['destro','mancino','pad','computer'].map(n=>`${n} petto a ${gradi(A[n].allo.fronte)}°, palla a ${cm(Math.abs(R[n].lancio.uomo))} cm dall'uomo`).join('; '));

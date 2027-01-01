// LA PELLE SICURA SU OGNI SCHEDA GRAFICA (v2.91; Ale, 1/1, dal tablet: «Guarda cosa vedo», i corpi dei giocatori erano triangoli sparsi; sull'iPhone no).
// La pelle della v2.85 è un conto fatto dalla scheda grafica: giusto qui e sull'iPhone, sbagliato sul chip di quel tablet. Questa prova tiene ferme quattro cose.
// 1. IL PROGRAMMA È SCRITTO NEL MODO PIÙ SEMPLICE: nessun ciclo, nessun elenco (né tavole scritte nel programma, né elenchi locali, né voci di un vettore
//    prese con un indice variabile): le tavole stanno in una trama letta con texelFetch, come le matrici delle ossa.
// 2. ALL'AVVIO IL GIOCO MISURA LA SCHEDA VERA e qui la trova giusta: corpi «completi», con il programma della pelle; il conto della scheda coincide con
//    quello in JS (pellePunto) su tutti i punti dei corpi di una partita vera.
// 3. SE LA SCHEDA SBAGLIA IL CONTO (?pelle=guasta la fa sbagliare apposta) il gioco se ne accorge da solo, disegna i corpi con il passo di three e quelli
//    coincidono con le ossa da sole: niente pezzi sparsi. Lo stesso con ?pelle=semplice. MA LA PELLE NON SI BUTTA PER UN DUBBIO (Ale: «Io non vorrei che
//    "buttassi" il lavoro fatto con la pelle»): se è la lettura a non funzionare (?pelle=cieca) la pelle resta, e la riga dice «non misurabile».
// 4. NESSUN PUNTO DELLA PELLE SI ALLONTANA DALLE OSSA: anche se la misura d'avvio non ci fosse e la scheda sbagliasse il conto, ogni punto resta un numero
//    ed entro PELLE.lontano da dove lo portano le ossa da sole (chi va oltre torna lì); lo stesso con un osso schiacciato a zero.
// Uso: npm run pelle-sicura
import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {createServer} from 'vite';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const LIMITI={
  scartoAvvioMm:0.5,        // millesimi fra la scheda e il conto in JS nella misura d'avvio: oggi 0,1 (la grana della lettura a due byte)
  scartoPartitaMm:0.05,     // lo stesso su tutti i punti dei corpi in partita, letti senza grana: oggi 0,021
  guastaMm:50,              // con il conto sbagliato apposta la misura d'avvio deve vedere almeno tanto: oggi 242
  sempliceMm:0.03,          // con il disegno semplice i corpi coincidono con le ossa da sole: oggi 0,00
  pelleMm:5,                // e la pelle vera invece se ne scosta (se no la prova non sta guardando la pelle): oggi 116
  sbagliaMm:20,             // la scheda che sbaglia senza misura d'avvio: il conto dev'essere davvero un altro (dal conto in JS: oggi 286)
};
const errori=[],dice=(x,d=2)=>Number(x).toFixed(d).replace('.',',');
// --con=torsione: le stesse verifiche sul modo candidato della v2.93 (la torsione una volta per osso)
const CON=process.argv.find(a=>a.startsWith('--con='))?.slice(6)||'';

// 1. il programma, senza scheda grafica
{
  const {pelleShader,tavolePelle}=await import('../src/grafica/pelle-atleta.js');
  const ossa=[['pelvis',-1,[0,1,0]],['spine_01',0,[0,1.1,0]],['head',1,[0,1.5,0]]];
  for(const [l,s] of [['l',1],['r',-1]]){
    ossa.push(['upperarm_'+l,1,[.2*s,1.4,0]]);ossa.push(['lowerarm_'+l,ossa.length-1,[.5*s,1.4,0]]);ossa.push(['hand_'+l,ossa.length-1,[.75*s,1.4,0]]);
    ossa.push(['thigh_'+l,0,[.1*s,.95,0]]);ossa.push(['calf_'+l,ossa.length-1,[.1*s,.5,0]]);ossa.push(['foot_'+l,ossa.length-1,[.1*s,.08,0]]);
  }
  const tav=tavolePelle(ossa.map(([nome,padre,origine])=>({nome,padre,origine}))),sh={vertexShader:'#include <skinning_pars_vertex>\nvoid main(){\n#include <skinnormal_vertex>\n#include <skinning_vertex>\n}',uniforms:{}};
  const glsl=pelleShader(sh,tav).replace(/\/\/[^\n]*/g,'');
  if(!sh.uniforms.pelleTavole?.value?.isDataTexture)errori.push('la trama delle tavole non è fra le cose passate al programma');
  if(!/texelFetch\(pelleTavole/.test(glsl))errori.push('le tavole non si leggono con texelFetch');
  if(/\b(for|while|do)\b\s*[({]/.test(glsl))errori.push('nel programma della pelle c\'è un ciclo');
  const elenchi=glsl.match(/\[(?!\d\])[^\]]*\]/g);      // restano solo le voci fisse di una matrice: gram[0][0]
  if(elenchi)errori.push('nel programma della pelle c\'è un elenco o un indice variabile: '+[...new Set(elenchi)].slice(0,4).join(' '));
  if(!/#include <skinnormal_vertex>/.test(glsl)||!/#include <skinning_vertex>/.test(glsl))errori.push('i passi di three non sono più al loro posto (servono per tornare al punto delle ossa)');
  console.log(`programma della pelle: ${glsl.length} caratteri, tavole in una trama di ${sh.uniforms.pelleTavole?.value?.image?.width}×${sh.uniforms.pelleTavole?.value?.image?.height}, nessun ciclo e nessun elenco: ${errori.length?'NO':'sì'}`);
}

const server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});await server.listen();
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errPagina=[];
const avvia=async(scelta,quadri=540)=>{
  const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(600000);page.on('pageerror',e=>errPagina.push(`${scelta||'normale'}: ${e.message}`));
  await page.addInitScript(()=>{let seed=21;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);};});
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?${scelta?'pelle='+scelta:''}${CON?'&con='+CON:''}`);await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
  const r=await page.evaluate(async quadri=>{
    const T=await import('/node_modules/.vite/deps/three.js').catch(()=>import('/node_modules/three/build/three.module.js'));
    const H=window.__pallanuoto,St=await import('/src/stato.js'),{pellePunto,PELLE}=await import('/src/grafica/pelle-atleta.js'),{lettorePelle}=await import('/tests/pelle-sezioni.mjs'),{misureSchermo}=await import('/src/prova-tocco.js'),G=H.game;
    const vero=H.renderer.render.bind(H.renderer);
    H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
    const m=new T.Matrix4(),fuori=[0,0,0],M={pelle:{...H.pelle},riga:misureSchermo().find(x=>/^corpi /.test(x))||'',corpi:0,punti:0,daJs:0,daOssa:0,nonNumeri:0};
    let lettore=null;
    // un corpo letto dalla scheda con il programma vero, contro il conto in JS e contro le ossa da sole
    const confronta=(C,conChi)=>{
      const mg=C.maglia,rig=mg.skeleton,at=(C.geometriaCompleta||mg.geometry).attributes,n=at.position.count;
      lettore||(lettore=lettorePelle(T,H.renderer,C,vero));
      const sup=(conChi||lettore).leggi(C),X=rig.bones.map((b,k)=>m.multiplyMatrices(mg.bindMatrixInverse,b.matrixWorld).multiply(rig.boneInverses[k]).multiply(mg.bindMatrix).toArray());
      const gi=new Float32Array(4),pe=new Float32Array(4),p=[0,0,0],nn=[0,0,0],es={daJs:0,daOssa:0,nonNumeri:0};
      for(let i=0;i<n;i++){
        for(let k=0;k<4;k++){gi[k]=at.skinIndex.getComponent(i,k);pe[k]=at.skinWeight.getComponent(i,k);}
        p[0]=at.position.getX(i);p[1]=at.position.getY(i);p[2]=at.position.getZ(i);nn[0]=at.normal.getX(i);nn[1]=at.normal.getY(i);nn[2]=at.normal.getZ(i);
        let x=0,y=0,z=0;for(let k=0;k<4;k++){const w=pe[k];if(!(w>0))continue;const Q=X[gi[k]];x+=w*(Q[0]*p[0]+Q[4]*p[1]+Q[8]*p[2]+Q[12]);y+=w*(Q[1]*p[0]+Q[5]*p[1]+Q[9]*p[2]+Q[13]);z+=w*(Q[2]*p[0]+Q[6]*p[1]+Q[10]*p[2]+Q[14]);}
        const s=sup[i];if(!(Number.isFinite(s.x)&&Number.isFinite(s.y)&&Number.isFinite(s.z))){es.nonNumeri++;continue;}
        pellePunto(C.pelle,p,p,nn,X,gi,pe,0,fuori,null);
        const dj=Math.hypot(s.x-fuori[0],s.y-fuori[1],s.z-fuori[2]),dl=Math.hypot(s.x-x,s.y-y,s.z-z);
        if(Number.isFinite(dj)&&dj>es.daJs)es.daJs=dj;if(dl>es.daOssa)es.daOssa=dl;
      }
      return {n,...es};
    };
    for(let i=0;i<=quadri;i++){
      window.__passo();H.replay.interrompiReplay();
      if(i<300||i%60)continue;
      const vivi=H.allPlayers.filter(q=>q.mesh?.corpo?.maglia&&q.mesh.g.visible&&!q.excluded);
      for(const p of [0,1,2].map(k=>vivi[(i/60*3+k)%vivi.length])){
        p.mesh.g.updateWorldMatrix(true,true);const e=confronta(p.mesh.corpo);
        M.corpi++;M.punti+=e.n;M.daJs=Math.max(M.daJs,e.daJs);M.daOssa=Math.max(M.daOssa,e.daOssa);M.nonNumeri+=e.nonNumeri;
      }
    }
    // il programma vero dei corpi ha la trama delle tavole?
    const gl=H.renderer.getContext();M.conTavole=0;
    for(const x of H.renderer.info.programs||[]){const n=gl.getProgramParameter(x.program,gl.ACTIVE_UNIFORMS);for(let k=0;k<n;k++)if(gl.getActiveUniform(x.program,k)?.name==='pelleTavole'){M.conTavole++;break;}}
    // 4. la scheda sbaglia il conto e la misura d'avvio non l'ha vista (un lettore compilato adesso, con il conto sbagliato apposta): nessun punto oltre il limite
    M.lontano=PELLE.lontano;M.sbaglia={corpi:0,daJs:0,daOssa:0,nonNumeri:0};M.zero={nonNumeri:0,daOssa:0};
    if(!H.pelle.semplice){
      H.pelle.guasta=true;const storto=lettorePelle(T,H.renderer,H.allPlayers.find(q=>q.mesh?.corpo?.maglia).mesh.corpo,vero,'prova-pelle-sicura-scheda-che-sbaglia');
      const vivi=H.allPlayers.filter(q=>q.mesh?.corpo?.maglia&&q.mesh.g.visible&&!q.excluded);
      for(const p of vivi){p.mesh.g.updateWorldMatrix(true,true);const e=confronta(p.mesh.corpo,storto);M.sbaglia.corpi++;for(const k of ['daJs','daOssa'])M.sbaglia[k]=Math.max(M.sbaglia[k],e[k]);M.sbaglia.nonNumeri+=e.nonNumeri;}
      // e con un osso schiacciato a zero, con il conto giusto e con quello sbagliato
      const C=vivi[0].mesh.corpo,o=C.ossa.avamD,scala=o.scale.clone();
      o.scale.setScalar(0);vivi[0].mesh.g.updateWorldMatrix(true,true);C.maglia.skeleton.update();
      for(const chi of [null,storto]){const z=confronta(C,chi);M.zero.nonNumeri+=z.nonNumeri;M.zero.daOssa=Math.max(M.zero.daOssa,z.daOssa);}
      o.scale.copy(scala);vivi[0].mesh.g.updateWorldMatrix(true,true);C.maglia.skeleton.update();
      storto.chiudi();H.pelle.guasta=false;
    }
    lettore?.chiudi();
    return M;
  },quadri);
  await page.close();return r;
};
let normale,guasta,semplice,cieca;
try{ normale=await avvia('');guasta=await avvia('guasta');semplice=await avvia('semplice',300);cieca=await avvia('cieca',300); }finally{await browser.close();await server.close();}
const mm=x=>x*1000;
console.log(`avvio normale: ${normale.riga}`);
console.log(`  in partita ${normale.corpi} corpi, ${normale.punti} punti: la scheda sta a ${dice(mm(normale.daJs),3)} mm dal conto in JS (limite ${dice(LIMITI.scartoPartitaMm)}) e a ${dice(mm(normale.daOssa),1)} mm dalle ossa da sole; programmi dei corpi con le tavole: ${normale.conTavole}; punti non numeri: ${normale.nonNumeri}`);
console.log(`  la scheda sbaglia e la misura d'avvio non c'è: ${normale.sbaglia.corpi} corpi, conto lontano ${dice(mm(normale.sbaglia.daJs),0)} mm da quello giusto, ma nessun punto oltre ${dice(mm(normale.sbaglia.daOssa),0)} mm dalle ossa (limite ${dice(mm(normale.lontano),0)}); punti non numeri: ${normale.sbaglia.nonNumeri}`);
console.log(`  un osso schiacciato a zero: punti non numeri ${normale.zero.nonNumeri}, il più lontano dalle ossa a ${dice(mm(normale.zero.daOssa),0)} mm`);
console.log(`avvio con la scheda che sbaglia apposta: ${guasta.riga}`);
console.log(`  in partita ${guasta.corpi} corpi: a ${dice(mm(guasta.daOssa),3)} mm dalle ossa da sole (limite ${dice(LIMITI.sempliceMm)}); programmi con le tavole: ${guasta.conTavole}; punti non numeri: ${guasta.nonNumeri}`);
console.log(`avvio con il disegno semplice scelto: ${semplice.riga}`);
console.log(`  in partita ${semplice.corpi} corpi: a ${dice(mm(semplice.daOssa),3)} mm dalle ossa da sole; programmi con le tavole: ${semplice.conTavole}`);
console.log(`avvio con la lettura che non funziona: ${cieca.riga}`);
console.log(`  in partita ${cieca.corpi} corpi: la pelle c'è, a ${dice(mm(cieca.daJs),3)} mm dal conto in JS; programmi con le tavole: ${cieca.conTavole}`);
for(const e of errPagina.slice(0,4))errori.push('errore nella pagina: '+e);
const vuole=(ok,testo)=>{if(!ok)errori.push(testo);};
vuole(normale.pelle.provata&&!normale.pelle.semplice,'all\'avvio la pelle non è stata provata o è stata spenta: '+JSON.stringify(normale.pelle));
vuole(normale.pelle.scartoMm!=null&&normale.pelle.scartoMm<=LIMITI.scartoAvvioMm,`misura d'avvio: scarto ${normale.pelle.scartoMm} mm (limite ${LIMITI.scartoAvvioMm})`);
vuole(/^corpi completi · scarto [\d,]+ mm · lettura [\d,]+ mm · \S/.test(normale.riga),'la riga dei corpi nella Prova del tocco non dice «completi» con lo scarto, la lettura e la scheda: '+normale.riga);
vuole(normale.pelle.letturaMm!=null&&normale.pelle.letturaMm<=LIMITI.scartoAvvioMm,`misura d'avvio: la lettura del passo di three ha uno scarto di ${normale.pelle.letturaMm} mm (limite ${LIMITI.scartoAvvioMm})`);
vuole(normale.corpi>=12&&guasta.corpi>=12&&semplice.corpi>=3&&cieca.corpi>=3,`corpi misurati in partita: ${normale.corpi}, ${guasta.corpi}, ${semplice.corpi}, ${cieca.corpi} (almeno 12, 12, 3 e 3)`);
vuole(normale.conTavole>=1,'nessun programma dei corpi ha la pelle');
vuole(mm(normale.daJs)<=LIMITI.scartoPartitaMm,`in partita la scheda non fa il conto di pellePunto: ${dice(mm(normale.daJs),3)} mm (limite ${dice(LIMITI.scartoPartitaMm)})`);
vuole(mm(normale.daOssa)>=LIMITI.pelleMm,`la pelle non si scosta dalle ossa da sole (${dice(mm(normale.daOssa),1)} mm): la prova non sta guardando la pelle`);
vuole(normale.nonNumeri===0&&guasta.nonNumeri===0&&semplice.nonNumeri===0&&cieca.nonNumeri===0,'punti della pelle che non sono numeri in partita');
vuole(normale.sbaglia.corpi>=8&&mm(normale.sbaglia.daJs)>=LIMITI.sbagliaMm,`la scheda che sbaglia senza misura d'avvio non sbaglia: ${normale.sbaglia.corpi} corpi, ${dice(mm(normale.sbaglia.daJs),1)} mm dal conto giusto`);
vuole(normale.sbaglia.nonNumeri===0&&normale.sbaglia.daOssa<=normale.lontano+1e-4,`con il conto sbagliato un punto della pelle va a ${dice(mm(normale.sbaglia.daOssa),0)} mm dalle ossa (limite ${dice(mm(normale.lontano),0)}) o non è un numero (${normale.sbaglia.nonNumeri})`);
vuole(normale.zero.nonNumeri===0&&normale.zero.daOssa<=normale.lontano+1e-4,`con un osso schiacciato a zero ${normale.zero.nonNumeri} punti non sono numeri, il più lontano a ${dice(mm(normale.zero.daOssa),0)} mm dalle ossa`);
vuole(guasta.pelle.provata&&guasta.pelle.semplice&&guasta.pelle.motivo==='conto diverso'&&guasta.pelle.scartoMm>=LIMITI.guastaMm,'la scheda che sbaglia apposta non è stata riconosciuta: '+JSON.stringify(guasta.pelle));
vuole(/^corpi semplici \(conto diverso\)/.test(guasta.riga),'la riga dei corpi non dice «semplici (conto diverso)»: '+guasta.riga);
vuole(guasta.conTavole===0&&mm(guasta.daOssa)<=LIMITI.sempliceMm,`con la scheda che sbaglia i corpi non sono disegnati con le ossa da sole: ${guasta.conTavole} programmi con le tavole, ${dice(mm(guasta.daOssa),3)} mm`);
vuole(semplice.pelle.semplice&&semplice.pelle.motivo==='scelto'&&semplice.conTavole===0&&mm(semplice.daOssa)<=LIMITI.sempliceMm,'?pelle=semplice non accende il disegno semplice: '+JSON.stringify(semplice.pelle));
vuole(cieca.pelle.provata&&!cieca.pelle.semplice&&cieca.pelle.motivo==='non misurabile'&&/^corpi completi \(non misurabile\)/.test(cieca.riga),'con la lettura che non funziona la pelle non è rimasta: '+JSON.stringify(cieca.pelle)+' '+cieca.riga);
vuole(cieca.conTavole>=1&&mm(cieca.daJs)<=LIMITI.scartoPartitaMm,`con la lettura che non funziona i corpi non hanno la pelle: ${cieca.conTavole} programmi con le tavole, ${dice(mm(cieca.daJs),3)} mm dal conto in JS`);
if(errori.length){console.log('\nFAIL pelle sicura:');for(const x of errori)console.log('  - '+x);process.exit(1);}
console.log('\nOK  pelle sicura: programma senza cicli né elenchi, misurato all\'avvio sulla scheda vera; se la scheda sbaglia il gioco se ne accorge e disegna i corpi con le ossa da sole, se è solo la lettura a non funzionare la pelle resta; in ogni caso nessun punto della pelle si allontana dalle ossa');

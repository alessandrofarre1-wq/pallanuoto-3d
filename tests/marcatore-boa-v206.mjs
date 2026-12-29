// v2.06, il marcatore del centroboa in pressing non si muove più a scatti (Ale, 26/12, con il suo video: «il marcatore di boa quando fa pressing sulla boa si
// muove in modo un po' scattoso»). Solo disegno, due parti.
//  1. In una partita vera del computer con la difesa in pressing: disteso di fianco la testa del marcatore sale e scende una volta per spinta di gambe (prima
//     quasi sette volte al secondo, 10 cm); non si rialza per ridistendersi subito dopo (prima cinque volte al minuto); le due teste non si toccano; il gomito
//     non si accartoccia.
//  2. Il gomito, senza browser: la molla degli arti liberi (arti-lisci.js) non chiude il gomito più di quanto chiede la posa. Prima, con l'avambraccio che
//     girava su se stesso mentre il gomito si riapriva (la mano del marcatore che si appoggia sul centroboa alla fine del cambio di lato con le anche), il
//     gomito arrivava a 150-170 gradi con una posa che non passava i 130.
// Uso: npm run marcatore-boa [-- --gomito] (solo la seconda parte)
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import * as THREE from 'three';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),soloGomito=process.argv.includes('--gomito'),porta=+(process.argv.find(a=>a.startsWith('--porta='))?.slice(8)||0);

// ---------- 1. IN PARTITA ----------
if(!soloGomito){
  const errori=[],server=await createServer({root,logLevel:'warn',server:{host:'127.0.0.1',port:porta,strictPort:!!porta,hmr:false,watch:null}});await server.listen();
  const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:320,height:180}});page.setDefaultTimeout(300000);page.on('pageerror',e=>errori.push(e.message));
    await page.addInitScript(()=>{ let seed=33;window.__rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return(seed+.5)/4294967296;};
      window.__now=0;performance.now=()=>window.__now;window.requestAnimationFrame=cb=>{window.__raf=cb;return 1;};window.__passo=()=>{window.__now+=1000/60;window.__raf(window.__now);}; });
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}`);
    await page.waitForFunction(()=>window.__pallanuoto?.modelloPronto&&window.__raf,null,{polling:100,timeout:60000});
    const r=await page.evaluate(async()=>{
      const H=window.__pallanuoto,St=await import('/src/stato.js'),CB=await import('/src/centroboa.js'),G=H.game,V=H.allPlayers[0].mesh.g.position.constructor;H.renderer.render=()=>{};
      H.scegliSquadre('ITA','HUN');H.imposta('len','480');document.getElementById('goBtn').click();G.autoplay=true;St.setCtrl(null);for(const t of H.teams)t.human=false;
      const testa=p=>p.mesh.corpo.ossa.testa.getWorldPosition(new V()),tratti=[];
      let ultimo=-9,chi=null,tratto=[],giu=false,uscito=-999,duello=0,rientri=0,svelto=0,vicine=9,gomito=0;
      const piega=(O,l)=>{const a=O['brac'+l].getWorldPosition(new V()),b=O['avam'+l].getWorldPosition(new V()),c=O['mano'+l].getWorldPosition(new V());return b.clone().sub(a).angleTo(c.sub(b))*180/Math.PI;};
      const chiudi=()=>{if(tratto.length>=40)tratti.push(tratto);tratto=[];};
      for(let i=0;i<60*150;i++){
        for(const t of H.teams)if(G.possTeam&&G.possTeam!==t&&t.defPlay!==2)t.defPlay=2;      // la difesa resta in pressing
        window.__passo();H.replay.interrompiReplay();
        const A=G.state==='play'&&!G.penalty?G.possTeam:null,boa=A&&H.prova.centroAttacco(A),def=boa&&CB.difensoreCentro(boa),S=def?.mesh?.corpo?.duello,Sb=boa?.mesh?.corpo?.duello;
        if(!S||!Sb||def.isGK||Math.abs(12.5*A.dir-boa.x)>5.5||Math.hypot(def.x-boa.x,def.z-boa.z)>2.4||H.teams.some(t=>t.players.some(q=>q.excluded))){chiudi();chi=null;continue;}
        const coppia=def.uid+'|'+boa.uid,nuovo=i!==ultimo+1||chi!==coppia;ultimo=i;chi=coppia;if(nuovo){chiudi();giu=false;uscito=-999;}
        duello++;def.mesh.g.updateWorldMatrix(true,true);boa.mesh.g.updateWorldMatrix(true,true);const td=testa(def);
        // disteso: la posa del video conta per più di metà. Rialzarsi e ridistendersi entro 2 s è il difetto
        // v2.65: se in mezzo ha nuotato davvero dietro al centroboa (oltre 1,5 m/s) non si è rialzato, l'ha inseguito: ora la posizione la prende anche mentre lui si sposta
        const disteso=S.peso>.5&&!!S.stato;svelto=giu?0:Math.max(svelto,Math.hypot(def.vx,def.vz));if(disteso&&!giu&&i-uscito<120&&svelto<1.5)rientri++;if(!disteso&&giu)uscito=i;giu=disteso;
        if(S.peso>0||Sb.peso>0)vicine=Math.min(vicine,td.distanceTo(testa(boa)));
        if(S.peso>=1&&!def.act)gomito=Math.max(gomito,piega(def.mesh.corpo.ossa,'D'),piega(def.mesh.corpo.ossa,'S'));
        if(S.stato==='fianco'&&S.peso>=1&&S.mix>=1)tratto.push(td.y);else chiudi();
      }
      chiudi();
      // quante volte la serie cambia verso di oltre h; quanto cambia in finestre di n fotogrammi
      const inversioni=(s,h)=>{let n=0,verso=0,hi=s[0],lo=s[0];for(const x of s){if(verso>0){if(x>hi)hi=x;else if(hi-x>h){n++;verso=-1;lo=x;}}else if(verso<0){if(x<lo)lo=x;else if(x-lo>h){n++;verso=1;hi=x;}}
        else{hi=Math.max(hi,x);lo=Math.min(lo,x);if(hi-x>h){verso=-1;lo=x;}else if(x-lo>h){verso=1;hi=x;}}}return n;};
      const el=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*p))]:NaN,fot=tratti.reduce((n,t)=>n+t.length,0),ampie=[];
      for(const t of tratti)for(let k=0;k+36<=t.length;k+=18)ampie.push(Math.max(...t.slice(k,k+36))-Math.min(...t.slice(k,k+36)));
      return {duello:duello/60,disteso:fot/60,suGiu:tratti.reduce((n,t)=>n+inversioni(t,.02),0)/(fot/60),ampiezza:el(ampie,.5),rientri:rientri/(duello/3600),vicine,gomito};
    });
    console.log('OK '+Object.entries(r).map(([k,v])=>`${k} ${(+v).toFixed(3)}`).join(' · '));
    assert.ok(r.duello>30&&r.disteso>8,`nella partita c'è abbastanza duello al centro: ${r.duello.toFixed(0)} s, ${r.disteso.toFixed(0)} disteso di fianco`);
    assert.ok(r.suGiu<4.6&&r.ampiezza<.075,`disteso di fianco la testa del marcatore sale e scende una volta per spinta di gambe: ${r.suGiu.toFixed(1)} cambi di verso al secondo, ${(r.ampiezza*100).toFixed(0)} cm (prima 6,7 e 10 cm)`);
    assert.ok(r.rientri<1.5,`il marcatore non si rialza per ridistendersi subito dopo: ${r.rientri.toFixed(1)} volte al minuto (prima 5)`);
    assert.ok(r.vicine>.26,`le due teste non si toccano: ${r.vicine.toFixed(2)} m`);
    assert.ok(r.gomito<135,`nel duello il gomito del marcatore non si accartoccia: ${r.gomito.toFixed(0)} gradi`);
    assert.deepEqual(errori,[]);
  }finally{ await browser.close();await server.close(); }
}

// ---------- 2. IL GOMITO ----------
{
  const {lisciaArti,ARTI_LISCI:AL}=await import('../src/grafica/arti-lisci.js');
  // un braccio per lato: spalla, gomito a 30 cm, polso a 27
  const g=new THREE.Object3D(),ossa={},Z=new THREE.Vector3(0,0,1),q0=new THREE.Quaternion();
  for(const l of ['D','S']){const brac=new THREE.Object3D(),avam=new THREE.Object3D(),mano=new THREE.Object3D();brac.position.set(l==='D'?-.2:.2,0,0);avam.position.set(.3,0,0);mano.position.set(.27,0,0);
    g.add(brac);brac.add(avam);avam.add(mano);Object.assign(ossa,{['brac'+l]:brac,['avam'+l]:avam,['mano'+l]:mano});}
  const R={g,corpo:{ossa}},dt=1.1/60,gradi=x=>x*180/Math.PI,ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const piega=q=>gradi(ossa.avamD.position.clone().normalize().angleTo(ossa.manoD.position.clone().normalize().applyQuaternion(q)));
  const piegato=gr=>new THREE.Quaternion().setFromAxisAngle(Z,gr*Math.PI/180);
  // chiesta(i): la rotazione chiesta all'avambraccio al fotogramma i. Si guarda il destro (il sinistro riceve la stessa posa)
  let tempo=0;
  function prova(chiesta,fotogrammi,libero=true){
    let massimo=0,voluto=0,scatto=0,fuori=0,ultimo=0,prima=null;tempo+=1;      // un secondo dopo: la molla riparte dalla posa
    for(let i=0;i<fotogrammi;i++){
      tempo+=dt;q0.copy(chiesta(i)).normalize();const vuole=piega(q0);voluto=Math.max(voluto,vuole);
      for(const l of ['D','S'])ossa['avam'+l].quaternion.copy(q0);
      lisciaArti(R,'braccia',libero,dt,tempo);
      const ora=piega(ossa.avamD.quaternion);massimo=Math.max(massimo,ora);
      if(prima!==null){scatto=Math.max(scatto,Math.abs(ora-prima));fuori=Math.max(fuori,ora-Math.max(vuole,gradi(AL.gomito),prima-gradi(AL.apre*dt)));}
      prima=ora;ultimo=ora-vuole;
    }
    return {massimo,voluto,scatto,fuori,ultimo};
  }
  // La posa chiesta all'avambraccio che si appoggia al centroboa negli ultimi 23 fotogrammi di un cambio di lato con le anche, registrata dalla partita (ITA-HUN del
  // computer, seme 88, v2.02): il gomito chiesto non passa i 133 gradi, ma l'avambraccio gira su se stesso di oltre mezzo giro e la molla restava indietro
  const ANCHE=[[-.571,-.416,-.51,.49],[-.612,-.253,-.661,.353],[-.633,.117,-.743,.185],[-.616,.436,-.64,.147],[-.606,.584,-.491,.223],[-.598,.643,-.354,.323],[-.583,.668,-.242,.396],
    [-.567,.685,-.155,.43],[-.553,.712,-.084,.425],[-.545,.744,-.029,.387],[-.538,.779,.009,.323],[-.531,.814,.028,.234],[-.521,.844,.025,.126],[-.492,.871,.009,-.012],[-.415,.892,.004,-.178],
    [-.252,.909,.045,-.329],[-.028,.909,.13,-.395],[.176,.89,.219,-.359],[.315,.865,.291,-.261],[-.439,-.799,-.383,.149],[-.551,-.649,-.524,-.034],[-.584,-.425,-.641,-.259],[-.544,-.224,-.68,-.438]]
    .map(q=>new THREE.Quaternion().fromArray(q).normalize());
  const anche=i=>ANCHE[Math.min(i,ANCHE.length-1)];
  let r=prova(anche,ANCHE.length+40);
  assert.ok(r.voluto>125&&r.voluto<135&&r.massimo<r.voluto+1,`la molla non chiude il gomito più della posa (${r.voluto.toFixed(0)} gradi): ${r.massimo.toFixed(0)} gradi; prima 164`);
  assert.ok(r.fuori<1e-3,`mai oltre la posa chiesta, i ${gradi(AL.gomito).toFixed(0)} gradi di «gomito» e il fotogramma prima meno «apre»: ${r.fuori.toFixed(2)} gradi di troppo`);
  assert.ok(r.scatto<14&&Math.abs(r.ultimo)<.5,`il gomito segue senza scatti e arriva alla posa: ${r.scatto.toFixed(1)} gradi al massimo in un fotogramma, alla fine ${r.ultimo.toFixed(2)} dalla posa`);
  // una posa che lo chiede chiuso lo ha chiuso: il limite vale solo per la molla
  r=prova(i=>piegato(60+90*ease((i-10)/12)),60);
  assert.ok(Math.abs(r.massimo-150)<.5&&Math.abs(r.ultimo)<.5&&r.fuori<1e-3,`se la posa chiede 150 gradi il gomito ci arriva: ${r.massimo.toFixed(1)}`);
  // la posa chiesta che cambia di colpo da molto chiusa ad aperta: il gomito si riapre con la molla, non in un fotogramma
  r=prova(i=>piegato(i<20?150:70),70);
  assert.ok(r.scatto<17&&r.fuori<1e-3&&Math.abs(r.ultimo)<.5,`posa che cambia di colpo: ${r.scatto.toFixed(1)} gradi al massimo in un fotogramma, alla fine ${r.ultimo.toFixed(2)} dalla posa`);
  // un braccio esatto (chi ha la palla) resta esatto
  r=prova(anche,ANCHE.length+10,false);
  assert.ok(r.massimo<r.voluto+.01&&Math.abs(r.ultimo)<.01,`il braccio esatto resta quello della posa: ${r.massimo.toFixed(1)} gradi al massimo`);
  console.log('marcatore-boa v2.06, gomito: la molla degli arti non lo chiude più della posa chiesta');
}

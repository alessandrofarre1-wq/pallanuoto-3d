// v1.60 (Ale: «a volte quando parte il tiro lascia scoperta la porta, oppure esce dai pali e poi torna indietro a nuoto, o rimane con le
// braccia alzate un sacco di tempo in modo innaturale … lui sì che può essere scattoso, quasi come un gatto»). Movimento, posto,
// uscita e tuffo del portiere con i moduli veri del gioco, senza browser.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=5;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX,ownGoalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {gkTarget}=await import('../src/ia.js');
const {muoviPortiere}=await import('../src/portiere-movimento.js');
const {PORTIERE_FELINO:F,USCITA_PORTIERE:U,PARATA_PORTIERE:P}=await import('../src/taratura.js');
const {creaAttesaPortiere,creaTentativoPortiere,avanzaTentativoPortiere,concludiTentativoPortiere}=await import('../src/parata-portiere.js');
const {contattoPortiere}=await import('../src/contatto-portiere.js');

applicaSquadre('ITA','HUN');
const dt=1/60;
function scena(dir,palla){
  const [att,dif]=teams,gk=dif.players[0],p=att.players[4];att.dir=dir;dif.dir=-dir;const gx=goalX(att);
  Object.assign(G,{state:'play',time:G.time+50,period:1,clock:180,shot:20,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:att,autoplay:true,fermoFallo:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:false,contro:null,occupantiAttacco:null});
    for(const q of t.players)Object.assign(q,{x:-8*dir,z:t===att?8:-8,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,stunUntil:0,
      charging:false,act:null,freeThrow:false,fakedUntil:0,fintaLato:null,tentativoPortiere:null,portiereManuale:false,uscitaPortiere:null});}
  Object.assign(B,{state:'held',daTiro:false,tentativoPortiere:null,kind:null});
  Object.assign(p,{x:gx-dir*palla[0],z:palla[1]});giveBall(p);setCtrl(null);Object.assign(B,{x:p.x,z:p.z,y:.3});
  Object.assign(gk,{x:gx-dir*.8,z:0});
  return {att,dif,gk,p,gx};
}
const marcato=(s,dir)=>Object.assign(s.dif.players[4],{x:s.p.x+dir*1.2*(s.gx-s.p.x)/Math.hypot(s.gx-s.p.x,s.p.z)*dir,z:s.p.z*(1-1.2/Math.hypot(s.gx-s.p.x,s.p.z))});

for(const dir of [1,-1]){
  // POSTO: all'ala sul palo, con la palla al centro sale; sempre dalla parte della palla.
  const fuori=palla=>{const s=scena(dir,palla);marcato(s,dir);const t=gkTarget(s.gk);return {m:Math.abs(t.x-s.gx),z:t.z*Math.sign(palla[1]||1)};};
  const ala=fuori([1.6,5.5]),punta=fuori([7,0]),lato=fuori([6,3]),boa=fuori([2.4,0]);
  assert.ok(ala.m<.55,'palla all’ala: sulla linea, vicino al palo '+ala.m);
  assert.ok(punta.m>.9&&punta.m<1.4&&lato.m>.9,'palla al centro: fuori dalla linea '+punta.m);
  assert.ok(boa.m<.7,'palla sotto porta: non esce addosso '+boa.m);
  assert.ok(ala.z>.7&&lato.z>.2,'coperto il lato della palla');

  // USCITA: un difensore che passa per un attimo nel corridoio non lo fa rientrare; se il corridoio resta chiuso rientra.
  { const s=scena(dir,[6,.5]),largo=()=>Math.abs(gkTarget(s.gk).x-s.gx);
    const uscito=largo();assert.ok(uscito>1.25,'esce su chi è libero verso la porta '+uscito);
    marcato(s,dir);G.time+=U.tieni*.5;assert.equal(largo(),uscito,'continua l’uscita');
    G.time+=U.tieni;assert.ok(largo()<uscito-.05,'poi torna al suo posto'); }

  // AVANZA CON L'ATTACCANTE: da lontano resta quasi al suo posto (uscire subito regalava la palombella), poi copre sempre di più.
  { const largo=[8.8,8,7,6,U.piena].map(d=>{const s=scena(dir,[d,.3]);return Math.abs(gkTarget(s.gk).x-s.gx);});
    assert.ok(largo[0]<1.25,'da 8,8 m non è ancora uscito '+largo[0]);
    for(let i=1;i<largo.length;i++)assert.ok(largo[i]>largo[i-1],'avanza mentre l’attaccante si avvicina '+largo);
    assert.ok(largo.at(-1)>1.7,'tutto fuori '+largo.at(-1)); }

  // RIENTRO: in verticale, rivolto alla palla, senza passare dal nuoto; parte forte e non supera il punto.
  { const s=scena(dir,[8,2]),gk=s.gk;gk.x=s.gx-dir*2.5;gk.z=1;gk.fx=-dir;gk.fz=.2;
    const tg={x:s.gx-dir*1.1,z:.3,gk:true};let t=0,prima=0;
    for(;t<3&&Math.hypot(gk.x-tg.x,gk.z-tg.z)>.03;t+=dt){
      assert.equal(muoviPortiere(gk,tg,dt),true);
      const v=Math.hypot(gk.vx,gk.vz);
      assert.ok(Math.abs(v-prima)<=F.frena*dt*1.45+1e-6||Math.hypot(gk.x-tg.x,gk.z-tg.z)<.05,'nessuno strappo: '+(v-prima)/dt);prima=v;
      assert.ok((gk.oriz||0)<.05,'mai disteso');
      assert.ok(gk.fx*(B.x-gk.x)+gk.fz*(B.z-gk.z)>0,'mai di spalle alla palla');
      assert.ok((s.gx-gk.x)*dir>=1.1-.02,'non va oltre il punto'); }
    assert.ok(t<1.5,'rientro in '+t.toFixed(2)+' s'); }
  // Nel tuffo la spinta è molto più rapida.
  { const s=scena(dir,[7,0]),passo=tuffo=>{const gk=s.gk;Object.assign(gk,{x:s.gx-dir,z:0,vx:0,vz:0});for(let i=0;i<9;i++)muoviPortiere(gk,{x:gk.x,z:1.3,gk:true,tuffo,tiro:tuffo},dt);return gk.z;};
    const calmo=passo(false),felino=passo(true);assert.ok(felino>.3&&felino>calmo*2,`in 0,15 s: ${felino.toFixed(2)} m contro ${calmo.toFixed(2)}`); }
  // Lontano dai pali torna a nuoto come prima.
  { const s=scena(dir,[14,0]);s.gk.x=s.gx-dir*6;assert.equal(muoviPortiere(s.gk,{x:s.gx-dir,z:0,gk:true},dt),false); }
  // Con il tiro in volo non arretra verso la linea.
  { const s=scena(dir,[7,0]);s.gk.x=s.gx-dir*2;Object.assign(B,{state:'flight',holder:null,kind:'shot',daTiro:true,shooter:s.p,vx:dir*20,vy:1,vz:0,flightT:.05,rigore:false});
    assert.equal(gkTarget(s.gk).x,s.gk.x,'resta dov’è, non scappa indietro'); }
}

// TUFFO: mani basse prima del tiro; chi legge tardi va dalla parte della palla e non ci arriva; chi è ingannato va dall'altra, ma mai
// quando la palla gli arriva addosso.
let casi=0;
for(const dir of [1,-1])for(const lato of [1,-1])for(const metri of [.15,.95])for(const esito of ['bene','tardi','ingannato']){
  const g={uid:4,num:1,scheda:{},x:11.4*dir,z:0,fx:-dir,fz:0,stamina:1,s:{rif:78},team:{dir:-dir},excluded:false};
  const T=(11.05-5.5)/19,vz=lato*metri/T,pos=t=>({x:dir*(5.5+19*t),y:.9+.7*t-4.9*t*t,z:vz*t,vx:19*dir,vy:.7-9.8*t,vz,flightT:t});
  const attesa=creaAttesaPortiere(g,pos(0),{time:10});
  assert.ok(attesa.giunti.hR[1]<=attesa.giunti.sR[1]+.05&&attesa.giunti.hL[1]<=attesa.giunti.sL[1]+.05,'mani basse prima del tiro');
  assert.ok(attesa.giunti.hR[2]-attesa.giunti.hL[2]>.8,'braccia aperte');
  const t=creaTentativoPortiere(g,pos(dt),{probabilita:.5,caso:esito==='bene'?.01:.9,time:10+dt,precedente:attesa,ingannato:esito==='ingannato'});
  let toccata=false,verso=0;
  for(let i=2;pos(i*dt).x*dir<12.4;i++){
    avanzaTentativoPortiere(t,g,pos(i*dt),10+i*dt);
    const a=pos((i-1)*dt),b=pos(i*dt);
    toccata||=!!contattoPortiere([a.x,a.y,a.z],[b.x,b.y,b.z],.1106,t.sferePrima,t.sfere);
    verso=(t.sfere[3].centro[2])*lato;
  }
  if(metri<.5)assert.ok(verso>-.08,'palla addosso: non si toglie mai dalla porta '+esito+' '+verso);
  else if(esito==='bene')assert.ok(toccata&&verso>.1,'letta bene: ci arriva');
  else if(esito==='tardi'){
    assert.ok(!toccata&&verso>=0,'letta tardi: dalla parte giusta ma non ci arriva');
    // Il tuffo si completa anche dopo che la palla è passata, poi le mani tornano giù.
    const meta=t.progresso;concludiTentativoPortiere(t,11,{slancio:true});
    avanzaTentativoPortiere(t,g,{flightT:0},11+P.slancio*.9);assert.ok(t.progresso>meta+.1,'slancio completato '+meta+' → '+t.progresso);
    avanzaTentativoPortiere(t,g,{flightT:0},11+P.slancio+P.recupero+.02);assert.equal(t.attiva,false);
    assert.ok(t.giunti.hR[1]-t.giunti.sR[1]<.2,'mani di nuovo basse');
  }else assert.ok(!toccata&&verso<-.05,'ingannato: dall’altra parte');
  casi++;
}
console.log(`PASS portiere felino v1.60: posto secondo la palla, uscita senza ripensamenti, rientro in verticale, tuffo rapido; ${casi} tuffi dalla parte giusta, due versi`);

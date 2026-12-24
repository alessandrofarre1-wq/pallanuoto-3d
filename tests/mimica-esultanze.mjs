// Timeline del viso sul dizionario dei morph effettivi del GLB di partita.
// Il test in browser esultanze-originali osserva gli stessi pesi sulla maglia disegnata.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window={};
const {ball,game,teams}=await import('../src/stato.js');
const {NOMI_CLIP_ESULTANZA,sceltaEsultanza}=await import('../src/grafica/esultanza-registrata.js');
const {preparaViso,visoGiocatore,reazioneAllaParata,BOCCA_MAX}=await import('../src/grafica/espressioni.js');
const {pesiReazione}=await import('../src/grafica/riserve-panchina.js');
const {TEMPI_REPLAY}=await import('../src/replay.js');
const glb=readFileSync(new URL('../src/grafica/modelli/pallanuotista.glb',import.meta.url));
const modello=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
const nomi=modello.meshes.find(m=>m.extras?.targetNames?.includes('bocca_aperta')).extras.targetNames;
const dizionario=Object.fromEntries(nomi.map((nome,i)=>[nome,i]));

function simula(clip,frequenza,impatti=[],manoS=false,emozioneGol=null) {
  const pesi=Array(nomi.length).fill(0);
  const V=preparaViso({morphTargetDictionary:dizionario,morphTargetInfluences:pesi});
  const es={clip:NOMI_CLIP_ESULTANZA.indexOf(clip),tempo:0,attivo:true,peso:0,manoS,emozioneGol,colpiAcqua:[null,null]};
  const p={isGK:clip.startsWith('goalie_'),team:teams[0],mesh:{corpo:{viso:V,esultanzaRegistrata:es}}};
  teams[0].players=[p];teams[1].players=[];
  Object.assign(game,{state:'play',time:200});
  Object.assign(ball,{inRete:false,x:0,holder:p});
  visoGiocatore(p,1/frequenza);
  Object.assign(game,{state:'stop',time:200});
  Object.assign(ball,{inRete:true,x:12,holder:null,shooter:p});
  const campioni=[];
  for(let f=0;f<=2.4*frequenza;f++){
    const t=f/frequenza;
    es.tempo=t;es.peso=Math.min(1,t/.30);game.timer=TEMPI_REPLAY.attesaGol-t-.06;
    for(let i=0;i<impatti.length;i++) if(t>=impatti[i]) es.colpiAcqua[manoS?1-i:i]={tempo:impatti[i]};
    visoGiocatore(p,1/frequenza);
    assert.equal(V.attuale,clip);
    assert(pesi.every(w=>Number.isFinite(w)&&w>=0&&w<=1));
    assert(pesi[dizionario.bocca_aperta]<=BOCCA_MAX);
    campioni.push(Object.fromEntries(nomi.map((nome,i)=>[nome,pesi[i]])));
  }
  // Salta mentre sono ancora alti i pesi di un accento.
  es.tempo=1.38;
  for(let i=0;i<frequenza/4;i++)visoGiocatore(p,1/frequenza);
  es.attivo=false;game.state='stop';ball.holder={team:teams[1]};
  for(let i=0;i<Math.ceil(frequenza*.3);i++)visoGiocatore(p,1/frequenza);
  assert.equal(V.attuale,null,clip+' sulla rimessa torna neutro');
  assert(Math.max(...pesi)<.001,clip+' esce anche con il vecchio inRete ancora alto');
  game.state='play';p.sprinting=true;
  visoGiocatore(p,1/frequenza);
  assert.equal(V.attuale,'effort','riprendono i normali stati di gioco');
  return t=>campioni[Math.round(t*frequenza)];
}
for(const clip of NOMI_CLIP_ESULTANZA) {
  const a=simula(clip,60), b=simula(clip,30);
  const apici=[];
  for(const t of [.5,.8,1,1.2,1.4,1.6,1.8,2,2.2]){
    apici.push(a(t).bocca_aperta);
    for(const n of nomi)assert(Math.abs(a(t)[n]-b(t)[n])<.10,clip+' resta in fase a 30 e 60 fps: '+n);
  }
  assert(Math.max(...apici)-Math.min(...apici)>.10,clip+' ha un rilascio visibile della mascella');
  if(clip==='celebrate_listen_crowd'){
    assert(a(1.05).bocca_aperta<.035&&a(1.05).sorriso_d<.04&&a(1.05).sopracciglia_su>.4);
    assert(a(.7).occhio_chiuso_d>.41&&a(1).occhio_chiuso_s<.01);
    assert(a(1.5).occhi_stretti>a(1.05).occhi_stretti+.18);
  }
  if(clip==='celebrate_water_slap'){
    assert(a(.97).bocca_aperta>a(1.19).bocca_aperta+.20 && a(1.40).bocca_aperta>a(1.19).bocca_aperta+.20);
    assert(a(1.40).sorriso_s<.01);
  }
  if(clip==='celebrate_call_team')assert(a(1.42).bocca_aperta>.40&&a(2.16).bocca_aperta<.07);
  if(clip==='celebrate_heart_taps')assert(a(.91).mento_su>.24&&a(1.45).mento_su>.24&&a(1.17).mento_su<.07);
}
// Stessi corpi e morph della partita. Nel pugno alto il fiato esce quando il
// polso sale; nel pugno raccolto resta chiuso più a lungo davanti al torace.
const marcatore={name:'Luca',num:7};
const scelte=new Set([1,2,3].map(n=>NOMI_CLIP_ESULTANZA[sceltaEsultanza(marcatore,n,'ordinario',false,'liberatoria')]));
assert.deepEqual(scelte,new Set(['celebrate_fist_pump_overhead','celebrate_charge_up_fist_pump','celebrate_water_throw']));
assert.equal(sceltaEsultanza(marcatore,3,'pareggio',true,'liberatoria'),sceltaEsultanza(marcatore,3,'pareggio',true));
for(const [clip,serra,grido,sollievo] of [
  ['celebrate_fist_pump_overhead',.62,1.02,1.76], ['celebrate_charge_up_fist_pump',.72,1.12,1.86]
]){
  const volto=simula(clip,60,[],false,'liberatoria'),lento=simula(clip,30,[],false,'liberatoria');
  assert(volto(serra).labbra_strette>.73 && volto(serra).bocca_aperta<.03);
  assert(volto(grido).bocca_aperta>.55 && volto(grido).sopracciglia_aggrottate>.40);
  assert(volto(sollievo).sorriso_d>.51 && volto(sollievo).sopracciglia_aggrottate<.03);
  for(let f=1;f<=144;f++){
    const prima=volto((f-1)/60),ora=volto(f/60);
    for(const n of nomi){
      if(!n.startsWith('occhio_chiuso')) assert(Math.abs(ora[n]-prima[n])<.075,clip+' discontinuità '+n);
      if(f%2===0) assert(Math.abs(ora[n]-lento(f/60)[n])<.09,clip+' fuori fase '+n);
    }
  }
}
// Lo slancio del compagno che stringe il pugno cambia solo quando il gol lo
// giustifica. Il ritorno e i tempi individuali di seduto e applausi restano leggibili.
const panca=(tempo,posto,emozione,forte=true)=>{
  const pesi=new Float64Array(5);
  pesiReazione(tempo,posto,forte,true,pesi,emozione);
  return pesi;
};
for(const forte of [true,false]){
  for(let posto=0;posto<5;posto++){
    for(let i=0;i<190;i++){
      const tempo=i/60;
      const base=panca(tempo,posto,null,forte),sfogo=panca(tempo,posto,'liberatoria',forte);
      if(posto!==1) assert.deepEqual(sfogo,base);
      assert(sfogo.every(k=>k>=0 && k<=1) && sfogo.reduce((a,b)=>a+b,0)<=1.00001);
      if(i){
        const prima=panca((i-1)/60,posto,'liberatoria',forte);
        assert(sfogo.every((k,n)=>Math.abs(k-prima[n])<.14));
      }
    }
  }
  assert(panca(.60,1,'liberatoria',forte)[3]>panca(.60,1,null,forte)[3]+.10);
  assert(panca(1,1,'liberatoria',forte)[2]>.99 && panca(1.6,1,'liberatoria',forte)[2]<.12);
  assert(panca(3,1,'liberatoria',forte).every(k=>k===0));
}
// Al pelo dell'acqua i contatti si discostano in entrambe le direzioni dal tempo del rig.
for(const manoS of [false,true])for(const impatti of [[.83,1.28],[.95,1.43]]){
  const campione=simula('celebrate_water_slap',60,impatti,manoS);
  for(const t of impatti) {
    assert(campione(t+.035).bocca_aperta>.26 && campione(t+.035).occhio_chiuso_d>.29);
    assert(campione(t+.14).occhio_chiuso_d<.13);
  }
  assert(campione((impatti[0]+impatti[1])/2).bocca_aperta<.06);
}
const parziale=preparaViso({morphTargetDictionary:{bocca_aperta:0},morphTargetInfluences:[0]});
assert(parziale && !parziale.mimica.ascolta.length);
assert.equal(preparaViso({}),null);
const reazione=t=>({team:t,mesh:{corpo:{viso:preparaViso({morphTargetDictionary:dizionario,morphTargetInfluences:Array(nomi.length).fill(0)})}}});
// Il tuffo parte prima dell'esito: una palla a portata di mano può ancora
// entrare. Reagiscono soltanto al riscontro già confermato per il tabellino.
const controllaParata=(confermata)=>{
  const tiratore=reazione(teams[0]),portiere=reazione(teams[1]);portiere.isGK=true;
  teams[0].players=[tiratore];teams[1].players=[portiere];
  Object.assign(game,{state:'play',time:350});
  Object.assign(ball,{holder:null,shooter:tiratore,inRete:false,state:'flight',kind:'shot',x:12});
  Object.assign(portiere,{parataIn:true,parataFatta:true});
  reazioneAllaParata('parata','Muro!',{p:portiere});
  visoGiocatore(portiere,1/60);
  assert.notEqual(portiere.mesh.corpo.viso.attuale,'euphoria');
  if(confermata){
    reazioneAllaParata('parata','Parata!',{p:portiere,extra:{esitoConfermato:true}});
    visoGiocatore(portiere,1/60);visoGiocatore(tiratore,1/60);
    assert.equal(portiere.mesh.corpo.viso.attuale,'focus');      // v1.85: il portiere non sorride dopo una parata, resta concentrato
    assert.equal(tiratore.mesh.corpo.viso.attuale,'disappointed');
    for(let i=0;i<60*3;i++)visoGiocatore(tiratore,1/60);      // nella serie dei rigori game.time è fermo: l'espressione finisce lo stesso
    assert.notEqual(tiratore.mesh.corpo.viso.attuale,'disappointed');
  }else{
    Object.assign(ball,{inRete:true,state:'dead'});Object.assign(game,{state:'stop',timer:1.6});
    visoGiocatore(portiere,1/60);visoGiocatore(tiratore,1/60);
    assert.equal(portiere.mesh.corpo.viso.attuale,'disappointed');
    assert.equal(tiratore.mesh.corpo.viso.attuale,'celebrate');
  }
};
controllaParata(true);controllaParata(false);
// Il compagno sullo sfondo e il portiere battuto hanno una reazione propria, finita alla rimessa.
const compagno=reazione(teams[0]),battuto=reazione(teams[1]);battuto.isGK=true;
teams[0].players=[compagno];teams[1].players=[battuto];
Object.assign(game,{state:'play',time:400});
Object.assign(ball,{holder:compagno,inRete:false,x:12});
visoGiocatore(compagno,1/60);
Object.assign(ball,{holder:null,inRete:true});
Object.assign(game,{state:'stop',timer:1.3});
for(let i=0;i<60;i++)for(const p of [compagno,battuto])visoGiocatore(p,1/60);
assert.equal(compagno.mesh.corpo.viso.attuale,'celebrate');
assert.equal(battuto.mesh.corpo.viso.attuale,'disappointed');
assert(compagno.mesh.corpo.viso.pesi[dizionario.sorriso_s]<.35);
ball.holder=battuto;
for(const p of [compagno,battuto]){
  visoGiocatore(p,1/60);
  assert.equal(p.mesh.corpo.viso.attuale,null);
}
console.log('PASS mimica delle '+NOMI_CLIP_ESULTANZA.length+' esultanze sui '+nomi.length+' morph del GLB: fasi, due sfoghi contestuali, reazione individuale in panchina, impatti destro/mancino, palpebre, Salta, 30/60 fps');

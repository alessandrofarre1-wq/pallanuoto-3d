import assert from 'node:assert/strict';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';

const teams=['ITA','HUN','GRE'].map(codice => ({
  codice, rosa:Array.from({length:5}, (_,i)=>({id:codice+i, nome:codice+i})),
}));
const nuovo=['presa_nominale','respinta_nominale','fuori_nominale','legno_nominale',
  'esclusione_nominale','rigore_parato_nominale','serie_parata_nominale'];
const vecchie=[], supplementari=[];
for (const team of teams) for (const [pos,p] of team.rosa.entries()) {
  const letture=pos===0 ? ['ricezione','parata_nominale','presa_nominale','respinta_nominale','rigore_parato_nominale','serie_parata_nominale']
    : ['ricezione','rete_nominale','fuori_nominale','legno_nominale','esclusione_nominale'];
  for(const delivery of letture){
    const id=delivery+'_'+p.id;
    (nuovo.includes(delivery)?supplementari:vecchie).push({id,phraseId:id,event:'player_name',speaker:'play_by_play',text:id,
      delivery,subjectIds:[team.codice+':'+p.id],url:'./audio/'+id+'.mp3'});
  }
}
const base=Array.from({length:200},(_,i)=>({id:'b'+i,phraseId:'b'+i,event:['pass','shot','goal','save'][i%4],speaker:'play_by_play',text:'Fatto '+i,url:'./audio/b'+i+'.mp3'}));
const costruisci = copie => catalogoPartita({teams:teams.slice(0,2),manifest:{clips:base},nomiConAzione:{clips:copie}}).manifest.clips;
const prime=costruisci(vecchie),complete=costruisci([...vecchie,...supplementari]);
assert.equal(complete.length,base.length+[...vecchie,...supplementari].filter(c=>!c.subjectIds[0].startsWith('GRE:')).length);
assert.equal(new Set(complete.map(c=>c.id)).size,complete.length);
assert.ok(!complete.some(c=>c.subjectIds?.some(id=>id.startsWith('GRE:'))));
assert.deepEqual(complete.slice(0,12).map(c=>c.id),prime.slice(0,12).map(c=>c.id));
assert.ok(complete.slice(0,120).every(c=>!nuovo.includes(c.delivery)));
for(const team of teams.slice(0,2)) for(const delivery of nuovo.filter(d=>d!=='serie_parata_nominale')){
  const posizione=complete.findIndex(c=>c.delivery===delivery&&c.subjectIds.includes(team.codice+':'+team.codice+
    ({presa_nominale:0,respinta_nominale:0,rigore_parato_nominale:0,fuori_nominale:1,legno_nominale:2,esclusione_nominale:3})[delivery]));
  assert.ok(posizione>=120 && posizione<180,team.codice+' '+delivery+' '+posizione);
}
console.log('PASS ordine dei primi file di partita e primi portieri/tiratori delle due rose.');

// Copre gli stessi percorsi del gioco per formazione predefinita e personalizzata.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { LEGGENDE } from '../src/dati/leggende.js';
import { profiloVisivo, valoriDisegno } from '../src/aspetto.js';
const loader=registerHooks({ load(url,context,next){
  if(url.endsWith('.json')) return {format:'module',source:'export default '+readFileSync(new URL(url),'utf8'),shortCircuit:true};
  return next(url,context);
}});
const {club,leggenda,listaValida,liste,ratingSquadra,rosa,squadra,squadre,tutti}=await import('../src/dati/rose.js');
loader.deregister();

// Club, nazionale, leggende e vecchi salvataggi passano dallo stesso profilo.
const perPersona=new Map(), compattezzaPerRuolo=new Map();
let condivisi=0,schede=0;
for(const s of [...squadre,...club,...LEGGENDE]){
  const atleti=tutti(s.codice);
  const forme=new Set();
  for(const g of atleti){
    const p=g.profilo, forma=valoriDisegno(p).forma;
    assert.equal(forma.length,4);
    assert.ok(forma.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
    assert.equal(p.sourceMetadata.formaViso.tipo,'generated');
    assert.ok(p.fisico.length===3&&p.fisico.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
    const firma=forma.join(',');
    assert.ok(!forme.has(firma),'Due compagni con la stessa geometria in '+s.codice);
    forme.add(firma);
    if(perPersona.has(g.id)){
      assert.deepEqual(p,perPersona.get(g.id),'Il cambio di squadra deve conservare il profilo di '+g.nome);
      condivisi++;
    }else{
      if(!compattezzaPerRuolo.has(g.ruolo))compattezzaPerRuolo.set(g.ruolo,[]);
      compattezzaPerRuolo.get(g.ruolo).push(p.fisico[0]);
    }
    perPersona.set(g.id,p);
    schede++;
  }
}
assert.ok(condivisi>0);
const altezze=[171,192,205].map(altezza=>profiloVisivo({id:'statura',altezza},'ITA'));
for(const [i,cm] of [171,192,205].entries()){
  const scala=valoriDisegno(altezze[i]).scala;
  assert.equal(scala,cm/192);
  assert.equal(profiloVisivo({id:'statura',altezza:String(cm)},'ITA').heightScale,scala);
  const scalaPrecedente=Math.max(.95,Math.min(1.05,1+(cm-192)/192*.6));
  assert.equal(valoriDisegno({...altezze[i],appearanceVersion:2,heightScale:scalaPrecedente}).scala,scala);
}
assert.equal(profiloVisivo({id:'altezza-illeggibile',altezza:1},'CAN').sourceMetadata.heightScale.tipo,'generated');
const atletaClub={id:'club-A-1',club:'A',nazione:'ITA',nomeCompleto:'Mario Rossi'};
const trasferito={...atletaClub,id:'club-B-3',club:'B',num:3};
assert.deepEqual(profiloVisivo(atletaClub,'ITA').forma,profiloVisivo(trasferito,'ITA').forma);
const attuale=profiloVisivo({id:'carriera-1'},'ITA');
const precedente={...attuale};
for(const campo of ['forma','sopracciglia','tintaSopracciglia','fisico','sfumaturaPelle']) delete precedente[campo];
const storico=valoriDisegno(precedente),disegnoAttuale=valoriDisegno(attuale);
assert.equal(attuale.sfumaturaPelle.length,3);
for(const campo of ['tono','forma','sopracciglia','tintaSopracciglia','fisico']){
  assert.deepEqual(storico[campo],disegnoAttuale[campo],'Vecchio salvataggio, aspetto disegnato: '+campo);
}
assert.deepEqual(valoriDisegno({...precedente,skinTone:-1}).tono,
  valoriDisegno({...precedente,skinTone:undefined}).tono);
assert.deepEqual(valoriDisegno({...precedente,eyeColor:undefined}).iride,
  valoriDisegno({...precedente,eyeColor:'marroni'}).iride);
const mediana=valori=>valori.toSorted((a,b)=>a-b)[Math.floor(valori.length/2)];
const centroboa=compattezzaPerRuolo.get(1),esterni=[2,3,4,5].flatMap(r=>compattezzaPerRuolo.get(r));
assert.ok(mediana(centroboa)>mediana(esterni)+.7);
assert.ok(Math.max(...centroboa)-Math.min(...centroboa)>.45);
const colore=aspetto=>valoriDisegno(profiloVisivo({id:'stesso-giocatore',aspetto},'ITA'));
const chiaro=colore({capelli:'castano',sopracciglia:'biondo',occhi:'azzurri'});
const scuro=colore({capelli:'castano',sopracciglia:'nero',occhi:'marroni'});
assert.deepEqual(chiaro.capelli,scuro.capelli);
assert.ok(chiaro.tintaSopracciglia[0]>scuro.tintaSopracciglia[0]*2);
assert.ok(chiaro.iride[2]>scuro.iride[2]*2);
const tagliSalvati=['rasato','molto_corto','riccio_corto','medio_riccio','medio_liscio','lunghi'];
assert.deepEqual(tagliSalvati.map(taglio=>colore({taglio}).ciocche),[0,0,0,1,1,2]);
const tagliInGioco=new Set([...perPersona.values()].map(profilo=>valoriDisegno(profilo).ciocche));
assert.deepEqual(tagliInGioco,new Set([0,1,2]));
const glabro=profiloVisivo({id:'stesso-id',aspetto:{peluria:'glabro',barba:'barba_piena'}},'ITA');
const agliArti=profiloVisivo({id:'stesso-id',aspetto:{peluria:'arti',barba:'barba_piena'}},'ITA');
assert.equal(glabro.sourceMetadata.bodyHair.tipo,'verified');
assert.equal(glabro.variantePeluria,agliArti.variantePeluria);
assert.equal(valoriDisegno(glabro).barba,valoriDisegno(agliArti).barba);
assert.notEqual(valoriDisegno(glabro).peluria,valoriDisegno(agliArti).peluria);
const dragusin=tutti('ROU').find(g=>g.id==='p_b699791b13ca6db6');
assert.equal(dragusin.profilo.beardStyle,'baffi');
assert.equal(dragusin.profilo.sourceMetadata.beardStyle.tipo,'verified');
assert.equal(valoriDisegno(dragusin.profilo).barba,colore({barba:'baffi'}).barba);
assert.deepEqual(['nessuna','barba_leggera','barba_corta','barba_piena'].map(beardStyle=>
  valoriDisegno({...precedente,beardStyle}).barba),[0,1,2,3],'Gli stili già salvati mantengono il proprio indice');
const toniReali=[...perPersona.values()].map(profilo=>valoriDisegno(profilo).tono);
assert.ok(toniReali.every(t=>t.length===3&&t.every(v=>Number.isFinite(v)&&v>0)));
const toniDistinti=new Set(toniReali.map(t=>t.map(v=>v.toFixed(2)).join(',')));
assert.ok(toniDistinti.size>40,'La carnagione deve variare anche fra atleti della stessa classe di pelle');
console.log(`PASS identità visiva: ${schede} schede, ${condivisi} profili condivisi, ${perPersona.size} id.`);

const attuali=new Set([...club,...squadre].map(x=>x.codice));
const id=new Set();
for(const c of LEGGENDE){
  assert.equal(leggenda(c.codice),c);
  assert.equal(squadra(c.codice).nome,c.nome);
  assert.ok(!attuali.has(c.codice));
  assert.ok(c.nome.includes(c.stagione));
  const titolari=rosa(c.codice);
  assert.equal(titolari.length,13);
  assert.ok(listaValida(titolari));
  assert.equal(new Set(titolari.map(g=>g.num)).size,13);
  assert.equal(titolari[0].ruolo,0);
  assert.ok(titolari.slice(1,7).every(g=>g.ruolo!==0));
  assert.ok(Number.isFinite(ratingSquadra(c.codice)));
  for(const g of tutti(c.codice)){
    assert.ok(!id.has(g.id)); id.add(g.id);
    assert.ok(g.nomeIntero && g.ruoli.includes(g.ruolo));
    assert.ok(g.statisticheStimate && g.ovr>=40 && g.ovr<=99);
    assert.equal(Object.keys(g.s).length,13);
    assert.ok(Object.values(g.s).every(s=>Number.isInteger(s)&&s>=40&&s<=99));
  }
}
assert.match(leggenda('PE88').palmares,/Coppa dei Campioni/);
assert.deepEqual(tutti('PE88').filter(g=>g.ruolo===0).map(g=>g.nome),['Ballerini','Mundula']);
assert.equal(tutti('PS05').find(g=>g.nome==='Agrillo').ruolo,0);
assert.deepEqual(tutti('PR07').filter(g=>g.ruolo===0).map(g=>g.nome),['Tempesti']);
assert.deepEqual(tutti('PB11').filter(g=>g.ruolo===0).map(g=>g.nome),['Soro','Živojinović']);

// La scheda e i voti appartengono alla stagione, ma il viso e le proporzioni sono della persona.
for(const [nome,prima,dopo] of [['Maurizio Felugo','PS05','PR07'],['Vladimir Vujasinović','PR07','PB11']]){
  const edizioni=[prima,dopo].map(c=>tutti(c).find(g=>g.nomeIntero===nome));
  assert.notEqual(edizioni[0].id,edizioni[1].id);
  const tratti=edizioni.map(g=>{
    const {playerId,...profilo}=g.profilo;
    assert.equal(playerId,g.id);
    return profilo;
  });
  assert.deepEqual(tratti[0],tratti[1],nome+' deve mantenere la stessa identità visiva');
}

const cagliari=leggenda('RN09'), disponibili=tutti('RN09'), base=rosa('RN09');
assert.equal(cagliari.allenatore,'Curreli');
assert.equal(cagliari.impianto,'su-siccu');
assert.match(cagliari.palmares,/Serie A2/);
assert.deepEqual(base.slice(0,7).map(g=>g.num),cagliari.formazione);
assert.deepEqual(base.map(g=>g.num).sort((a,b)=>a-b),Array.from({length:13},(_,i)=>i+1));
assert.equal(base.find(g=>g.num===4).altezza,205);
assert.equal(base.find(g=>g.num===2).mano,'S');
assert.equal(base.find(g=>g.num===11).nomeIntero,'Nenci');
assert.deepEqual(disponibili.filter(g=>g.numDb===2).map(g=>g.nome),['A. Diana','Dore','Loi']);
assert.equal(base.find(g=>g.num===2).nome,'A. Diana');
for(const cognome of ['Panico','Guidi','Curgiolu','Del Giudice','Stevelli']){
  assert.ok(!disponibili.some(g=>g.nome===cognome));
  assert.match(cagliari.archivio.join(' '),new RegExp(cognome));
}
const scelta=[...base.filter(g=>g.num!==7&&g.num!==8),...disponibili.filter(g=>!g.inRosa13)];
liste.RN09=scelta.map(g=>g.id);
const partita=rosa('RN09');
assert.equal(partita.length,13);
assert.equal(new Set(partita.map(g=>g.num)).size,13);
assert.equal(partita.find(g=>g.nome==='A. Diana').num,2);
assert.ok(partita.some(g=>g.nome==='Loi')&&partita.some(g=>g.nome==='Dore'));
delete liste.RN09;
assert.deepEqual(rosa('RN09').map(g=>g.id),base.map(g=>g.id));
console.log('PASS Leggende: quattro campioni d’Europa, Cagliari A2, statistiche e convocazioni di partita.');

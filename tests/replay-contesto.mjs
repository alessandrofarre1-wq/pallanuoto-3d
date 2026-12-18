import assert from 'node:assert/strict';
globalThis.window={};
const {ball,game,teams}=await import('../src/stato.js');
const {azzeraReplay,datiGolReplay,infoGolInDiretta,registraTiroReplay,segnalaGolReplay,soggettoEsultanza,statoReplay,stessaIdentitaGol}=await import('../src/replay.js');
const {sceltaEsultanza,ESULTANZE}=await import('../src/grafica/esultanza-registrata.js');
const {default:dati}=await import('../src/grafica/dati/esultanze-v12.js');

function atleta(t,uid,num,isGK=false) { return {uid,num,name:'Atleta '+uid,team:t,isGK,x:t.dir*6,z:0}; }
for(const t of teams) t.players=[atleta(t,t.idx*7,1,true),atleta(t,t.idx*7+1,2)];

for(const squadra of teams) {
  const avversaria=teams[1-squadra.idx],p=squadra.players[1],gk=squadra.players[0];
  for(const [tempo,secondi,golFatti,golSubiti,atteso,portiere] of [
    [4,12,8,7,'decisivo',true], [4,30,8,7,'decisivo',true], [4,30.01,8,7,'ordinario',false],
    [3,0,8,7,'ordinario',false], [4,0,8,8,'pareggio',true], [2,80,2,2,'pareggio',false],
    [4,2,9,7,'ordinario',false], [3,90,7,3,'ampioVantaggio',false], [4,1,3,7,'ordinario',false]
  ]) {
    azzeraReplay(); game.period=tempo; game.clock=secondi; game.state='stop';
    squadra.score=golFatti; avversaria.score=golSubiti;
    ball.shooter=p; registraTiroReplay(p,{tipo:'shot',distanza:6});
    const info=datiGolReplay(squadra);
    assert.equal(info.contestoGol,atteso);
    assert.equal(info.secondi,secondi);
    assert.equal(stessaIdentitaGol(p,info),true);
    assert.equal(!!info.portiere,portiere);
    assert.equal(stessaIdentitaGol(gk,info.portiere),portiere,'festeggia il portiere della squadra a segno');
    assert.equal(stessaIdentitaGol(avversaria.players[0],info.portiere),false);
    assert.equal(stessaIdentitaGol({...gk,name:'Sostituto'},info.portiere),false);
    const riprendi=()=>{}; game.after=riprendi;
    segnalaGolReplay(info,riprendi);
    squadra.score=0; game.clock=160; game.period=1;
    assert.equal(statoReplay().info,info);
    assert.equal(infoGolInDiretta().contestoGol,atteso,'contesto fissato al gol');
    if(portiere) assert(Object.isFrozen(info.portiere));
    game.after=null; assert.equal(infoGolInDiretta(),null,'il gol terminato non innesca altri gesti');
  }
  for(const [periodo,secondi,contestoGol,soggetto] of [
    [4,10,'pareggio',gk], [4,0,'pareggio',gk], [4,10.01,'pareggio',p],
    [3,0,'pareggio',p], [4,2,'decisivo',p], [4,2,'ampioVantaggio',p]
  ]) {
    const info={periodo,secondi,contestoGol};
    assert.equal(soggettoEsultanza(info,p,gk),soggetto);
    assert.equal(soggettoEsultanza(info,p,null),p,'portiere uscito');
    assert.equal(soggettoEsultanza(info,null,gk),gk,'marcatore indisponibile');
    assert.equal(soggettoEsultanza(info,null,null),null,'nessun atleta della squadra disponibile');
  }
  gk.uscendo=true; game.period=4; game.clock=2; squadra.score=5; avversaria.score=4;
  assert.equal(datiGolReplay(squadra).portiere,null,'nessuna reazione del portiere che sta uscendo');
  gk.uscendo=false; gk.excluded=true;
  assert.equal(datiGolReplay(squadra).portiere,null,'nessuna reazione per un espulso');
  gk.excluded=false;
}
// Il nome del gesto si fissa al gol. Una mira sotto il braccio può sfociare in
// un tiro ordinario, e un tiro ordinario può passare davvero sotto il braccio.
for(const squadra of teams) {
  const p=squadra.players[1], avversaria=teams[1-squadra.idx];
  function tiro(stato={}, dati={}) {
    Object.assign(ball,{shooter:p,daTiro:true,inRete:true,kind:'shot',varianteTiro:null,
      sottoBraccioConfermato:false,skipped:false,toccoPortiere:false,toccoDifesa:null,rigore:false},stato);
    registraTiroReplay(p,{tipo:'shot',distanza:6,...dati});
    return datiGolReplay(squadra);
  }
  assert.equal(tiro({varianteTiro:'sottoBraccio'}).firma,'TIRO DA FUORI');
  const verificato=tiro({sottoBraccioConfermato:true});
  assert.equal(verificato.firma,'SOTTO BRACCIO'); assert.equal(verificato.nome,p.name);
  assert.equal(datiGolReplay(avversaria).firma,'GOL');
  for(const stato of [{toccoPortiere:true},{toccoDifesa:avversaria.players[1]},{kind:'rebound'},{skipped:true},{inRete:false}])
    assert.equal(tiro({sottoBraccioConfermato:true,...stato}).firma,'TIRO DA FUORI');
  for(const varianteTiro of ['controtempoLato','controtempoRicaduta','controtempoRitmo'])
    assert.equal(tiro({varianteTiro},{distanza:3}).firma,'CONTROTEMPO');
  assert.equal(tiro({varianteTiro:'controtempoRitmo'},{rigore:true}).firma,'RIGORE');
  assert.equal(tiro({sottoBraccioConfermato:true},{tipo:'beduina'}).firma,'BEDUINA');
  ball.shooter=squadra.players[0];
  assert.equal(datiGolReplay(squadra).firma,'GOL','la tecnica appartiene al rilascio del marcatore');
  assert.equal(verificato.firma,'SOTTO BRACCIO','il tiro successivo non cambia il replay del gol precedente');
}
const p=teams[0].players[1],clip=(gol,contesto,portiere=false)=>dati.clips[sceltaEsultanza(p,gol,contesto,portiere)].name;
const gesti=(contesto)=>new Set(Array.from({length:80},(_,i)=>clip(i,contesto)));
assert.equal(ESULTANZE.length,7);
assert.deepEqual(gesti('decisivo'),new Set(['celebrate_double_fist_pump','celebrate_charge_up_fist_pump','celebrate_bolt_to_di_world']));
assert.deepEqual(gesti('pareggio'),new Set(['celebrate_water_slap','celebrate_fist_pump_overhead']));
assert.deepEqual(gesti('ampioVantaggio'),new Set(['celebrate','celebrate_point_assist']));
assert.equal(clip(9,'decisivo'),clip(9,'decisivo'));
assert.equal(clip(2,'decisivo',true),'goalie_save_fist_roar');
assert.equal(clip(2,'pareggio',true),'goalie_save_arms_wide');
console.log('PASS esultanze su 18 situazioni di punteggio e tempo, identità, cambio, soggetto del primo piano e clip dal pacchetto; firme di entrambe le squadre');

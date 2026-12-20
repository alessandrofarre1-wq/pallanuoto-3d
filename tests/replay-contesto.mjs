import assert from 'node:assert/strict';
globalThis.window={};
const {ball,game,teams}=await import('../src/stato.js');
const {azzeraReplay,datiGolReplay,infoGolInDiretta,registraTiroReplay,segnalaGolReplay,soggettoEsultanza,statoReplay,stessaIdentitaGol}=await import('../src/replay.js');
const {sceltaEsultanza,ESULTANZE,NOMI_CLIP_ESULTANZA}=await import('../src/grafica/esultanza-registrata.js');
const {pianoPrimoPiano,preparaPrimoPiano}=await import('../src/grafica/replay-camera.js');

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
const p=teams[0].players[1],clip=(gol,contesto,portiere=false)=>NOMI_CLIP_ESULTANZA[sceltaEsultanza(p,gol,contesto,portiere)];
const gruppi={
  decisivo:['celebrate_double_fist_pump','celebrate_charge_up_fist_pump','celebrate_bolt_to_di_world','celebrate_listen_crowd','celebrate_heart_taps','celebrate_lift_crowd'],
  pareggio:['celebrate_water_slap','celebrate_fist_pump_overhead','celebrate_call_team','celebrate_water_throw'],
  ampioVantaggio:['celebrate','celebrate_point_assist','celebrate_heart_taps'],
  ordinario:['celebrate','celebrate_fist_pump_overhead','celebrate_point_assist','celebrate_heart_taps','celebrate_call_team'],
  liberatoria:['celebrate_charge_up_fist_pump','celebrate_fist_pump_overhead','celebrate_water_throw'],
};
assert.equal(ESULTANZE.length,12);
assert.deepEqual(new Set(Object.values(gruppi).flat()),new Set(ESULTANZE),'tutte le clip del marcatore hanno almeno un contesto');
for(const squadra of teams){
  const marcatore=squadra.players[1],gk=squadra.players[0];
  for(const [contesto,nomi] of Object.entries(gruppi)){
    const emozione=contesto==='liberatoria'?contesto:null;
    const esiti=emozione?['ordinario','pareggio','decisivo']:[contesto];
    for(const esito of esiti){
      const scegli=gol=>NOMI_CLIP_ESULTANZA[sceltaEsultanza(marcatore,gol,esito,false,emozione)];
      // Un 2–2, 3–3, … ha sempre un totale pari. Per 2–1, 3–2, … è dispari.
      // Provare tutti gli interi nasconderebbe i gesti irraggiungibili per lo stesso atleta.
      const totale=i=>esito==='pareggio'?4+2*i:esito==='decisivo'?3+2*i:5+i;
      const giro=nomi.map((_,i)=>scegli(totale(i)));
      assert.deepEqual(new Set(giro),new Set(nomi),squadra.short+' '+esito+' '+contesto);
      assert.notEqual(scegli(totale(nomi.length-1)),scegli(totale(nomi.length)),'gesti diversi al cambio di giro');
      for(const [i,nome] of giro.entries())assert.equal(scegli(totale(i)),nome,'il replay ripete il gesto dello stesso gol');
    }
  }
  for(const [esito,nome] of [['pareggio','goalie_save_arms_wide'],['decisivo','goalie_save_fist_roar']]){
    assert.equal(NOMI_CLIP_ESULTANZA[sceltaEsultanza(gk,7,esito,true,'liberatoria')],nome);
  }
}
for(const [indice,nome] of ESULTANZE.entries()){
  window.__esultanza=indice;assert.equal(clip(9,'ordinario'),nome);
  window.__esultanza=nome;assert.equal(clip(9,'ordinario'),nome);
}
delete window.__esultanza;
assert.equal(clip(9,'decisivo'),clip(9,'decisivo'));
assert.equal(clip(2,'decisivo',true),'goalie_save_fist_roar');
assert.equal(clip(2,'pareggio',true),'goalie_save_arms_wide');
// Chi ascolta gli spalti mostra la mano alla camera. Se c'è un atleta in mezzo,
// rimane disponibile una vista libera davanti al viso, da entrambi i lati del campo.
const posizioni=[0,0,0,0,.4,0,0,.5,.12,0,.3,-.25];
for(const dir of [1,-1])for(const lato of [1,-1]){
  const viso=dir===1?0:Math.PI;
  const camera=altri=>preparaPrimoPiano(pianoPrimoPiano(),posizioni,altri,dir*12.5,viso,lato);
  const libero=camera([]);
  assert.ok(Math.abs(libero.ang-viso-lato*.65)<1e-8,'tre quarti della mano che ascolta');
  assert.equal(libero.verso,lato);
  const ostacolo=camera([dir,.4,dir*lato*1.3]);
  assert.equal(ostacolo.ang,viso,'vista frontale libera con un atleta sul lato che ascolta');
}
// Il difensore vicino alla macchina ha peso solo quando nasconde il marcatore.
const ritratto=altri=>preparaPrimoPiano(pianoPrimoPiano(),posizioni,altri,12.5,0).ang;
const sgombro=ritratto([]);
assert.equal(ritratto([1.85,.4,1.3]),sgombro,'un difensore fuori quadro lascia il tre quarti sul viso');
assert.notEqual(ritratto([1.1,.4,.45]),sgombro,'se copre il viso si cambia lato');
console.log('PASS esultanze su 18 situazioni di punteggio e tempo, identità, cambio, soggetto del primo piano e rotazione dei dodici gesti del marcatore; firme di entrambe le squadre');

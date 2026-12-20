import assert from 'node:assert/strict';
import {avviaMotoreNode} from './motore-node.mjs';
avviaMotoreNode();
globalThis.window=globalThis;
window.__rnd=()=>.77;
const S=await import('../src/stato.js');
const {applicaSquadre,riservaPer}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {chiediCambio,comparsePerReplay,zonaCambi,scegliZonaCambio}=await import('../src/panchina.js');
const {update}=await import('../src/partita.js');
const {aggiornaPulsanteCambi}=await import('../src/panchinaVista.js');
const testo={},pulsante={dataset:{},querySelector:()=>testo};
globalThis.document={getElementById:id=>id==='tCambi'?pulsante:null};
const {azzeraStatistiche}=await import('../src/statistiche.js');
const dt=1/60,linea=-10.2;

function gara(verso){
  applicaSquadre('ITA','HUN');azzeraStatistiche();S.fight.active=false;
  Object.assign(S.game,{state:'play',time:100,period:1,clock:110,shot:28,possT:100,after:null,scattando:false,
    autoplay:false,penalty:null,cambiLiberi:false,rigoriFinali:null,fermoFallo:null,rimessaLaterale:null,rigoreDifferito:null});
  const h=S.teams[0].players[0];
  const sequenze=S.teams.map((t,idx)=>{
    t.dir=idx?-verso:verso;
    applicaSchema(t,copiaSchema('arco'));
    Object.assign(t,{human:idx===0,defPlay:2,prossimoControllo:Infinity,coda:[],cambio:null,score:0});
    for(const q of t.players){
      const x=q.isGK?-(12*t.dir):t.dir*(-6+.6*q.i),z=q.isGK?0:(q.i-3)*2;
      Object.assign(q,{x,z,fx:t.dir,fz:0,vx:0,vz:0,lagX:x,lagZ:z,oriz:0,stamina:1,uscendo:false,excluded:false,
        charging:false,act:null,cut:null,stunUntil:0,decideT:99,freeThrow:false,pressatoUntil:0,cinqueCambio:null});
    }
    const p=t.players[3],g=riservaPer(p),vecchia=p.scheda,vicina=(verso===1)===(idx===0);
    // In una squadra aspetta chi deve uscire. Nell'altra deve aspettare chi entra.
    Object.assign(p,{x:vicina?-t.dir:4*t.dir,z:vicina?-9.2:8.7});
    return {t,p,g,vecchia,c:comparsePerReplay[t.idx],vicina,passi:[],ultimo:new Map(),attesa:0,attesaUscente:0,
      contatto:false,entrato:false,fatto:false,maxPasso:0,minDistacco:Infinity,minZ:Infinity};
  });
  // v1.50: la zona del cinque dipende dall'azione, quindi la palla è già al portiere quando si chiede il cambio.
  S.setCtrl(h);giveBall(h);
  for(const s of sequenze)assert.ok(chiediCambio(s.t,s.p,s.g,true));
  for(let i=0;i<60*27;i++){
    update(dt);
    assert.equal(S.game.state,'play','si continua a giocare mentre avvengono i cambi');
    assert.equal(S.ctrl,h,'il controllo resta al portiere umano con la palla');
    for(const s of sequenze){
      const {t,p,c,g,vecchia}=s,C=t.cambio;
      assert.equal(t.defPlay,2);
      assert.equal(t.players.length,7);
      assert.equal(t.rosa.filter(q=>q.inAcqua).length,7,'sette identità in campo per squadra');
      if(!C){if(s.entrato)s.fatto=true;continue;}
      assert.equal(C.schedaUscente,vecchia);assert.equal(C.entra,g);
      if(t.idx===0){
        aggiornaPulsanteCambi(true);
        assert(testo.innerHTML.includes('<b>'+vecchia.nome+' → '+g.nome+'</b>'),'cognomi distinti anche dopo lo scambio delle schede');
      }
      const passo=C.fase==='esce'?C.tratto:C.fase;
      if(passo!==s.passi.at(-1))s.passi.push(passo);
      const viste=new Map();
      for(const q of [p,c].filter(q=>q===p||q.visibile)){
        assert(!viste.has(q.num),'una sola figura per calotta nel medesimo fotogramma');
        const prima=s.ultimo.get(q.num);
        if(prima)s.maxPasso=Math.max(s.maxPasso,Math.hypot(q.x-prima.x,q.z-prima.z));
        viste.set(q.num,{x:q.x,z:q.z});
      }
      s.ultimo=viste;
      if(passo==='tuffo'||passo==='corsia'||passo==='attesa'){
        assert.equal(p.scheda,vecchia);assert.equal(c.num,g.num);
        assert(c.z<linea,'dal tuffo fino al cinque si resta nella corsia esterna');
        s.minZ=Math.min(s.minZ,c.z);
        if(passo==='attesa')s.attesa+=dt;
        if(passo==='tuffo')assert((c.x-S.ownGoalX(t))*t.dir<0,'la riserva entra in acqua dietro la propria linea di porta');
        const z=zonaCambi(t);
        if(passo==='corsia'&&Math.hypot(p.x-z.x,p.z-z.z)<.24&&Math.hypot(c.x-p.x,c.z-p.z)>1)s.attesaUscente+=dt;
      }
      if(passo==='cinque'){
        assert.equal(p.scheda,vecchia);assert.equal(c.num,g.num);
        assert(c.z<linea&&p.z<linea,'il cinque avviene fuori campo');
        // v1.50 (Ale): il cinque può avvenire fra la linea di porta e la metà vasca, nel punto scelto all'inizio del cambio
        const daPorta=(c.x-S.ownGoalX(t))*t.dir;
        assert(daPorta>0&&daPorta<12.5,'propria metà, fra la linea di porta e la metà vasca');
        assert(Math.abs(p.x-C.zonaX)<.3,'cinque nel punto scelto');
        s.zona=+((C.zonaX-S.ownGoalX(t))*t.dir).toFixed(1);
        const a=p.cinqueCambio,b=c.cinqueCambio;
        if(a&&a.u>=.52&&a.u<=.68){
          assert.equal(a.altro,c);assert.equal(b.altro,p);assert.equal(a.u,b.u);
          assert.deepEqual(a.punto,b.punto);
          s.contatto=true;
        }
      }
      if(passo==='entra'){
        s.minDistacco=Math.min(s.minDistacco,Math.hypot(p.x-c.x,p.z-c.z));
        assert(C.contattoMani,'contatto registrato dalla partita');
        assert(s.contatto,'entrare richiede il cinque già avvenuto');
        assert.equal(p.scheda,vecchia);
      }
      if(p.scheda===g&&!s.entrato){
        assert(s.contatto&&s.passi.includes('entra'));
        assert(p.z>linea&&c.z<linea,'entra la nuova identità, quella precedente resta all’esterno');
        assert.equal(c.num,vecchia.num);assert.equal(vecchia.inAcqua,false);
        s.entrato=true;
      }
    }
    if(sequenze.every(s=>s.fatto))break;
  }
  for(const s of sequenze){
    assert(s.fatto,s.t.short+' '+s.passi.join(' → '));
    assert.deepEqual(s.passi.filter(p=>p!=='attesa'),['tuffo','corsia','cinque','entra','uscita']);
    // v1.50: il punto del cinque si sceglie perché i due arrivino insieme; chi arriva prima aspetta l'altro, mai a lungo.
    assert(s.attesa+s.attesaUscente<1.5,s.t.short+' attese brevi nel punto scelto '+JSON.stringify([s.zona,s.attesaUscente,s.attesa]));
    assert(s.maxPasso<.18,s.t.short+' salto di identità '+s.maxPasso.toFixed(3)+' m');
    assert(s.minDistacco>.49,'il sostituto attraversa la corda accanto al titolare, distanza minima '+s.minDistacco);
    assert(!s.c.visibile);
  }
  return sequenze.map(s=>({squadra:s.t.short,verso:s.t.dir,zona:s.zona,attese:[+s.attesaUscente.toFixed(2),+s.attesa.toFixed(2)],passoMax:+s.maxPasso.toFixed(3),minDistacco:+s.minDistacco.toFixed(3)}));
}
// v1.50: il punto del cinque sta fra la linea di porta e la metà vasca e segue l'azione (palla e posizione di chi esce).
function zone(){
  applicaSquadre('ITA','HUN');const t=S.teams[0];t.dir=1;const p=t.players[3],dir={};
  for(const [nome,bx,px,pz] of [['difesa',-11,-10,-3],['attacco',10,4,8.7],['centro',0,-1,-9.2]]){
    S.ball.x=bx;S.ball.z=0;Object.assign(p,{x:px,z:pz});
    dir[nome]=(scegliZonaCambio(t,p)-S.ownGoalX(t))*t.dir;
    assert(dir[nome]>=1.5-1e-6&&dir[nome]<=11.6+1e-6,nome+' cinque fra la linea di porta e la metà vasca '+dir[nome]);
  }
  assert(dir.difesa<3,'in difesa vicino alla propria porta '+dir.difesa);
  assert(dir.attacco>10,'in attacco vicino alla metà vasca '+dir.attacco);
  return dir;
}
console.log('PASS zone del cinque',JSON.stringify(zone()));
console.log('PASS cambi volanti simultanei',JSON.stringify([...gara(1),...gara(-1)]));

// v1.83 (Ale: «Attacco contro pressing, zone e zona M: è la parte del documento di Litvak»). Moduli veri del gioco, senza browser: contro la M
// il 2 o il 4 entra e resta davanti alla porta con il centroboa, il 3 prende il suo posto; contro la zona gli schemi partono con la palla
// larga e chi riceve avanza finché non gli escono; contro il pressing chi è marcato stretto va verso la porta e torna fuori a ricevere.
// Uso: npm run attacco-difese
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX,allPlayers}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {uomoDi}=await import('../src/ia.js');
const E=await import('../src/entrate.js');
const C=await import('../src/chiamate-attacco.js');
const D=await import('../src/lettura-difesa.js');
const M=await import('../src/smarcamento.js');
const {uomoAlTre}=await import('../src/zona-emme.js');
const {humanPassTarget,liberatoDalloSchema}=await import('../src/tiri.js');
const {update}=await import('../src/partita.js');
const {LETTURA_DIFESA:L,SMARCAMENTO:S,ZONA_EMME}=await import('../src/taratura.js');
applicaSquadre('ITA','HUN');
const [att,dif]=teams,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),prof=p=>Math.abs(goalX(att)-p.x),lato=p=>p.z*att.dir;
function scena({dir=1,portatore=5,difesa=3,zona=null,umano=false,seme:s=1}={}){
  seme=s*7919+13;att.dir=dir;dif.dir=-dir;const gx=goalX(att);
  Object.assign(G,{state:'play',time:Math.max(300,G.time)+60,period:1,clock:180,shot:22,passaggi:6,after:null,penalty:null,rigoriFinali:null,rigoreDifferito:null,fermoFallo:null,arcade:null,possTeam:att,autoplay:!umano,scattando:false});
  G.possT=G.time-6;att.human=umano;dif.human=false;
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));E.resetDisposizioneTattica(t);
    Object.assign(t,{coda:[],cambio:null,prossimoControllo:Infinity,contro:null,timeouts:0,fugaFino:0,postiT:-1,postiAssegnati:null,rotazioneChiamate:null,giroSchemi:0,schemiPossesso:null,schemiVisti:null,zonaScelta:null,
      schemaStato:{possT:G.possT,schema:t.schema,next:Infinity,entrata:0}});}
  dif.defPlay=difesa;if(zona){dif.zonaScelta=zona;dif.zona={n:zona,possT:G.possT};}
  for(const p of allPlayers)Object.assign(p,{excluded:false,uscendo:false,act:null,charging:false,chargeT:0,cut:null,girata:null,oriz:0,stamina:.85,pf:0,pressatoUntil:0,pressatoDa:null,stunUntil:0,tackleCD:1,
    colpi:[],areaT:0,freeThrow:false,turnedUntil:0,fakeUntil:0,ricevutoInEntrata:false,ricevutoPassaggio:false,alVolo:false,shootNext:false,decideT:1,reazioneT:0,appoggio:null,ricevutoT:G.time,fx:p.team.dir,fz:0,vx:0,vz:0});
  const r=()=>(window.__rnd()-.5)*1.2;
  for(const p of att.players){const [d,z]=p.isGK?[24.3,0]:att.schema.attacco[p.i-1];p.x=(12.5-d-(p.isGK?0:r()*.6))*dir;p.z=(z+(p.isGK?0:r()))*dir;}
  Object.assign(dif.players[0],{x:11.7*dir,z:0});E.occupanteAttacco(att,1);
  for(const d of dif.players)if(!d.isGK){const a=uomoDi(d),l=dist({x:gx,z:0},a)||1;d.x=a.x+(gx-a.x)/l*1.1;d.z=a.z-a.z/l*1.1;d.lagX=a.x;d.lagZ=a.z;}
  const h=att.players[portatore];giveBall(h);Object.assign(B,{state:'held',holder:h,x:h.x,z:h.z,holdTime:.2});h.ricevutoT=G.time;setCtrl(umano?h:null);
  return h;
}

// ---------- doppio centroboa ----------
// La lettura: solo contro la M; entra il compagno lontano dalla palla; con la palla al 3 dalla parte dove il centroboa non è.
for(const dir of [1,-1]){
  scena({dir,portatore:5,umano:true});assert.ok(E.sceltaSchema(att,'W'),'contro la M c’è');assert.equal(D.chiEntra(att),4,'palla al 4, entra il 2');
  scena({dir,portatore:4,umano:true});assert.equal(D.chiEntra(att),5,'palla al 2, entra il 4');
  scena({dir,portatore:6,umano:true});Object.assign(att.players[6],{z:0});att.players[1].z=.8*dir;assert.equal(D.chiEntra(att),5);att.players[1].z=-.8*dir;assert.equal(D.chiEntra(att),4);
  for(const difesa of [0,1,2]){scena({dir,portatore:5,umano:true,difesa});assert.ok(!E.sceltaSchema(att,'W'),'contro le altre difese no');}
}
// Il computer lo sceglie da solo appena ha riconosciuto la M; entra uno, il 3 prende il suo posto, il centroboa sta dall'altra parte e
// restano così fino alla fine dell'azione. Il 3 non tira da fuori (v1.84: se nel frattempo è lui quello davanti alla porta può tirare; v2.58: né si
// conta quando, con il doppio centroboa, ha preso il posto del 2 o del 4: lì può tirare. Prima capitava 2 volte su 360 azioni e nelle 72 della prova mai).
{
  let partiti=0,formati=0,restano=0,vicini=0,fuori=0,tiriTre=0,tiri=0,volte=0,passi=0;
  for(let k=0;k<72;k++){
    scena({dir:k%2?1:-1,portatore:[5,4,6][k%3],seme:k+1});volte++;const tre=att.players[6];let visto=false,entra=null,lungo=0,q=0,tirato=false;
    for(let f=0;f<60*12;f++){
      update(1/60);if(G.possTeam!==att||G.penalty||G.state!=='play'&&G.state!=='stop'||[...att.players,...dif.players].some(p=>p.excluded))break;
      if(att.entrataAzione?.tipo==='W')visto=true;
      const d=D.doppio(att);
      if(d&&att.entrataAzione?.tipo!=='W'){entra=d.dentro;lungo+=1/60;const c=E.centroAttacco(att);if(lungo>1){q++;vicini+=prof(d.dentro)<4.4&&prof(c)<4.4;fuori+=lato(d.dentro)*lato(c)<0;}}
      if(B.kind==='shot'&&!tirato){tirato=true;tiri++;if((B.lastTouch===tre||B.shooter===tre)&&uomoAlTre(att)===tre&&Math.hypot(prof(tre),tre.z)>ZONA_EMME.fuori)tiriTre++;break;}
    }
    if(visto)partiti++;if(entra)formati++;if(q)restano++;passi+=q;
  }
  console.log(`contro la M: doppio centroboa in ${partiti} azioni su ${volte}, formato ${formati}; i due davanti alla porta ${(vicini/passi*100).toFixed(0)}% del tempo, uno per parte ${(fuori/passi*100).toFixed(0)}%; tiri del 3: ${tiriTre} su ${tiri}`);
  // v1.89: 72 azioni e non 24. Su 144 azioni la v1.88 partiva nel 64% e si formava nel 47%, la v1.89 nel 62% e nel 43%: 24 semi erano troppo pochi
  assert.ok(partiti>=38&&formati>=26&&restano>=22,`parte e si forma: ${partiti}, ${formati}, ${restano}`);
  assert.ok(vicini/passi>.75,'i due restano davanti alla porta');assert.ok(fuori/passi>.7,'uno per parte');assert.equal(tiriTre,0,'il 3 non tira contro la M');
}
// Per chi gioca: con PASSA senza levetta si serve chi è libero (uno dei due al centro, oppure un esterno da vicino).
{
  const h=scena({portatore:5,umano:true});D.formaDoppio(att,att.players[4],1);Object.assign(att.players[4],{x:goalX(att)-2.5*att.dir,z:1.6*att.dir,vx:0,vz:0});
  for(const d of dif.players)if(!d.isGK){d.x=0;d.z=9;}
  const m=liberatoDalloSchema(h);assert.ok(m&&m!==h);assert.ok(humanPassTarget(h,0,0)===m,'PASSA va a chi è libero');
  assert.ok(D.dentroDoppio(att)===att.players[4]);G.possTeam=dif;assert.equal(D.doppio(att),null,'persa la palla non c’è più');
}
// ---------- schemi offerti ----------
// Uno dei tre bottoni è sempre uno schema che serve contro quella difesa; bordo oro secondo la zona e la palla; mentre si toccano non cambiano.
for(const dir of [1,-1])for(const [difesa,zona,servono] of [[3,null,L.contro.emme],[1,1,L.contro.zona],[1,2,L.contro.zona],[1,3,L.contro.zona],[1,4,L.contro.zona]]){
  for(let k=0;k<3;k++){ scena({dir,portatore:5,umano:true,difesa,zona,seme:k+1});const tre=C.offertaChiamate(att).map(c=>c.id);assert.equal(tre.length,3);assert.ok(tre.some(id=>servono.includes(id)),`${difesa}.${zona}: ${tre}`);
    dif.defPlay=2;assert.deepEqual(C.offertaChiamate(att).map(c=>c.id),tre,'i bottoni restano al loro posto anche se la difesa cambia'); }
}
{
  const oro=(portatore,zona)=>{scena({portatore,umano:true,difesa:1,zona});return Object.keys(C.CHIAMATE).filter(id=>C.momentoGiusto(att,id)).sort().join('');};
  assert.equal(oro(4,2),'CIT','zona 2 e palla al 2: i due incroci (e il taglio di sempre)');assert.equal(oro(4,3),'CGIU');assert.equal(oro(5,1),'GIU');
  assert.equal(D.controZona(2,4),L.contro.zona2);assert.equal(D.controZona(2,5),L.contro.zona);assert.equal(D.controZona(3,4),L.contro.zona);
}
// ---------- contro la zona chi riceve avanza ----------
for(const dir of [1,-1]){
  const h=scena({dir,portatore:4,difesa:1,zona:3});Object.assign(h,{x:goalX(att)-6*dir,z:3*dir});const d=()=>Math.hypot(goalX(att)-h.x,h.z);
  for(const q of dif.players)if(!q.isGK){q.x=goalX(att)-2*dir;q.z=-4*dir;}
  const v=D.avanzaControZona(h,d());assert.ok(v&&Math.hypot(goalX(att)-v.x,v.z)<d()-.8,'nessuno davanti: avanza');
  const q=dif.players[2];q.x=h.x+1.2*dir;q.z=h.z-.4*dir;assert.equal(D.avanzaControZona(h,d()),null,'gli sono usciti: gioca da lì');
  q.x=goalX(att);Object.assign(h,{x:goalX(att)-4*dir,z:1*dir});assert.equal(D.avanzaControZona(h,d()),null,'da vicino si tira');
  Object.assign(h,{x:goalX(att)-6*dir,z:3*dir});dif.defPlay=2;assert.equal(D.avanzaControZona(h,d()),null,'contro il pressing no');
}
// ---------- contro il pressing: verso la porta e poi fuori ----------
{
  let volte=0,guadagno=0,prime=0;
  for(let k=0;k<20;k++){
    const h=scena({dir:k%2?1:-1,portatore:[6,5,4][k%3],difesa:2,seme:k+3});let s=null,d0=null;
    for(let f=0;f<60*1.4;f++){
      update(1/60);if(B.holder!==h&&!s)break;s=att.smarca&&!att.smarca.fine?att.smarca:s;if(!s)continue;
      const fase=M.faseSmarcamento(s.p),gx=goalX(att),vicino=()=>Math.min(...dif.players.filter(q=>!q.isGK).map(q=>dist(q,s.p)));
      d0??={m:Math.hypot(gx-s.x,s.z),spazio:vicino()};
      if(fase===1)d0.dentro=Math.min(d0.dentro??99,Math.hypot(gx-s.p.x,s.p.z));
      if(fase===2)d0.fine=vicino();
      if(!fase&&d0.fine!=null)break;
    }
    if(d0?.fine==null)continue;volte++;prime+=d0.dentro<d0.m;guadagno+=d0.fine-d0.spazio;assert.ok(s.p!==h&&s.p!==E.centroAttacco(att),'non è chi ha la palla né il centroboa');
  }
  console.log(`contro il pressing: smarcamento in ${volte} ricezioni su 20, spazio dal difensore +${(guadagno/volte).toFixed(2)} m`);
  assert.ok(volte>=5,'parte: '+volte);assert.ok(prime/volte>.8,'prima va verso la porta');assert.ok(guadagno/volte>.15,'poi ha più spazio');
  scena({portatore:6,difesa:1,zona:3});for(let f=0;f<60;f++)update(1/60);assert.ok(!att.smarca||att.smarca.fine,'contro la zona no');
}
assert.ok(S.dentroT+S.fuoriT<2&&Object.isFrozen(L));
console.log('PASS attacco contro le difese: doppio centroboa, schemi offerti, avanzata contro la zona, smarcamento');

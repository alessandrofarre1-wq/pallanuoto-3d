// Un primo tempo CPU-CPU per processo, senza WebGL. Es.: node strumenti/sonda-possessi-v137.mjs --seme=137
// Confronto: git archive 68c8dc4 src | tar -x -C /tmp/wp-main ; aggiungere --src=/tmp/wp-main/src
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { avviaMotoreNode } from '../tests/motore-node.mjs';

const opzione=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3);
const seme=Number(opzione('seme')||137),radice=opzione('src'),sorgenti={};
if(radice)for(const nome of fs.readdirSync(radice,{recursive:true})){
  if(nome.endsWith('.js'))sorgenti[nome]=path.join(radice,nome);
}
avviaMotoreNode(sorgenti);
let casuale=seme;
globalThis.window=globalThis;
window.__rnd=()=>{
  casuale=(casuale+0x6d2b79f5)|0;
  let r=Math.imul(casuale^(casuale>>>15),1|casuale);
  r=(r+Math.imul(r^(r>>>7),61|r))^r;
  return ((r^(r>>>14))>>>0)/4294967296;
};
const {game:G,teams,ball:B,goalX,other}=await import('../src/stato.js');
const {GW}=await import('../src/costanti.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const A=await import('../src/statistiche.js');
const {centroAttacco,resetDisposizioneTattica}=await import('../src/entrate.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {kickoff}=await import('../src/regole.js');
const {update}=await import('../src/partita.js');
const {ascoltaSegnali}=await import('../src/telecronaca/segnali.js');

applicaSquadre('ITA','HUN');
for(const t of teams){
  Object.assign(t,{human:false,score:0,defPlay:2,atkPlay:0,timeouts:2,coda:[],cambio:null});
  resetDisposizioneTattica(t);applicaSchema(t,copiaSchema('arco'));
}
Object.assign(G,{period:1,clock:180,shot:28,time:0,possT:0,possTeam:null,autoplay:true});
A.azzeraStatistiche();kickoff();

const azioni=new Map(),lanci=new Map();
const arrotonda=n=>Math.round(n*100)/100;
const nome=p=>p&&p.team.short+' #'+p.num;
const dallaPorta=p=>Math.hypot(goalX(p.team)-p.x,p.z);
const difensori=t=>other(t).players.filter(d=>!d.excluded&&!d.uscendo&&!d.isGK);
const inArea=t=>difensori(t).filter(d=>Math.abs(goalX(t)-d.x)<2&&Math.abs(d.z)<GW+2).length;
const entroSei=t=>difensori(t).filter(d=>Math.abs(goalX(t)-d.x)<=6).length;
const spazio=p=>Math.min(...difensori(p.team).map(d=>Math.hypot(d.x-p.x,d.z-p.z)),25);
function record(a){
  if(!a)return null;
  if(!azioni.has(a))azioni.set(a,{a,squadra:a.t.short,inizio:arrotonda(a.t0),recupero:false,passaggi:[],traccia:[],ritorni:0});
  return azioni.get(a);
}
function evento(r,tipo,dati={}){
  r.traccia.push({t:arrotonda(G.time-r.a.t0),tipo,...dati});
}
let squadraPrima,fasePrima,pallaPrima,passaggioInAttesa,presaDelFrame;
// Collega il lancio alla finta dello stesso portatore nello stesso possesso.
// Una firma personale può consumare ultimaFintaT proprio nel callback del tiro.
let ultimaFinta = null;
const finte = [];
function seguitoFinta(tiratore, tipo) {
  if (ultimaFinta?.p !== tiratore || ultimaFinta.possT !== G.possT ||
      G.time - ultimaFinta.t > 2 || ultimaFinta.seguito) return null;
  ultimaFinta.seguito = tipo;
  return ultimaFinta;
}
let erroreOsservatore;
ascoltaSegnali((tipo,payload)=>{
  try{
    if(tipo==='pass_released'){
      const r=record(A.azioneAperta());if(!r)return;
      passaggioInAttesa={r,p:B.shooter,rev:payload.revision,t:G.time,porta:dallaPorta(B.shooter),libero:spazio(B.shooter)};
    }
    if(tipo==='ball_received'){
      const p=B.holder,r=record(A.azioneAperta());if(!p||!r)return;
      if(!r.traccia.length){
        const chiusa=A.ultimaAzioneChiusa();
        const immediato=chiusa&&chiusa.a.t!==p.team&&Math.abs(G.time-chiusa.a.t0-chiusa.d)<.018;
        const fischio=immediato&&['falloAttacco','espulsione','tempo','rigore'].includes(chiusa.esito);
        r.cambio=!!(payload.changed&&!payload.wasSprint&&squadraPrima&&squadraPrima!==p.team);
        r.recupero=r.cambio&&!fischio&&fasePrima==='play'&&pallaPrima!=='dead';
        presaDelFrame={r,p};
        const origine=payload.wasSprint?'scatto':fischio?'ripresa · '+chiusa.esito:r.recupero?'recupero in gioco':'possesso';
        r.zonaInizio=entroSei(p.team);
        r.marcatori=difensori(p.team).map(d=>({d,num:d.num,x:d.x}));
        evento(r,origine,{chi:nome(p),metriPorta:arrotonda(dallaPorta(p)),difesaSei:r.zonaInizio,difesaArea:inArea(p.team)});
      }
      const l=lanci.get(payload.passRevision);
      if(!l||r!==l.r||l.m!==p||!p.ricevutoPassaggio)return;
      l.ricevuto=true;
      if(l.finta)l.finta.ricevuta=true;
      const prima=r.ultimoRicevuto;
      if(prima&&prima.m===l.p&&prima.p===p&&prima.rev+1===l.rev&&
        prima.porta<11&&l.porta<11&&!prima.destinatarioBoa&&!l.destinatarioBoa&&!prima.dallaBoa&&!l.dallaBoa&&
        prima.porta-dallaPorta(p)<.75&&spazio(p)-prima.libero<.5)r.ritorni++;
      r.ultimoRicevuto=l;
      evento(r,l.boa?'presa boa':'ricezione',{chi:nome(p),metriPorta:arrotonda(dallaPorta(p)),marcatoreM:arrotonda(spazio(p)),difesaSei:entroSei(p.team)});
    }
    if(tipo==='shot_released'){
      const chiusa=A.ultimaAzioneChiusa();
      const p=B.shooter,r=record(chiusa?.a);
      if(r&&p&&r.a.t===p.team&&Math.abs(G.time-(chiusa.a.t0+chiusa.d))<.035){
        r.tiro=true;r.areaAlTiro=inArea(p.team);r.seiAlTiro=entroSei(p.team);
        seguitoFinta(p,'tiro');
        evento(r,'tiro',{chi:nome(p),metriPorta:arrotonda(dallaPorta(p)),difesaSei:r.seiAlTiro,difesaArea:r.areaAlTiro,marcatoreM:arrotonda(spazio(p)),gesto:payload.shot.type});
      }
    }
  }catch(e){erroreOsservatore=e;}
});
const secondi=Number(opzione('secondi')||180);
for(let f=0;f<60*450&&G.period===1;f++){
  if(G.clock<=180-secondi)break;
  squadraPrima=G.possTeam;fasePrima=G.state;pallaPrima=B.state;
  const h=B.holder,numeroFinte=h?.fakeCount||0;
  update(1/60);
  if(h && B.holder===h && h.fakeCount>numeroFinte && h.ultimaFintaT===G.time){
    ultimaFinta={p:h,possT:G.possT,t:G.time,seguito:null,ricevuta:false};
    finte.push(ultimaFinta);
  } else if(B.holder && B.holder!==ultimaFinta?.p) ultimaFinta=null;
  if(erroreOsservatore)throw erroreOsservatore;
  if(presaDelFrame){
    const {r,p}=presaDelFrame;presaDelFrame=null;
    if(r.recupero&&(G.state!=='play'||p.freeThrow)){
      r.recupero=false;r.traccia[0].tipo='ripresa a gioco fermo';
    }
  }
  if(passaggioInAttesa){
    const l=passaggioInAttesa;passaggioInAttesa=null;
    if(B.revisioneTiro!==l.rev||!B.target)throw Error('Manca il destinatario del lancio '+l.rev);
    l.m=B.target;l.destinatarioBoa=centroAttacco(l.p.team)===l.m;
    l.boa=l.destinatarioBoa&&Math.abs(goalX(l.p.team)-l.m.x)<6&&Math.abs(l.m.z)<GW+2;
    l.dallaBoa=centroAttacco(l.p.team)===l.p;
    l.finta=seguitoFinta(l.p,l.boa?'servizio':'altro passaggio');
    lanci.set(l.rev,l);l.r.passaggi.push(l);
    evento(l.r,'passaggio',{da:nome(l.p),a:nome(l.m),centro:l.boa});
  }
  const r=record(A.azioneAperta());
  if(r?.recupero&&r.zonaTre==null&&G.time-r.a.t0>=3){
    r.zonaTre=entroSei(r.a.t);
    const presenti=difensori(r.a.t);
    const delta=r.marcatori.filter(({d,num})=>d.num===num&&presenti.includes(d)).map(({d,x})=>(d.x-x)*r.a.t.dir);
    r.difensoriOsservati=delta.length;r.metriRientro=delta.reduce((a,b)=>a+b,0);
    evento(r,'rientro 3 s',{difesaSei:r.zonaTre,difesaArea:inArea(r.a.t),metriMedi:delta.length?arrotonda(r.metriRientro/delta.length):null});
  }
  const chiusa=A.ultimaAzioneChiusa();
  if(chiusa){const finita=record(chiusa.a);finita.esito=chiusa.esito;finita.durata=arrotonda(chiusa.d);}
}
if(G.clock>180-secondi+.03)throw Error('Il tempo non è progredito: '+G.clock+' '+G.state);
const tutte=[...azioni.values()],finite=tutte.filter(a=>a.esito),tiri=finite.filter(a=>a.tiro);
const recuperi=finite.filter(a=>a.recupero&&a.zonaTre!=null);
const conteggi=A.stat.squadre.flatMap(t=>Object.values(t.azioni));
assert.equal(finite.length,conteggi.reduce((n,r)=>n+r.n,0),'tutte le azioni chiuse del motore');
assert.equal(tiri.length,conteggi.reduce((n,r)=>n+r.tiro+r.gol,0),'ogni conclusione di azione osservata');
const nLanci=[...lanci.values()];
const esiti=Object.fromEntries([...new Set(finite.map(a=>a.esito))].map(e=>[e,finite.filter(a=>a.esito===e).length]));
const riepilogo={seme,secondiGioco:arrotonda(180-G.clock),azioniChiuse:finite.length,incomplete:tutte.length-finite.length,esiti,
  finte:finte.length,tiriEntro2sDaFinta:finte.filter(f=>f.seguito==='tiro').length,
  serviziAlCentroEntro2sDaFinta:finte.filter(f=>f.seguito==='servizio').length,
  presiAlCentroDopoFinta:finte.filter(f=>f.seguito==='servizio'&&f.ricevuta).length,
  lanci:nLanci.length,ricezioni:nLanci.filter(l=>l.ricevuto).length,
  passaggiAlPostoDiBoaOvunque:nLanci.filter(l=>l.destinatarioBoa).length,
  tentativiAlCentro:nLanci.filter(l=>l.boa).length,ricezioniAlCentro:nLanci.filter(l=>l.boa&&l.ricevuto).length,
  tiri:tiri.length,difensoriNelSettore6_alTiro:tiri.reduce((n,r)=>n+r.seiAlTiro,0),difensoriInArea_alTiro:tiri.reduce((n,r)=>n+r.areaAlTiro,0),passaggiPrimaDeiTiri:tiri.reduce((n,a)=>n+a.passaggi.length,0),
  ritorniSenzaGuadagno:tutte.reduce((n,r)=>n+r.ritorni,0),
  recuperiOsservati3s:recuperi.length,atletiOsservati3s:recuperi.reduce((n,r)=>n+r.difensoriOsservati,0),
  metriRientro3s:arrotonda(recuperi.reduce((n,r)=>n+r.metriRientro,0)),difesaNelSettore6_alRecupero:recuperi.reduce((n,r)=>n+r.zonaInizio,0),
  difesaNelSettore6_dopo3s:recuperi.reduce((n,r)=>n+r.zonaTre,0)};
const sequenze=finite.filter(r=>r.cambio&&r.passaggi.some(l=>l.boa&&l.ricevuto))
  .map(({a,squadra,inizio,durata,esito,recupero,traccia})=>({squadra,inizio,durata,esito,recuperoInGioco:recupero,tipo:a.tipo,traccia}));
console.log(JSON.stringify({riepilogo,sequenze},null,2));

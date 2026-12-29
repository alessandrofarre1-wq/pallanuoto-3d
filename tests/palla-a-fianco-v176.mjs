// v1.76, fondamentali di Majoni: dirottamento e levarpalla, la palla rubata nuotando a fianco di chi la porta. Moduli veri del gioco, senza
// browser: quando si è davvero a fianco, il momento della bracciata, quanto riesce e quanto contano le statistiche, dove va la palla e chi
// la può riprendere, che cosa resta uguale (terzo tocco fallo, da dietro niente), le statistiche, il gesto disegnato.
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=7;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,allPlayers,setCtrl,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {chiudiSalto,contrasto,giveBall,CONTRASTO}=await import('../src/regole.js');
const {updateBall,movePlayer}=await import('../src/fisica.js');
const {affiancato,braccioVicino,chiudiDirottata,momentoFianco,nonLaRiprende,pallaScoperta,provaFianco}=await import('../src/palla-a-fianco.js');
const {azzeraGara}=await import('../src/azzera-gara.js');
const {squadreStat}=await import('../src/statistiche.js');
const {FIANCO:F}=await import('../src/taratura.js');
const {GESTO_FIANCO,gestoFianco,posaManoFianco}=await import('../src/grafica/palla-a-fianco-vista.js');
const {VIS}=await import('../src/costanti.js');

applicaSquadre('ITA','HUN');
let casi=0;const caso=(f,t)=>{f();casi++;};
const INDIETRO=Math.PI, AVANTI=0;      // angolo della bracciata del braccio dalla parte di chi difende
// c nuota con la palla verso la porta da attaccare, d gli è accanto: avanti = metri più avanti di lui, lato = +1 alla sua destra
function scena({dir=1,avanti=.2,largo=.85,lato=1,braccio=INDIETRO,dif=75,protegge=75,umano=false,vel=2}={}){
  const [D,A]=teams;A.dir=dir;D.dir=-dir;
  Object.assign(G,{state:'play',time:G.time+60,period:1,clock:180,shot:20,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:A,possT:G.time+50,autoplay:!umano,fermoFallo:null,rimessaLaterale:null,scattando:false,sfida:null});
  for(const t of teams){Object.assign(t,{human:false,contro:null,defPlay:1,cambio:null});
    for(const q of t.players)Object.assign(q,{x:-9*dir,z:t===A?8:-8,vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,stunUntil:0,cut:null,charging:false,act:null,freeThrow:false,
      pressatoUntil:0,contactT:0,girata:null,tackleCD:0,colpi:[],manoFianco:null,mezzaBracciata:0,lunge:0,ballW:null});}
  const c=A.players[4],d=D.players[5];
  Object.assign(c,{x:0,z:0,vx:vel*dir,vz:0,fx:dir,fz:0,oriz:1,phase:braccio+(lato>0?0:Math.PI)});Object.assign(d,{x:avanti*dir,z:largo*lato*dir,vx:vel*dir,vz:0,fx:dir,fz:0,oriz:1});
  c.s={...c.s,frz:protegge,pas:protegge};d.s={...d.s,dif,dis:70};
  Object.assign(B,{state:'held',holder:c,holdTime:1,x:c.x,z:c.z,y:.1,vx:0,vy:0,vz:0,kind:null,target:null,shooter:null,afterShot:false,daTiro:false,dirottata:null,scappata:null,lastTeam:A});
  setCtrl(umano?d:null);D.human=umano;
  return {A,D,c,d};
}
const volte=(n,f)=>{let k=0;for(let i=0;i<n;i++)if(f(i))k++;return k/n;};

// --- Quando si è a fianco: alla sua altezza, vicini, nella stessa direzione; dalle due parti e verso le due porte ---
for(const dir of [1,-1])for(const lato of [1,-1])caso(()=>{ const {c,d}=scena({dir,lato}),a=affiancato(d,c);assert.ok(a,`verso ${dir}, lato ${lato}`);assert.equal(a.lato,lato); });
for(const [che,o] of [['mezzo metro dietro',{avanti:-.5}],['un metro dietro',{avanti:-1}],['troppo largo',{largo:1.25}]])caso(()=>{ const {c,d}=scena(o);assert.equal(affiancato(d,c),null,che); });
for(const [che,f] of [['gli va incontro',({d})=>{d.fx*=-1;}],['chi ha la palla è fermo in verticale',({c})=>{c.oriz=0;c.vx=0;}],['chi ha la palla sta tirando',({c})=>{c.charging=true;}],['tiro libero',({c})=>{c.freeThrow=true;}],
  ['chi difende è in verticale',({d})=>{d.oriz=0;}],['gioco fermo',()=>{G.state='stop';}],['espulso',({d})=>{d.excluded=true;}]])caso(()=>{ const s=scena();f(s);assert.equal(affiancato(s.d,s.c),null,che); });
caso(()=>{ const {c,D}=scena(),gk=D.players[0];Object.assign(gk,{x:.2,z:.85,fx:1,oriz:1});assert.equal(affiancato(gk,c),null,'il portiere no'); });

// --- Il momento: il braccio dalla parte di chi difende è indietro. Poco più di mezza bracciata, dai due lati ---
for(const lato of [1,-1])caso(()=>{ const {c,d}=scena({lato}),a=affiancato(d,c);assert.ok(pallaScoperta(c,a)&&braccioVicino(c,lato)<-.99);c.phase+=Math.PI;assert.ok(!pallaScoperta(c,a),'braccio davanti: la palla è coperta');
  const q=volte(720,i=>{c.phase=i*Math.PI/360;return pallaScoperta(c,a);});assert.ok(q>.5&&q<.65,'scoperta per '+q); });
caso(()=>{ // il segnale d'oro parte prima della finestra e finisce prima che si chiuda; dopo due tocchi ravvicinati si spegne (il terzo è fallo)
  const {c,d}=scena(),passo=3.2+2*1.9,apre=Math.acos(F.scoperta);
  c.phase=apre-passo*F.anticipo*.8;assert.ok(!pallaScoperta(c,affiancato(d,c))&&momentoFianco(d,c),'si accende un attimo prima');
  c.phase=2*Math.PI-apre-passo*F.anticipo*.8;assert.ok(pallaScoperta(c,affiancato(d,c))&&!momentoFianco(d,c),'si spegne un attimo prima');
  c.phase=INDIETRO;d.colpi=[G.time-.9,G.time-.4];assert.equal(momentoFianco(d,c),false,'due tocchi appena fatti');d.colpi=[];d.tackleCD=.3;assert.equal(momentoFianco(d,c),false);d.tackleCD=0;assert.ok(momentoFianco(d,c)); });

// --- Quanto riesce: nel momento giusto circa una volta su due a pari statistiche, di più chi difende meglio; nel momento sbagliato mai ---
const presa=o=>volte(1500,()=>{const {c,d}=scena(o);return ['levata','dirottata'].includes(provaFianco(d,c));});
const pari=presa({}),forte=presa({dif:95,protegge:65}),debole=presa({dif:60,protegge:90});
caso(()=>assert.ok(Math.abs(pari-F.riesce)<.05,'pari '+pari));caso(()=>assert.ok(forte>pari+.12&&debole<pari-.12,`${debole} ${pari} ${forte}`));
caso(()=>assert.equal(presa({braccio:AVANTI}),0,'la mano trova il braccio'));
caso(()=>{ const {c,d}=scena({braccio:AVANTI});assert.equal(contrasto(d,c),'disturbo');assert.equal(B.holder,c);assert.ok(c.pressatoUntil>G.time,'chi porta palla è disturbato');assert.ok(d.mezzaBracciata>G.time&&d.manoFianco&&!d.manoFianco.preso);
  // chi sbaglia il momento perde mezza bracciata: resta indietro
  const libero=scena({braccio:AVANTI}).d;d.x=0;libero.x=0;const corre=(p,frena)=>{p.vx=2;p.mezzaBracciata=frena?G.time+F.perde:0;const x=p.x;for(let i=0;i<20;i++){G.time+=1/60;movePlayer(p,1,0,true,1/60);}return p.x-x;};
  const a=corre(libero,false);libero.x=0;const b=corre(libero,true);assert.ok(a-b>.12,`${a} e ${b} m in un terzo di secondo`); });
caso(()=>{ // uno o due tocchi non sono mai fallo; il terzo ravvicinato lo resta, anche nel momento giusto (CONTRASTO di Ale)
  for(let i=0;i<200;i++){const {c,d}=scena({braccio:AVANTI});contrasto(d,c);G.time+=.4;d.tackleCD=0;contrasto(d,c);assert.ok(G.state==='play'&&B.holder===c&&!d.excluded&&!c.freeThrow);}
  // v2.58: il terzo tocco è un salto sulla palla e l'esito arriva quando ci arriva la mano. Con il braccio vicino davanti la palla è coperta: fallo; con il braccio indietro chi gioca la ruba circa sette volte su dieci, il computer due
  const terzo=(braccio,umano)=>{let falli=0,rubate=0;for(let i=0;i<300;i++){const {c,d}=scena({braccio,umano});d.saltoPalla=null;d.colpi=[G.time-.8,G.time-.4];assert.equal(contrasto(d,c),'salto');assert.ok(!d.manoFianco,'il terzo tocco non è un tentativo a fianco');assert.ok(G.state==='play'&&B.holder===c);
    G.time+=.3;const r=chiudiSalto(d);if(r==='fallo'||r==='espulsione'||r==='rigore')falli++;else{assert.equal(r,'rubata');rubate++;}}setCtrl(null);return {falli,rubate};};
  const coperta=terzo(AVANTI,true),scoperta=terzo(INDIETRO,true),computer=terzo(INDIETRO,false);assert.ok(computer.rubate>40&&computer.rubate<95,'computer '+JSON.stringify(computer));assert.ok(coperta.falli>270,'braccio davanti '+JSON.stringify(coperta));assert.ok(scoperta.rubate>170&&scoperta.rubate<250,'braccio indietro '+JSON.stringify(scoperta));
  assert.equal(CONTRASTO.fallo,3); });
caso(()=>{ // da dietro la mano non arriva sulla palla: resta il contrasto di prima, che quasi mai ruba
  const q=volte(1500,()=>{const {c,d}=scena({avanti:-.95,largo:.1});return contrasto(d,c)==='rubata';});assert.ok(q<.02,'da dietro '+q); });

// --- Dirottamento: la palla va dalla parte di chi difende, resta vagante, e chi l'aveva non la riprende subito ---
const avanza=(s,p=1/60)=>{G.time+=p;for(const q of s.nuotano||[])movePlayer(q[0],q[1](q[0])[0],q[1](q[0])[1],true,p);updateBall(p);};
const riuscita=o=>{for(let i=0;i<80;i++){const s=scena(o),r=provaFianco(s.d,s.c);if(r==='levata'||r==='dirottata')return {...s,r};}throw new Error('mai riuscita');};
for(const dir of [1,-1])for(const lato of [1,-1])caso(()=>{ const s=riuscita({dir,lato,avanti:.05});assert.equal(s.r,'dirottata');assert.ok(B.state==='free'&&!B.holder&&B.lastTeam===s.D);
  const z0=B.z;assert.ok(nonLaRiprende(s.c)&&!nonLaRiprende(s.d));for(let i=0;i<24;i++)avanza({});assert.ok((B.z-z0)*lato*dir>.25,'verso chi difende: '+(B.z-z0));assert.ok(B.holder!==s.c); });
caso(()=>{ // si nuota tutti e due sulla palla: chi l'ha toccata arriva quasi sempre prima, ma non è scontato che la tenga chi resta fermo
  const verso=p=>{const x=B.x-p.x,z=B.z-p.z,l=Math.hypot(x,z)||1;return [x/l,z/l];};let mia=0,sua=0;
  for(let i=0;i<120;i++){const s=riuscita({avanti:.05+.1*(i%3)});s.nuotano=[[s.d,verso],[s.c,verso]];for(let k=0;k<180&&!B.holder;k++)avanza(s);B.holder===s.d?mia++:B.holder===s.c&&sua++;}
  assert.ok(mia>70&&mia+sua>=115,`${mia} e ${sua}`);
  let ripresa=0;for(let i=0;i<40;i++){const s=riuscita({avanti:.05});s.nuotano=[[s.c,verso]];s.d.stunUntil=G.time+9;for(let k=0;k<240&&!B.holder;k++)avanza(s);if(B.holder===s.c)ripresa++;}assert.ok(ripresa>=36,'se nessuno la prende torna a chi l’aveva: '+ripresa); });

// --- Levarpalla: chi è più avanti mette la mano sotto, la palla salta e gli ricade davanti ---
caso(()=>{ let prese=0;for(let i=0;i<40;i++){const s=riuscita({avanti:.45});assert.equal(s.r,'levata');s.nuotano=[[s.d,()=>[1,0]],[s.c,()=>[1,0]]];let su=0,k=0;for(;k<60&&!B.holder;k++){avanza(s);su=Math.max(su,B.y);}
    assert.ok(su>.2&&su<.7,'salta a '+su+' m');if(B.holder===s.d&&k<50)prese++;}assert.ok(prese>=38,'gli ricade in mano '+prese+' volte su 40'); });

// --- Statistiche e possesso: palla rubata a chi ci ha messo la mano; se la riprende l'attacco è la stessa azione ---
const conta=()=>squadreStat().map(s=>s.palleRubate);
caso(()=>{ const s=riuscita({avanti:.05}),prima=conta(),i=teams.indexOf(s.D);giveBall(s.D.players[3]);assert.equal(conta()[i],prima[i]+1);assert.equal(G.possTeam,s.D);assert.ok(!B.dirottata); });
caso(()=>{ const s=riuscita({avanti:.05}),prima=conta(),orologio=G.shot,p=G.possT;giveBall(s.c);assert.deepEqual(conta(),prima);assert.deepEqual([G.possTeam,G.shot,G.possT],[s.A,orologio,p]); });
caso(()=>{ const s=riuscita({avanti:.05}),prima=conta();G.time+=F.dura+1;giveBall(s.d);assert.deepEqual(conta(),prima,'dopo tanto tempo non è più merito suo');B.state='held';assert.equal(chiudiDirottata(s.d),false); });

// --- Il gesto disegnato: il braccio dalla parte della palla, disteso fin lì; dura mezzo secondo e non tocca chi ha la palla ---
for(const lato of [1,-1])for(const avanti of [.05,.45])caso(()=>{ const {c,d}=scena({lato,avanti});provaFianco(d,c);let presoDa=null;
  const V={chest:[0,-.07,0],head:[.17,.09,0],hip:[-.5,-.2,0],sR:[0,-.07,.19],sL:[0,-.07,-.19]},T={};G.time=d.manoFianco.t+GESTO_FIANCO.durata*.3;B.holder=c;B.state='held';
  assert.ok(posaManoFianco(d,V,T,(s,mano,hint,n,polso,k)=>{presoDa={s,mano,k};}));assert.equal(presoDa.s,-lato,'il braccio vicino');assert.equal(presoDa.k,1);
  const palla=[(c.x+F.palla-d.x)/VIS,(c.z-d.z)/VIS],m=presoDa.mano,S=V[lato>0?'sL':'sR'];assert.ok(Math.hypot(m[0]-palla[0],m[2]-palla[1])<.16,'mano sulla palla');
  assert.ok(Math.hypot(m[0]-S[0],m[1]-S[1],m[2]-S[2])<.66,'il braccio ci arriva: '+Math.hypot(m[0]-S[0],m[1]-S[1],m[2]-S[2]));
  assert.equal(gestoFianco(d,d.manoFianco.t+GESTO_FIANCO.durata+.01),null);B.holder=d;assert.equal(posaManoFianco(d,V,T,()=>{}),false); });
// --- Gara nuova: il cronometro riparte da zero, i tempi di quella prima non restano addosso (chi aveva sbagliato nuotava piano) ---
caso(()=>{ const {c,d}=scena({braccio:AVANTI});provaFianco(d,c);assert.ok(d.mezzaBracciata>G.time);const s=riuscita({avanti:.05});assert.ok(B.scappata&&B.dirottata&&nonLaRiprende(s.c));
  G.time=0;azzeraGara();assert.ok(allPlayers.every(p=>!(p.mezzaBracciata>0)&&!p.manoFianco&&!nonLaRiprende(p)));assert.ok(!B.dirottata&&!B.scappata); });
assert.ok(allPlayers.length>=14&&goalX(teams[0])!==goalX(teams[1]));
console.log(`OK palla rubata a fianco v1.76: ${casi} casi; nel momento giusto riesce ${Math.round(pari*100)} volte su 100 a pari statistiche, ${Math.round(forte*100)} con un ottimo difensore, ${Math.round(debole*100)} contro chi la protegge bene`);

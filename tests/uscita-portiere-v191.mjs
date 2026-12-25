// v1.91, il portiere esce a comando. Ale: «Forse ha senso prevedere un tasto per far uscire il portiere nel caso di passaggio in acqua in
// controfuga». Il tasto compare solo in quel momento; diventa oro se il portiere, uscendo adesso, arriva primo. Tardi no;
// troppo presto chi passa se ne accorge.
// Moduli veri con la palla vera, senza browser. Uso: npm run uscita-portiere (tasto sullo schermo: npm run comandi)
import assert from 'node:assert/strict';
import { avviaMotoreNode } from './motore-node.mjs';
avviaMotoreNode({});
globalThis.window=globalThis;
let seme=11;window.__rnd=()=>{seme=(Math.imul(seme,1664525)+1013904223)>>>0;return(seme+.5)/4294967296;};
const {ball:B,game:G,teams,setCtrl,goalX}=await import('../src/stato.js');
const {applicaSquadre}=await import('../src/giocatori.js');
const {applicaSchema,copiaSchema}=await import('../src/schemi.js');
const {giveBall}=await import('../src/regole.js');
const {movePlayer,updateBall}=await import('../src/fisica.js');
const {doPass}=await import('../src/tiri.js');
const {aiTarget}=await import('../src/ia.js');
const {puntoInCorsa,puntoPresaAcqua}=await import('../src/passaggio-acqua.js');
const {aggiornaUscita,comandaUscita,uscitaGiusta,uscitaOfferta}=await import('../src/uscita-portiere.js');
const {azzeraGara}=await import('../src/azzera-gara.js');
const {USCITA_COMANDO:U}=await import('../src/taratura.js');
applicaSquadre('ITA','HUN');
const dt=1/60;let casi=0;
// D = la squadra di Ale; un avversario è scappato e il suo compagno (o il suo portiere) ha la palla
function fuga(dir,{avanti=10,inseguitore=2.6,z=1.6,uomo=true,passa=18.5}={}){
  const [D,A]=teams;A.dir=dir;D.dir=-dir;const gx=goalX(A);
  Object.assign(G,{state:'play',time:G.time+60,period:1,clock:200,shot:28,after:null,penalty:null,rigoriFinali:null,arcade:null,possTeam:A,possT:G.time+58,autoplay:!uomo,fermoFallo:null,rimessaLaterale:null,liberoT:0,sfida:null});
  for(const t of teams){applicaSchema(t,copiaSchema('arco'));Object.assign(t,{human:uomo&&t===D,contro:null,occupantiAttacco:null,uscita:null,dueDue:null});
    t.players.forEach((q,i)=>Object.assign(q,{x:gx-dir*(20+i*.6),z:(t===A?8.6:-8.6),vx:0,vz:0,fx:t.dir,fz:0,oriz:0,stamina:1,excluded:false,uscendo:false,act:null,charging:false,cut:null,stunUntil:0,pressatoUntil:0,freeThrow:false}));}
  const p=A.players[5],m=A.players[4],gk=D.players[0];
  Object.assign(p,{x:gx-dir*passa,z:-1*dir});Object.assign(m,{x:gx-dir*avanti,z:z*dir,vx:dir*2,oriz:1,fx:dir});Object.assign(D.players[2],{x:m.x-dir*inseguitore,z:m.z,vx:dir*2,oriz:1,fx:dir});
  Object.assign(gk,{x:gx-dir*.8,z:0,fx:-dir});setCtrl(uomo?D.players[6]:null);giveBall(p);G.possT=G.time-1.5;aggiornaUscita(D);
  return {D,A,gx,p,m,gk};
}
// il lancio vola davvero: lo scappato e chi lo insegue nuotano sulla palla, il portiere fa quello che dice il gioco; «quando» = secondi dopo il lancio
function lancia(s,quando){
  const {D,p,m,gk,gx}=s;let fuori=0,oro=0;doPass(p,m);assert.equal(B.sullAcqua?.modo,'corsa','il lancio va in acqua');
  for(let t=0;t<6;t+=dt){
    G.time+=dt;aggiornaUscita(D);if(uscitaGiusta(D))oro=t+dt;if(quando!==null&&t>=quando)comandaUscita(D);
    if(B.state==='flight'){const q=puntoPresaAcqua();for(const o of [m,D.players[2]]){const dx=q.x-o.x,dz=q.z-o.z,l=Math.hypot(dx,dz);movePlayer(o,l>.15?dx/l:0,l>.15?dz/l:0,true,dt);}}
    const g=aiTarget(gk);if(g.uscita){const dx=g.x-gk.x,dz=g.z-gk.z,l=Math.hypot(dx,dz);movePlayer(gk,l>.1?dx/l:0,l>.1?dz/l:0,true,dt);}else movePlayer(gk,0,0,false,dt);
    fuori=Math.max(fuori,Math.abs(gx-gk.x));updateBall(dt);if(B.state!=='flight')return {chi:B.holder,t,fuori,oro};
  }
  return {chi:null,fuori,oro};
}
for(const dir of [1,-1]){
  // 1) QUANDO COMPARE
  const vede=(nome,atteso,s,cambia=()=>{})=>{cambia(s);G.time+=U.resta+.1;aggiornaUscita(s.D);assert.equal(uscitaOfferta(s.D),atteso,nome);casi++;};
  vede('un avversario è scappato: il tasto c’è',true,fuga(dir));
  vede('il computer contro il computer non lo usa',false,fuga(dir,{uomo:false}));
  vede('chi insegue è addosso: niente',false,fuga(dir,{inseguitore:.9}));
  vede('attacco schierato, tempo passato: niente',false,fuga(dir),()=>{G.possT=G.time-U.eta;});
  vede('scappato ancora a metà campo: la palla cadrebbe lontano dalla porta',false,fuga(dir,{avanti:15.5,passa:23}));
  vede('rigore: niente',false,fuga(dir),s=>{G.penalty=s.p;});
  { const s=fuga(dir);giveBall(s.D.players[3]);G.possTeam=s.D;vede('palla nostra: niente',false,s); }
  { const s=fuga(dir);assert.ok(uscitaOfferta(s.D));giveBall(s.m);aggiornaUscita(s.D);assert.ok(!uscitaOfferta(s.D),'la palla è già in mano a chi è scappato: il tasto sparisce subito');assert.ok(!comandaUscita(s.D)&&!s.D.uscita,'e il comando non fa niente');casi++; }
  // il tasto resta un attimo, senza lampeggiare
  { const s=fuga(dir);s.m.vx=-dir;G.time+=U.resta*.5;aggiornaUscita(s.D);assert.ok(uscitaOfferta(s.D),'non lampeggia');G.time+=U.resta;aggiornaUscita(s.D);assert.ok(!uscitaOfferta(s.D));casi++; }
  // 2) IL MOMENTO: lanci da posti diversi, con il tasto toccato 0,3 s dopo il lancio (il tempo di vederlo oro), tardi e mai
  { const conta={oro:[0,0],no:[0,0],tardi:[0,0]},durate=[];
    for(let i=0;i<60;i++){const dove={avanti:9+i%12*.25,z:.4+i%5*.7,passa:17+i%7*.6};
      if(!(x=>puntoInCorsa(x.p,x.m))(fuga(dir,dove)))continue;
      const r=lancia(fuga(dir,dove),.3),sua=r.chi?.isGK&&r.chi.team===teams[0]?1:0,k=conta[r.oro>=.3?'oro':'no'];k[0]+=sua;k[1]++;
      const mai=lancia(fuga(dir,dove),null);assert.ok(mai.fuori<2&&!mai.chi?.isGK,'da solo aspetta il comando fra i pali');
      if(mai.oro){durate.push(mai.oro);const x=lancia(fuga(dir,dove),1.3);conta.tardi[0]+=x.chi?.isGK?1:0;conta.tardi[1]++;}}
    const q=k=>conta[k][0]/conta[k][1];const durata=durate.sort((a,b)=>a-b)[durate.length>>1];
    assert.ok(conta.oro[1]>=8&&conta.no[1]>=8,'si provano lanci lunghi e corti');
    assert.ok(q('oro')>=.75,`tasto oro: la prende il portiere (${conta.oro.join(' su ')})`);assert.ok(q('no')<=.35,`tasto non oro: quasi mai (${conta.no.join(' su ')})`);
    assert.ok(q('tardi')<=q('oro')-.3,`tardi: molto meno (${conta.tardi.join(' su ')})`);assert.ok(durata>=.6,`l'oro dura abbastanza per vederlo e toccarlo (${durata.toFixed(2)} s)`);casi+=4;
    if(dir===1)console.log(`tasto toccato 0,3 s dopo il lancio: oro ${conta.oro.join(' su ')}, non oro ${conta.no.join(' su ')}; dopo 1,3 s ${conta.tardi.join(' su ')}; l'oro dura ${durata.toFixed(2)} s`); }
  // 3) TROPPO PRESTO: il portiere va incontro a chi è scappato, chi passa lo vede e non lancia più
  { const s=fuga(dir,{avanti:9.4}),{D,gk,gx,p,m}=s;assert.ok(puntoInCorsa(p,m));assert.ok(comandaUscita(D));assert.ok(!uscitaOfferta(D),'un comando solo');
    const g=aiTarget(gk);assert.ok(g.uscita&&g.sprint&&Math.abs(gx-g.x)<=U.incontro+.01&&Math.abs(gx-g.x)>1.5,'esce verso chi è scappato');
    G.time+=U.vede*.5;assert.ok(puntoInCorsa(p,m),'per un attimo non se ne accorge');G.time+=U.vede;Object.assign(gk,{x:gx-dir*2.2});assert.ok(!puntoInCorsa(p,m),'poi lo vede fuori e non lancia');
    G.time+=U.attesa;assert.ok(!aiTarget(gk).uscita&&!D.uscita,'se il lancio non arriva torna fra i pali');casi++; }
  // un tiro lo riporta subito a fare il portiere
  { const s=fuga(dir);comandaUscita(s.D);Object.assign(B,{state:'flight',kind:'shot',holder:null,target:null,sullAcqua:null,shooter:s.p,vx:dir*18,vy:1,vz:0});assert.ok(!aiTarget(s.gk).uscita&&!s.D.uscita,'sul tiro torna a parare');casi++; }
  // la palla torna nostra: finito
  { const s=fuga(dir);comandaUscita(s.D);giveBall(s.gk);G.possTeam=s.D;aggiornaUscita(s.D);assert.ok(!s.D.uscita);casi++; }
  // 4) IL COMPUTER RISCHIA DI PIÙ SOLO CON ALE IN PORTA
  { let uomo=0,computer=0;for(let i=0;i<30;i++){const c={avanti:8+i*.12,z:.5+(i%5)*.6};let s=fuga(dir,c);if(puntoInCorsa(s.p,s.m))uomo++;s=fuga(dir,{...c,uomo:false});if(puntoInCorsa(s.p,s.m))computer++;}
    assert.ok(uomo>computer,`lanci possibili con Ale in porta ${uomo}, fra computer ${computer}`);casi++; }
  { const s=fuga(dir);comandaUscita(s.D);azzeraGara();assert.ok(!s.D.uscita,'una gara nuova non ricorda niente');casi++; }
}
console.log(`PASS uscita del portiere: ${casi} casi (quando compare, il momento giusto, troppo presto, tardi)`);

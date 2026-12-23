// Una consegna è uno scambio di responsabilità, non un richiamo di tutti sulla palla.
import { clamp, dist } from './costanti.js';
import { ball, ctrl, game, other, ownGoalX } from './stato.js';
import { specialistaBoa } from './entrate.js';
import { DIFESA_COORDINATA as C, FALSO_CENTRO as F, RIENTRO_SCAMBI as R, ZONA_EMME } from './taratura.js';
import { scaricaEmme } from './zona-emme.js';
import { tornaAZona } from './zona-mista.js';

export function presidiaPortatore(t,h){
  return h&&h===ball.holder&&h.team!==t&&!h.isGK&&!h.freeThrow&&t.human&&t.defPlay===2&&ctrl?.team===t&&
    !ctrl.isGK&&!ctrl.excluded&&!ctrl.uscendo&&game.time>=(ctrl.stunUntil||0)&&!(ctrl.rientro?.fino>game.time)&&
    (ctrl.x-h.x)*t.dir<=C.davanti&&dist(ctrl,h)<=C.presaPortatore;
}

export function puoRecuperareUomo(t,d,u,punto){
  return !u.cut&&dist(d,u)<=C.recuperaUomo&&dist(punto,u)<=C.recuperaUomo&&
    (d.x-u.x)*t.dir<=C.davanti&&(punto.x-u.x)*t.dir<=C.davanti;
}

export function coordinaDifesa(t,{uomoDi,centro,palla,trans,rallenta,leggiCentro,cambio,aiuti}){
  const att=other(t),gx=ownGoalX(t),prof=p=>(p.x-gx)*t.dir;
  const distanzaPorta=p=>Math.hypot(prof(p),p.z);
  const disponibile=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;
  const raddoppio=t.doubleP&&game.time<t.doubleUntil&&ball.holder?.team===att&&(!t.doubleSu||ball.holder===t.doubleSu);
  const riservato=p=>p===ctrl||raddoppio&&p===t.doubleP;
  const automatico=p=>disponibile(p)&&!riservato(p)&&game.time>=(p.stunUntil||0);
  if(game.possTeam!==att||t.players.some(p=>p.excluded)||att.players.some(p=>p.excluded)){
    t.difesaCoordinata=null;t.aiutoStato=t.adattamentoEntrata=t.falsoCentro=null;return;
  }
  uomoDi(t.players[1]);
  let s=t.difesaCoordinata;
  if(!s||s.mappa!==t.accoppiamenti||s.possT!==game.possT||s.dir!==t.dir||game.time<s.tempo){
    s=t.difesaCoordinata={mappa:t.accoppiamenti,possT:game.possT,dir:t.dir,tempo:game.time,dopo:0,tenute:new Map()};
    t.aiutoStato=t.adattamentoEntrata=t.falsoCentro=null;
  }
  s.tempo=game.time;
  const costo=(d,q)=>dist(d,q)+R.dietro*Math.max(0,prof(d)-prof(q));
  const peso=q=>1+clamp((8-distanzaPorta(q))/4,0,1)+(q===palla?1:0)+(q===centro?.5:0);
  const minacciato=q=>{
    const d=t.players.find(p=>disponibile(p)&&uomoDi(p)===q);
    if(!d)return null;
    // v1.61: nella zona a M la distanza dal proprio uomo è voluta; è un pericolo solo se il difensore è rimasto dietro
    const perso=prof(d)>prof(q)+C.battuto&&dist(d,q)>C.vicino||t.defPlay!==3&&!tornaAZona(t,q)&&dist(d,q)>(prof(q)<5?C.libero:C.lontano);      // v1.75: idem chi torna a zona
    return perso?d:null;
  };
  const pericoli=att.players.filter(q=>disponibile(q)&&prof(q)>0&&
    (trans?q!==palla&&prof(q)<Math.abs(ball.x-gx)+R.davanti:prof(q)<C.zona))
    .filter(minacciato).sort((a,b)=>peso(b)-peso(a)||prof(a)-prof(b));
  let consegnato=false;
  // a lascia q e prende u; b lascia u e prende q. Il ritardo del vecchio uomo non deve trascinare il difensore nella direzione
  // opposta dopo la consegna. Le coordinate del corpo non cambiano.
  const consegna=(a,b,q,u)=>{
    t.accoppiamenti.uomini[b.i]=q;t.accoppiamenti.uomini[a.i]=u;
    for(const [d,nuovo]of [[a,u],[b,q]]){d.lagX=nuovo.x;d.lagZ=nuovo.z;s.tenute.set(d,game.time+R.tieni);d.scambiatoFino=game.time+R.tieni;}
    t.scambio={a,b,fino:game.time+R.tieni,dopo:s.dopo};t.scambi=(t.scambi||0)+1;
    if(trans)t.scambiRientro=(t.scambiRientro||0)+1;
    t.aiutoStato=t.adattamentoEntrata=null;consegnato=true;
  };
  // Se il giocatore ha preso di propria iniziativa il portatore, il vecchio
  // marcatore rileva il suo uomo. Un incrocio fugace non basta. Nessun movimento
  // viene imposto al controllato; i due riferimenti restano distinti dopo il passaggio.
  const pressingGuidato=t.human&&t.defPlay===2&&ctrl?.team===t;
  const mio=pressingGuidato?uomoDi(ctrl):null;
  if(pressingGuidato&&!raddoppio&&presidiaPortatore(t,palla)&&mio!==palla&&disponibile(mio)&&dist(ctrl,mio)>C.recuperaUomo){
    if(s.presa?.ctrl!==ctrl||s.presa.palla!==palla||s.presa.mio!==mio)s.presa={ctrl,palla,mio,da:game.time};
    else if(game.time-s.presa.da>=C.confermaPresa){
      const compagno=t.players.find(d=>automatico(d)&&uomoDi(d)===palla);
      if(compagno&&!cambio(compagno)){
        consegna(compagno,ctrl,palla,mio);s.presa=null;
        // Il recupero richiede nuoto. Se il nuovo uomo è già sfuggito, lascia
        // subito disponibile una seconda consegna a chi gli è realmente vicino.
        if(dist(compagno,mio)>C.copre||prof(compagno)>prof(mio)+C.copreDietro)s.tenute.delete(compagno);
      }
    }
  }else s.presa=null;
  if(game.time>=s.dopo){
    s.dopo=game.time+R.ogni;
    const fc=trans||raddoppio||consegnato?null:falsoCentro(t,att,uomoDi,automatico,s.tenute);
    if(fc?.cambio){consegna(fc.debole,fc.forte,fc.entra,fc.esce);t.falsoCentro=null;t.falsiCambi=(t.falsiCambi||0)+1;}
    else if(fc&&t.falsoCentro?.entra!==fc.entra){t.falsoCentro={...fc,fino:game.time+F.aiuto};t.falsiAiuti=(t.falsiAiuti||0)+1;}
    for(const q of consegnato?[]:pericoli){
      const a=minacciato(q);
      if(!a||riservato(a)||a.uscendo||trans&&a===rallenta||game.time<(s.tenute.get(a)||0))continue;
      let scelta=null,migliore=0;
      for(const b of t.players){
        if(!automatico(b)||b===a||b===rallenta&&trans||game.time<(s.tenute.get(b)||0))continue;
        const u=uomoDi(b);
        if(!disponibile(u)||u===q||cambio(b)||dist(b,q)>(trans?C.rientro:C.prende)||prof(b)>prof(q)+C.davanti)continue;
        // Non risolvere il primo duello creando un'occasione ancora più grave.
        // Conta dove può arrivare il cedente, non soltanto la vicinanza dell'aiutante.
        const urgente=prof(u)<C.zona||u===palla;
        if(urgente&&(!automatico(a)||dist(a,u)>C.copre||prof(a)>prof(u)+C.copreDietro))continue;
        const vantaggio=costo(a,q)-costo(b,q);
        if(vantaggio<(trans?R.guadagno:C.guadagno))continue;
        const guadagno=peso(q)*vantaggio+peso(u)*(costo(b,u)-costo(a,u));
        if(guadagno>C.saldo&&guadagno>migliore){scelta={a,b,q,u};migliore=guadagno;}
      }
      if(!scelta)continue;
      consegna(a,scelta.b,q,scelta.u);break;
    }
    // v1.62: nella M chi entra si accompagna e si scarica al compagno più vicino, a catena (zona-emme.js)
    if(t.defPlay===3&&!trans&&!raddoppio&&!consegnato){
      const m=scaricaEmme(t,palla,d=>automatico(d)&&!cambio(d)&&game.time>=(s.tenute.get(d)||0));
      if(m){consegna(m.a,m.b,m.q,m.u);for(const d of [m.a,m.b])s.tenute.set(d,game.time+ZONA_EMME.catena.tieni);t.scarichiEmme=(t.scarichiEmme||0)+1;}
    }
  }
  if(trans||raddoppio){t.aiutoStato=t.adattamentoEntrata=null;return;}
  // Un cambio volante ha già liberato un difensore per la copertura centrale.
  // Non aggiungere un secondo aiuto sottraendolo a un attaccante presente.
  if(t.players.some(p=>automatico(p)&&cambio(p))){t.aiutoStato=t.adattamentoEntrata=null;return;}
  const urgente=pericoli.find(q=>prof(q)<C.aiutoZona&&minacciato(q));
  let q=urgente;
  // Falso centro letto tardi: il marcatore forte, appena trascinato fuori, aiuta sul centroboa vero invece di cambiare uomo.
  const fa=t.falsoCentro;
  if(fa&&(game.time>fa.fino||!disponibile(fa.entra)||!automatico(fa.forte)||uomoDi(fa.forte)!==fa.esce||palla===fa.esce))t.falsoCentro=null;
  // L'aiuto parte solo quando chi è uscito è ormai lontano dalla porta (oltre «proteggi» m): mai lasciarlo libero sotto porta.
  const tardi=!q&&!consegnato&&t.falsoCentro&&palla!==t.falsoCentro.entra&&distanzaPorta(t.falsoCentro.esce)>=C.proteggi?t.falsoCentro:null;
  if(tardi)q=tardi.entra;
  if(!q&&!consegnato&&t.defPlay!==3&&!t.zona&&palla&&palla!==centro&&disponibile(centro)&&prof(centro)<4.6&&prof(palla)<8){
    const d=t.players.find(p=>disponibile(p)&&uomoDi(p)===centro);
    if(leggiCentro(centro,d,palla).ricevibile)q=centro;
  }
  if(!q||!palla||palla.isGK||pressingGuidato&&q===palla&&presidiaPortatore(t,palla)){t.aiutoStato=t.adattamentoEntrata=null;return;}
  const tipo=urgente?(prof(q)<3.8?'raddoppio':'M'):tardi?'M':'linea';
  const punto=pressingGuidato?bersaglioAiuto(t,{q,tipo},palla):null;
  const sicuro=b=>{
    const u=uomoDi(b);
    if(game.time<(s.tenute.get(b)||0))return false;
    if(tardi)return b===tardi.forte&&automatico(b)&&u===tardi.esce&&(!pressingGuidato||puoRecuperareUomo(t,b,u,punto));
    if(!urgente&&aiuti&&!aiuti.includes(b.i))return false;
    if(!automatico(b)||u===q||u===palla||u===centro||!disponibile(u))return false;
    if(pressingGuidato)return urgente&&puoRecuperareUomo(t,b,u,punto);
    return lascia(u)||dalPunto(u);
  };
  const lascia=u=>{
    if(dist(u,palla)<C.latoDebole||distanzaPorta(u)<C.proteggi)return false;
    // Il tiro lontano scelto dalla zona può essere concesso; una minaccia ai
    // due metri non si abbandona mai. La semplice vicinanza di un compagno
    // impegnato su un altro uomo non equivale a una consegna.
    const alaDebole=urgente&&!u.cut&&Math.abs(u.z)>C.alaLarga&&dist(u,palla)>C.pallaLontana;
    return distanzaPorta(u)>=C.esterno||alaDebole||(u===t.lasciato&&(t.defPlay===1||t.defPlay===3));
  };
  // v1.26 (punto 06): chi è sotto porta e ha battuto il suo uomo (di solito il centroboa) è il pericolo più grave. Contro l'attacco
  // schierato aiuta anche chi marca un tiratore lontano (il punto, dai 6,5 m), se non è attaccato alla palla: meglio concedere un
  // tiro da fuori. Mentre l'attacco arriva in ripartenza il punto sta ancora nuotando verso il suo posto e non si lascia.
  const dalPunto=u=>urgente&&q===urgente&&!att.contro&&prof(q)<C.sottoPorta&&!u.cut&&distanzaPorta(u)>=C.esternoUrgente&&dist(u,palla)>=C.vicinoPalla;
  let aiuto=t.aiutoStato;
  if(!aiuto||aiuto.q!==q||game.time>aiuto.fino||!sicuro(aiuto.p)){
    const candidati=t.players.filter(sicuro).filter(p=>dist(p,q)<C.raggioAiuto).sort((a,b)=>dist(a,q)-dist(b,q));
    const p=candidati[0];aiuto=t.aiutoStato=p?{p,q,fino:game.time+C.tieniAiuto}:null;
  }
  if(!aiuto){t.adattamentoEntrata=null;return;}
  aiuto.tipo=tipo;
  t.adattamentoEntrata=urgente?{tipo,entrante:q,aiutante:aiuto.p,fino:aiuto.fino}:null;
}

// FALSO CENTRO (v1.26): chi lascia il centro e chi ci entra si leggono dal nuoto (e dal ruolo: il centroboa vero si conosce), non
// dalle intenzioni dell'attacco. Restituisce la coppia da scambiare (cambio = true se il marcatore forte è ancora vicino a chi entra) oppure la lettura tardiva, o null.
function falsoCentro(t,att,uomoDi,automatico,tenute){
  const gx=ownGoalX(t),cx=gx+t.dir*2.6,libero=d=>automatico(d)&&game.time>=(tenute.get(d)||0);
  const verso=p=>{const dx=cx-p.x,dz=-p.z,l=Math.hypot(dx,dz)||1;return {l,v:((p.vx||0)*dx+(p.vz||0)*dz)/l};};
  const disponibile=p=>p&&!p.isGK&&!p.excluded&&!p.uscendo;
  for(const esce of att.players){
    // Solo quando esce un non specialista ed entra il centroboa vero: su un taglio qualunque il marcatore della boa non la lascia.
    if(!disponibile(esce)||esce===ball.holder||specialistaBoa(esce))continue;
    const e=verso(esce);if(e.l>F.zona||e.v>-F.nuota)continue;
    const forte=t.players.find(d=>libero(d)&&uomoDi(d)===esce);if(!forte)continue;
    for(const entra of att.players){
      if(entra===esce||!disponibile(entra)||entra===ball.holder||!specialistaBoa(entra))continue;
      const n=verso(entra);if(n.l>F.zona||n.l<F.arrivato||n.v<F.nuota)continue;
      const debole=t.players.find(d=>d!==forte&&libero(d)&&uomoDi(d)===entra);
      if(!debole||(forte.s?.dif??70)-(debole.s?.dif??70)<F.divario)continue;
      const cambio=dist(forte,entra)<=F.raggio&&dist(debole,esce)<=F.raggio+F.cedente;
      return {cambio,forte,debole,entra,esce};
    }
  }
  return null;
}

// Anche durante un fallo ordinario gli altri atleti si muovono: ricalcolare
// il bersaglio dalle coordinate attuali, senza nuove consegne per ogni chiamante.
export function bersaglioAiuto(t,aiuto,palla){
  const q=aiuto.q,gx=ownGoalX(t);
  if(aiuto.tipo==='raddoppio'){
    const dx=gx-q.x,dz=-q.z,l=Math.hypot(dx,dz)||1;
    return {x:q.x+dx/l*.8,z:q.z+dz/l*.8,sprint:true};
  }
  const k=aiuto.tipo==='M'?.32:.38,x=q.x+(palla.x-q.x)*k,z=q.z+(palla.z-q.z)*k;
  return {x:gx+t.dir*clamp((x-gx)*t.dir,2.2,6.5),z:clamp(z,-5.5,5.5),sprint:true};
}

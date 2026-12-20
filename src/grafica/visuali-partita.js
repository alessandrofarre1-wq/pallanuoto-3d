import { HL, HW, GW } from '../costanti.js';
import { effettivi } from '../situazione-numerica.js';
import { asseTV } from './inquadratura-arbitro.js';

export const preferenzeCamera = { visuale:'tv' };

export function creaRegiaPartita(){
  return {
    modo:null, tempo:-1, direzioneCasa:1, angolo:0, da:0, verso:0, corsa:0, durata:0,
    latoTV:0, centroX:0, zonaFrontale:0, distanza:0, apertura:1, velocitaApertura:0, tiroFino:-1, tiratoreX:0, tiratoreZ:0, latoTiro:1,
    quadro:{pos:[0,0,0],look:[0,0,0],fov:40,fase:''}
  };
}

const RAD=Math.PI/180;
const RIENTRO_META=3.3; // metri oltre metà campo: l’attacco ha ripiegato davvero
const raccordo=(dt,velocita)=>-Math.expm1(-dt*velocita);

// Distanza minima lungo l'asse ottico che contiene il punto, con margini
// NDC per calotte, porta e indicatori. Stessa proiezione di PerspectiveCamera.
function includi(v,x,y,z){
  const dx=x-v.cx, dz=z-v.cz, lungo=dx*v.bx+dz*v.bz;
  y-=v.cy;
  const profondita=lungo*v.cos+y*v.sin;
  const verticale=y*v.cos-lungo*v.sin, orizzontale=dx*v.bz-dz*v.bx;
  v.d=Math.max(v.d,profondita+Math.abs(orizzontale)*v.perX,
    profondita+verticale*(verticale>0?v.sopra:v.sotto));
}

function campo(v,x0,x1,z0,z1){
  for(const x of [x0,x1])for(const z of [z0,z1]){
    includi(v,x,-.5,z);
    includi(v,x,1.35,z);
  }
}

function orientaRegia(r,game,ball,teams,dt){
  // Il motore fa nuotare i non coinvolti durante il fallo semplice. Una vera
  // pausa dell'intera squadra e il tempo per completare il carrello sono
  // entrambi necessari prima di cambiare l'asse dei comandi.
  const fermo=game.state==='countdown'||(game.state==='stop'&&!game.fermoFallo?.length&&!game.rimessaLaterale&&!ball.inUscita&&!ball.inRete);
  if(fermo&&game.timer>=1){
    const t=game.possTeam;
    const timeOut=game.menuTempi?.tipo==='timeout'||(game.cambiLiberi&&ball.state==='dead');
    let verso=r.verso;
    if(game.state==='countdown')verso=0;
    else if(t&&timeOut&&effettivi(t)>effettivi(teams[1-t.idx]))verso=-t.dir*Math.PI/2;
    else if(!t||effettivi(t)<=effettivi(teams[1-t.idx]))verso=0;
    if(verso!==r.verso){
      r.da=r.angolo; r.verso=verso; r.corsa=0; r.durata=Math.min(1.05,game.timer*.82);
    }
  }
  if(r.corsa<r.durata&&fermo){
    r.corsa=Math.min(r.durata,r.corsa+dt);
    const u=r.corsa/r.durata;
    r.angolo=r.da+(r.verso-r.da)*u*u*(3-2*u);
  }
}

function osservaAzione(r,game,ball){
  // Durante la rete e il replay il cronometro di gioco è fermo. Una presa
  // o una rimessa completata chiude il precedente tiro anche a tempo identico.
  if(game.rimessaLaterale){r.tiroFino=-1;return 'ripartenza';}
  if(ball.holder||game.scattando||game.state==='countdown')r.tiroFino=-1;
  if(ball.state==='flight'&&(ball.kind==='shot'||ball.kind==='rebound')&&ball.shooter){
    r.tiroFino=game.time+.72;
    r.tiratoreX=ball.shooter.x; r.tiratoreZ=ball.shooter.z; r.latoTiro=ball.shooter.team.dir;
  }
  if(game.scattando||game.state==='countdown')return 'scatto';
  if(game.time<=r.tiroFino)return 'tiro';
  const t=game.possTeam;
  if(!t||t.contro?.fino>game.time||game.time-game.possT<1.6)return 'ripartenza';
  // Margini diversi per entrare e uscire dal quadro d'attacco: un passaggio
  // indietro al punto non deve fare respirare lo zoom a ogni ricezione.
  const profondita=ball.x*t.dir;
  if(profondita<(r.quadro.fase==='attacco'?-RIENTRO_META:2.6))return 'ripartenza';
  return 'attacco';
}

// Il carrello longitudinale ha tre riferimenti: metà offensiva, centrovasca,
// metà difensiva. Fra i due archi segue la palla con un breve anticipo sul
// volo; nell'arco schierato il passaggio da un'ala all'altra non lo sposta.
function seguiMetaCampo(r,game,ball,fase,dt,nuova){
  const vx=ball.state==='flight'?ball.vx:ball.holder?.vx;
  const avanti=Math.max(-2.2,Math.min(2.2,(vx||0)*.20));
  const x=ball.x+avanti;
  const u=Math.min(1,Math.abs(x)/5);
  let centro=Math.sign(x)*6.7*u*u*(3-2*u);
  if(fase==='scatto')centro=0;
  if(fase==='attacco')centro=game.possTeam.dir*6.7;
  if(fase==='tiro')centro=r.latoTiro*6.7;
  const passo=(centro-r.zonaFrontale)*raccordo(dt,3.8);
  r.zonaFrontale=nuova?centro:r.zonaFrontale+Math.max(-13*dt,Math.min(13*dt,passo));
}

// La TV tiene porta e appoggi nella stessa diagonale dal momento in cui
// l’attacco ha guadagnato la metà campo. Il passaggio indietro al compagno
// arretrato appartiene ancora allo stesso attacco, anche durante il volo.
function centroAttaccoTV(r,game,ball,aspect){
  const t=game.possTeam;
  if(!t||game.rimessaLaterale||aspect<1||game.state==='menu'||game.state==='countdown'||game.scattando||game.time-game.possT<1.6){
    r.latoTV=0;
    return null;
  }
  const profondita=ball.x*t.dir;
  if(r.latoTV!==t.dir||profondita < -RIENTRO_META)r.latoTV=0;
  if(!r.latoTV){
    if(profondita<3.3)return null;
    const avanzati=t.players.reduce((n,p)=>n+(!p.isGK&&!p.excluded&&!p.uscendo&&p.x*t.dir>=2.6?1:0),0);
    if(avanzati<3)return null;
    r.latoTV=t.dir;
  }

  let arretrato=HL-5;
  for(const p of t.players){
    const x=p.x*t.dir;
    if(!p.isGK&&!p.excluded&&!p.uscendo&&x>=-RIENTRO_META)arretrato=Math.min(arretrato,x);
  }
  return t.dir*(HL+arretrato)*.5;
}

// Al controfallo lontano dal portatore, il passaggio di restituzione collega
// due azioni contemporanee. La telecamera mantiene il proprio asse su entrambe.
function includiControfallo(v,rimessa){
  const punto=rimessa.punto,battitore=rimessa.battitore||punto;
  includi(v,punto.x,.05,punto.z);includi(v,punto.x,1.35,punto.z);
  includi(v,battitore.x,.05,battitore.z);includi(v,battitore.x,1.35,battitore.z);
}

function quadroAttaccoTV(r,game,ball,aspect,piccolo,segnale){
  const rimessa=game.rimessaLaterale?.tipo==='controfallo'?game.rimessaLaterale:null;
  const t=game.possTeam, far=piccolo?1.1:1;
  let cx,cz=1.9*far;
  if(rimessa){
    r.latoTV=0;
    const punto=rimessa.punto,battitore=rimessa.battitore||punto;
    cx=(Math.min(ball.x,punto.x,battitore.x)+Math.max(ball.x,punto.x,battitore.x))/2;
    cz+=(Math.min(ball.z,punto.z,battitore.z)+Math.max(ball.z,punto.z,battitore.z))*.35;
  }else{
    cx=centroAttaccoTV(r,game,ball,aspect);
    if(cx===null)return null;
  }
  const {dx,dy,dz,lookY:cy}=asseTV(cx,far,segnale,37);
  const orizz=Math.hypot(dx,dz), distanza=Math.hypot(orizz,dy);
  const q=r.quadro;
  q.fase=rimessa?'controfallo':'attacco';q.fov=40+2*segnale;
  const tangente=Math.tan(q.fov*RAD/2);
  const v={cx,cy,cz,bx:dx/orizz,bz:dz/orizz,sin:dy/distanza,cos:orizz/distanza,
    perX:1/(tangente*aspect*.91),sopra:1/(tangente*.85),sotto:-1/(tangente*.83),d:distanza};
  if(rimessa){
    includiControfallo(v,rimessa);
  }else{
    // Base stabile per entrambe le ali. Se un appoggio si allarga oltre il
    // perimetro ordinario, inquadralo già prima che il portatore lo serva.
    includi(v,t.dir*(HL+.3),1.35,-GW);
    includi(v,t.dir*(HL+.3),1.35,GW);
    includi(v,cx,1.35,-6.2);includi(v,cx,-.5,6.2);
    for(const p of t.players){
      if(!p.isGK&&!p.excluded&&!p.uscendo&&p.x*t.dir>=-RIENTRO_META){
        includi(v,p.x,.15,p.z);includi(v,p.x,1.35,p.z);
      }
    }
    if(ball.state==='flight'&&ball.kind==='pass'&&ball.target)includi(v,ball.target.x,1.35,ball.target.z);
  }
  includi(v,ball.x,ball.y,ball.z);
  q.look[0]=cx;q.look[1]=cy;q.look[2]=cz;
  q.pos[0]=cx+v.d*v.cos*v.bx;q.pos[1]=cy+v.d*v.sin;q.pos[2]=cz+v.d*v.cos*v.bz;
  return q;
}

// L'unico stato scritto è quello della camera. Le squadre mantengono le
// proprie direzioni anche quando il pallone passa da una formazione all'altra.
export function inquadraPartita(r,modo,{game,ball,teams,aspect,dt,piccolo=false,segnale=0}){
  const nuova=r.modo!==modo||game.time<r.tempo;
  r.tempo=game.time; r.modo=modo;
  if(modo==='tv'){
    if(nuova)r.latoTV=0;
    return quadroAttaccoTV(r,game,ball,aspect,piccolo,segnale);
  }
  if(modo!=='regia'&&modo!=='porta'&&modo!=='arena')return null;
  if(nuova||game.state==='countdown'||game.state==='menu'||game.state==='stop'&&!game.fermoFallo?.length&&!game.rimessaLaterale)
    r.direzioneCasa=teams[0].dir;
  if(nuova){ r.angolo=r.da=r.verso=r.corsa=r.durata=0; r.tiroFino=-1; r.quadro.fase=''; }

  let angolo=0, pitch=33, cx=0, cz=.9, fase=modo;
  let x0=-HL-1.1,x1=HL+1.1,z0=-HW-.25,z1=HW+.25;
  if(modo!=='arena'){
    fase=osservaAzione(r,game,ball);
    seguiMetaCampo(r,game,ball,fase,dt,nuova);
  }
  if(modo==='porta'){
    angolo=-r.direzioneCasa*Math.PI/2;
  }else if(modo==='regia'){
    orientaRegia(r,game,ball,teams,dt);
    angolo=r.angolo;
    const lato=fase==='tiro'?r.latoTiro:game.possTeam?.dir||r.direzioneCasa;
    const aperta=fase==='scatto'||fase==='ripartenza'?1:0;
    if(nuova){r.apertura=aperta; r.velocitaApertura=0; r.centroX=lato*(1-aperta)*(HL-4.6);}
    // Zoom criticamente smorzato: dopo un recupero parte da velocità zero.
    const velocita=aperta?3.9:3, scarto=r.apertura-aperta, smorzamento=Math.exp(-velocita*dt);
    const molla=r.velocitaApertura+velocita*scarto;
    r.apertura=aperta+(scarto+molla*dt)*smorzamento;
    r.velocitaApertura=(r.velocitaApertura-velocita*molla*dt)*smorzamento;
    const chiusa=1-r.apertura;
    const spostamento=(lato*(1-aperta)*(HL-4.6)-r.centroX)*raccordo(dt,2.4);
    r.centroX+=Math.max(-5*dt,Math.min(5*dt,spostamento));
    cx=r.centroX; pitch=34;
    const semiLunghezza=(HL+1.1)*r.apertura+6.1*chiusa;
    x0=r.centroX-semiLunghezza; x1=r.centroX+semiLunghezza;
    z0=-HW+2*chiusa; z1=HW-2*chiusa;
  }

  // Si ritaglia la metà che contiene l'azione già durante la rotazione della
  // regia. I 6,7 m a destra e a sinistra includono le posizioni delle ali;
  // l'effettivo sviluppo della giocata può richiedere più spazio (sotto).
  const bx=Math.sin(angolo), frontale=Math.abs(bx);
  if(frontale>0){
    const zona=r.zonaFrontale;
    cx+=(zona+bx*1.55-cx)*frontale;
    cz*=1-frontale; pitch+=(39-pitch)*frontale;
    x0+=(zona-6.75-x0)*frontale; x1+=(zona+6.75-x1)*frontale;
    z0+=(-6.7-z0)*frontale; z1+=(6.7-z1)*frontale;
  }

  const q=r.quadro;
  q.fase=fase; q.fov=aspect<1?62:40;
  const tangente=Math.tan(q.fov*RAD/2);
  const v={cx,cy:0,cz,bx,bz:Math.cos(angolo),sin:Math.sin(pitch*RAD),cos:Math.cos(pitch*RAD),
    perX:1/(tangente*aspect*.91),sopra:1/(tangente*.85),sotto:-1/(tangente*.83),d:1};
  campo(v,x0,x1,z0,z1);
  if(modo==='arena'){
    // Prima fila centrale della tribuna lontana e l'intero passaggio dell'arbitro.
    includi(v,-HL,2.25,-18.3); includi(v,HL,2.25,-18.3);
  }else{
    includi(v,ball.x,ball.y,ball.z);
    if(game.rimessaLaterale?.tipo==='controfallo')includiControfallo(v,game.rimessaLaterale);
    if(frontale>0&&fase==='scatto'){
      for(const t of teams){
        const p=t.scattoInizio?.nuotatore;
        if(p)includi(v,p.x,.9,p.z);
      }
    }
    const att=game.possTeam;
    if(fase==='attacco'&&att){
      for(const p of att.players)if(!p.isGK&&!p.excluded&&!p.uscendo&&p.x*att.dir>=0)
        includi(v,p.x,1.35,p.z);
    }
    if(fase==='tiro'){
      includi(v,r.tiratoreX,1.4,r.tiratoreZ);
      includi(v,r.latoTiro*HL,1.2,-GW); includi(v,r.latoTiro*HL,1.2,GW);
      const portiere=teams.find(t=>t.dir!==r.latoTiro)?.players[0];
      if(portiere)includi(v,portiere.x,1.45,portiere.z);
    }
  }
  // Il destinatario e la porta possono essere ancora a venti metri quando
  // parte il rilancio. Il loro ingresso nel quadro si raccorda. Solo la palla
  // richiede spazio nello stesso fotogramma, anche se accelera su un tiro.
  if(frontale>0&&!nuova){
    const scarto=(v.d-r.distanza)*raccordo(dt,5);
    v.d=r.distanza+Math.max(-12*dt,Math.min(20*dt,scarto));
    includi(v,ball.x,ball.y,ball.z);
  }
  r.distanza=v.d;
  q.look[0]=cx; q.look[1]=0; q.look[2]=cz;
  q.pos[0]=cx+v.d*v.cos*v.bx; q.pos[1]=v.d*v.sin; q.pos[2]=cz+v.d*v.cos*v.bz;
  return q;
}

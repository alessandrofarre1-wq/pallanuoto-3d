import { HL, HW, GW } from '../costanti.js';
import { effettivi } from '../situazione-numerica.js';

export const preferenzeCamera = { visuale:'tv' };

export function creaRegiaPartita(){
  return {
    modo:null, tempo:-1, direzioneCasa:1, angolo:0, da:0, verso:0, corsa:0, durata:0,
    tv:null, misuraTV:null, centroX:0, zonaFrontale:0, distanza:0, apertura:1, velocitaApertura:0, tiroFino:-1, tiratoreX:0, tiratoreZ:0, latoTiro:1,
    quadro:{pos:[0,0,0],look:[0,0,0],fov:40,fase:''}
  };
}

const RAD=Math.PI/180;
const RIENTRO_META=3.3; // metri oltre metà campo: l’attacco ha ripiegato davvero
const raccordo=(dt,velocita)=>-Math.expm1(-dt*velocita);
const limita=(v,min,max)=>Math.min(max,Math.max(min,v));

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

// Al controfallo lontano dal portatore, il passaggio di restituzione collega
// due azioni contemporanee. La telecamera mantiene il proprio asse su entrambe.
function includiControfallo(v,rimessa){
  const punto=rimessa.punto,battitore=rimessa.battitore||punto;
  includi(v,punto.x,.05,punto.z);includi(v,punto.x,1.35,punto.z);
  includi(v,battitore.x,.05,battitore.z);includi(v,battitore.x,1.35,battitore.z);
}

// TV FERMA (v1.59, Ale: «La telecamera TV mi sta facendo venire il mal di mare. Si muove decisamente troppo. Secondo me deve avere una
// vista sola nel momento in cui la squadra arriva davanti alla porta avversaria»). Prima posizione e zoom si ricalcolavano a ogni
// fotogramma da palla, compagni, segnali dell'arbitro e comandi touch. Adesso le inquadrature sono due, una per porta: larghe abbastanza
// da tenere insieme porta, perimetro e ali fuori dai comandi. Solo una palla molto larga (angolo, rimessa, ala sul bordo) allarga un
// poco il quadro. Fra una porta e l'altra (v1.62, Ale: «si sposta troppo in ritardo nella transizione […] L'obiettivo è seguire il gioco
// in modo stabile») prima aspettava che la palla passasse di 2,5 m la metà campo, e chi ripartiva era già uscito dal quadro. Adesso
// parte appena la nuova squadra ha davvero la palla, va solo nel verso dell'attacco senza tornare indietro sui passaggi, e si ferma
// sull'inquadratura della porta.
// v1.64 (Ale: «non segue l'azione (o la segue in ritardo)», con la foto della camera ancora sulla vecchia porta 3 s dopo il recupero):
// «allarga l'inquadratura e poi restringila per calcolare bene i tempi». Al recupero nella propria metà, dopo 0,12 s invece di 0,4, il quadro
// si apre su tutta la vasca con le due porte e resta fermo; si stringe quando la palla passa la metà campo, così davanti alla porta è già
// fermo e stretto. Il secondo ammorbidimento che render.js aggiungeva a questo calcolo (altri 0,33 s di ritardo) non c'è più. Misura:
// strumenti/sonda-tv.mjs.
export const TV_FERMA=Object.freeze({
  pitch:35.5, fov:36, centro:5.5,          // gradi, gradi, m da metà vasca verso la porta inquadrata
  lontano:-6.2, vicino:5.35,               // z delle ali che stanno fra tabellone e comandi (m)
  dietro:0.38,                            // in transizione la palla sta a questa quota della mezza inquadratura, dalla parte da cui si riparte
  conferma:0.12,                          // s di possesso prima di partire: una palla contesa non muove la camera
  largo:7.4, rientro:5.8,                 // |z| a cui la palla molto larga allarga il quadro, e a cui torna quello normale (m)
  largoVicino:Object.freeze([-6.1,9.75]), largoLontano:Object.freeze([-9.8,5.4]),      // z tenute in vista in quei due casi
  ampio:Object.freeze([-7.4,10.4]), ampiezza:14,        // in transizione: z e mezza lunghezza tenute in vista (tutta la vasca con le due porte, m)
  stringi:1.2, ristringi:3.5,             // m oltre la metà campo a cui si stringe; più avanti se nello stesso attacco la palla era già tornata indietro
  riapri:0.84,                            // si riapre solo se la palla torna indietro oltre questa quota della mezza inquadratura stretta
  molla:2.4, mollaLarga:2.6,              // rapidità dello spostamento e dello zoom (1/s): circa un secondo e mezzo
  alto:42                                 // pixel occupati in alto dal tabellone
});
// Distanza e punto guardato che portano le due ali esattamente ai margini utili: due equazioni lineari in (cz, d).
function misuraTV(r,aspect,altezza,alto,basso){
  const chiave=`${aspect.toFixed(4)}|${altezza}|${alto}|${basso}`;
  if(r.misuraTV?.chiave===chiave)return r.misuraTV;
  const T=TV_FERMA,t=Math.tan(T.fov*RAD/2),sin=Math.sin(T.pitch*RAD),cos=Math.cos(T.pitch*RAD);
  const su=1-2*alto/altezza,giu=1-2*basso/altezza;
  const riga=(n,y,z)=>[sin-n*t*cos,-n*t,-n*t*(z*cos+y*sin)-y*cos+z*sin];
  function quadro(lontano,vicino,almeno=0,fondo=giu){
    const [a1,b1,c1]=riga(su,1.35,lontano),[a2,b2,c2]=riga(fondo,-.45,vicino),det=a1*b2-a2*b1;
    let cz=(c1*b2-c2*b1)/det,d=(a1*c2-a2*c1)/det;
    // Schermi quasi quadrati: si arretra finché porta e metà vasca stanno insieme nel quadro.
    const minimo=Math.max(almeno,9.6/(t*aspect));
    if(d<minimo){ d=minimo; cz=(c2-b2*d)/a2; }
    return {cz,d};
  }
  const base=quadro(T.lontano,T.vicino),mezza=base.d*t*aspect,ampio=quadro(...T.ampio,T.ampiezza/(t*aspect),-.93);
  // Senza comandi touch il quadro arriva quasi al fondo dello schermo: per vedere la palla sul bordo serve qualche decimetro in più.
  return r.misuraTV={chiave,quadri:{0:base,1:quadro(T.largoVicino[0],T.largoVicino[1]+(giu<-.7?.8:0)),'-1':quadro(...T.largoLontano)},ampio,mezza,metri:t*aspect,
    centro:Math.max(T.centro,HL+1.1-mezza*.92)};
}
// Molla senza rimbalzo: parte da ferma e arriva da ferma, anche se la meta cambia a metà strada.
function molla(stato,meta,omega,dt){
  const x=stato.x-meta,e=Math.exp(-omega*dt),m=stato.v+omega*x;
  stato.x=meta+(x+m*dt)*e; stato.v=(stato.v-omega*m*dt)*e;
}
// Nella sola Regia dinamica il carrello segue le due bracciate verso una
// palla ancora libera. La squadra in possesso entra nella scelta del quadro
// soltanto dopo la presa effettiva.
function seguiContesa(r,game,ball,teams,dt,nuova){
  if(nuova||game.state==='countdown'||game.state==='menu')r.contesa=null;
  if(game.state==='paused')return r.contesa;
  const a=teams[0].scattoInizio?.nuotatore,b=teams[1].scattoInizio?.nuotatore;
  const inGara=game.state==='play'&&game.scattando&&ball.state==='free'&&a&&b;
  let meta=0,x=ball.x,z=ball.z;
  if(inGara){
    r.contesa??={peso:{x:0,v:0},x:{x,v:0},z:{x:z,v:0},presa:null,portatore:null};
    const da=Math.hypot(a.x-x,a.z-z),db=Math.hypot(b.x-x,b.z-z);
    const distacco=Math.abs(da-db),ritardo=limita((distacco-2.5)/4,0,1);
    // Fino a 2,5 m di distacco entrambi si giocano ancora la palla. Chi
    // rimane sulla linea di fondo perde peso senza trascinare il carrello.
    const pesoSecondo=1-ritardo*ritardo*(3-2*ritardo);
    const distanza=Math.min(da,db)+distacco*pesoSecondo;
    const u=limita((11.5-distanza)/9.3,0,1);
    meta=u*u*(3-2*u);
    const pesoA=da>db?pesoSecondo:1,pesoB=db>da?pesoSecondo:1;
    x+=((a.x-ball.x)*pesoA+(b.x-ball.x)*pesoB)*.25;
    z+=((a.z-ball.z)*pesoA+(b.z-ball.z)*pesoB)*.25;
  }
  const s=r.contesa;
  if(!s)return null;
  if(!inGara){
    if(s.presa===null){s.presa=game.time;s.portatore=ball.holder;}
    const tiene=s.portatore&&s.portatore===ball.holder&&game.state==='play';
    if(tiene&&game.time-s.presa<.50){
      meta=s.peso.x;x=s.portatore.x;z=s.portatore.z;
    }
  }
  molla(s.x,x,3.8,dt);molla(s.z,z,3.8,dt);
  molla(s.peso,meta,inGara?4.8:3.1,dt);
  if(!inGara&&s.peso.x<.001){r.contesa=null;return null;}
  return s;
}
function larghezzaAzione(game,ball){
  let z=ball.z;
  const allarga=p=>{ if(p&&Math.abs(p.z)>Math.abs(z))z=p.z; };
  if(ball.state==='flight'&&ball.kind==='pass')allarga(ball.target);
  allarga(game.rimessaLaterale?.battitore);allarga(game.rimessaLaterale?.punto);
  // Un compagno già largo dalla parte dei comandi si inquadra prima che gli arrivi la palla: spostarsi durante il passaggio era tardi
  // (alla presa pallone, mano e calotta restavano sotto i tasti) e brusco.
  const att=game.possTeam;
  if(att&&ball.x*att.dir>0)for(const p of att.players)if(!p.isGK&&!p.excluded&&!p.uscendo&&p.z>0&&p.x*att.dir>1)allarga(p);
  return z;
}
function quadroTV(r,game,ball,aspect,dt,altezza,alto,basso,nuova){
  if(aspect<1||game.state==='menu'){ r.tv=null; return null; }
  const contesa=game.state==='countdown'||game.scattando;
  const T=TV_FERMA,M=misuraTV(r,aspect,altezza,alto,basso),z=larghezzaAzione(game,ball);
  // Dal primo fotogramma del tempo la TV larga contiene le due linee di fondo.
  // Il fischio e la presa a metà vasca appartengono alla stessa inquadratura.
  if(nuova||!r.tv||(contesa&&!r.tv.contesa))r.tv={x:{x:0,v:0},z:{x:M.ampio.cz,v:0},d:{x:M.ampio.d,v:0},largo:0,ampio:true,soglia:T.stringi,verso:0,meta:0};
  r.tv.contesa=contesa;
  const S=r.tv,t=contesa?null:game.possTeam,passa=ball.state==='flight'&&ball.kind==='pass';
  // Nel fallo in attacco la palla torna dal lato del battitore: si guarda subito là. Su un passaggio conta dove arriva.
  const contro=game.rimessaLaterale?.tipo==='controfallo'?game.rimessaLaterale.punto:null;
  const x=contro?contro.x:passa&&ball.target?ball.target.x:ball.x;
  // Il verso cambia quando la palla è davvero della nuova squadra.
  const sua=!!t&&(!!contro||ball.holder?.team===t||passa)&&game.time-game.possT>=T.conferma;
  // Quanto è avanti l'azione: su un lancio conta la più arretrata fra palla e arrivo, così non si stringe con la palla ancora in volo dietro.
  const avanti=verso=>Math.min(verso*x,verso*ball.x);
  if(t&&t.dir!==S.verso&&(nuova||sua)){ S.verso=t.dir; S.meta=S.x.x; S.soglia=T.stringi; S.ampio=avanti(t.dir)<T.stringi; }
  // Una volta stretto resta stretto: si riapre solo se la palla torna indietro tanto da uscirne, e poi aspetta un vero attacco.
  else if(S.verso&&t?.dir===S.verso){
    if(S.ampio)S.ampio=!(sua&&avanti(S.verso)>=S.soglia);
    else if(avanti(S.verso)<M.centro-T.riapri*M.mezza){ S.ampio=true; S.soglia=T.ristringi; }
  }
  const mezza=S.ampio?M.ampio.d*M.metri:M.mezza,centro=S.ampio?0:M.centro;      // largo: ferma a metà vasca, si vede tutto
  if(S.verso){
    const voluta=limita(x+S.verso*T.dietro*mezza,-centro,centro);
    S.meta=nuova?voluta:limita(S.verso*Math.max(S.verso*S.meta,S.verso*voluta),-centro,centro);
    if(nuova)S.x.x=voluta;
  }
  if(Math.abs(z)>T.largo)S.largo=Math.sign(z);
  else if(Math.abs(z)<T.rientro)S.largo=0;
  // La palla resta sempre nel quadro: conta solo per un lancio che attraversa la vasca più in fretta dello spostamento.
  const px=limita(ball.x,-HL-1.5,HL+1.5);      // una palla volata oltre il fondo non trascina la camera fuori dalla vasca
  const margine=S.d.x*M.metri*.86*(1-(ball.z-S.z.x)*Math.cos(T.pitch*RAD)/S.d.x),meta=limita(S.meta,px-margine,px+margine);
  molla(S.x,meta,T.molla,dt);
  S.x.x=limita(S.x.x,px-margine*1.05,px+margine*1.05);
  const quadro=S.ampio?M.ampio:M.quadri[S.largo];
  if(nuova){ S.z.x=quadro.cz;S.d.x=quadro.d; }
  molla(S.z,quadro.cz,T.mollaLarga,dt);molla(S.d,quadro.d,T.mollaLarga,dt);
  const cx=S.x.x,cz=S.z.x,d=S.d.x,sin=Math.sin(T.pitch*RAD),cos=Math.cos(T.pitch*RAD),q=r.quadro;
  q.fase='tv';q.fov=T.fov;
  q.look[0]=cx;q.look[1]=0;q.look[2]=cz;
  q.pos[0]=cx;q.pos[1]=d*sin;q.pos[2]=cz+d*cos;
  return q;
}

// L'unico stato scritto è quello della camera. Le squadre mantengono le
// proprie direzioni anche quando il pallone passa da una formazione all'altra.
// altezza, alto e basso: altezza dello schermo e pixel dove finisce il tabellone e cominciano i comandi (solo la TV).
export function inquadraPartita(r,modo,{game,ball,teams,aspect,dt,altezza=390,alto=TV_FERMA.alto,basso=altezza*.87}){
  // v1.71: anche a ogni tentativo del training center si parte già sull'azione, senza scivolarci (game.tagli, sfide.js)
  const nuova=r.modo!==modo||game.time<r.tempo||r.tagli!==game.tagli;
  r.tempo=game.time; r.modo=modo; r.tagli=game.tagli;
  if(modo==='tv'){
    return quadroTV(r,game,ball,aspect,dt,altezza,alto,basso,nuova);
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

  const contesa=modo==='regia'?seguiContesa(r,game,ball,teams,dt,nuova):null;
  if(contesa){
    const k=contesa.peso.x,x=contesa.x.x,z=contesa.z.x;
    cx+=(x-cx)*k;cz+=(z-cz)*k;
    x0+=(x-4.35-x0)*k;x1+=(x+4.35-x1)*k;
    z0+=(z-3.1-z0)*k;z1+=(z+3.1-z1)*k;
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
    if(frontale>0&&!contesa&&fase==='scatto'){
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

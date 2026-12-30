// IL DUELLO AL CENTRO COPIATO DAI VIDEO (v1.98). Ale: «il corpo del gioco deve essere identico a quello del video» e «combinandoli avrai la lotta al centro vera e
// propria». Da quattro video sul difensore centrale (dati/duello-video.js):
//  - il centroboa sta seduto nell'acqua, busto dritto e gambe larghissime che si danno il cambio: una spinge verso il fondo, l'altra tiene alto il ginocchio.
//    Una mano sul marcatore, l'altra aperta sull'acqua;
//  - il marcatore non sta in piedi: è sdraiato di fianco, testa vicina al centroboa, bacino e gambe lontani, il braccio di sopra alto sulla linea del
//    passaggio e quello di sotto su di lui. Il petto guarda il campo;
//  - per cambiare lato raccoglie le ginocchia, passa con una bracciata quasi a pancia sotto, ributta giù le gambe dall'altra parte e solo dopo rialza il braccio;
//  - se è davanti al centroboa (v1.99, con i fotogrammi segnati da Ale) cambia lato passando con le anche: la testa resta dov'è e il bacino le gira attorno dalla
//    parte del campo; il ginocchio di sopra va verso il centroboa con il tallone raccolto sotto, l'altra gamba fa la «V», poi calciano una dopo l'altra dal lato nuovo.
//  - se è finito dietro al centroboa e un passaggio sta portando la palla dall'altra parte (v2.18, dal video di Ale del 27/12) cambia lato con il salto, per
//    tornare ad anticipare: raccoglie i talloni e si alza sul busto, gambata a rana, si lancia disteso di traverso dietro le spalle del centroboa con le due mani
//    fuori dall'acqua, poi raccoglie le ginocchia girandosi e ributta giù le gambe dal lato nuovo.
// Solo disegno, sopra alla posa del gioco e alla lotta di lotta-vista.js: posizioni, contatti, p.J e p.ballW non cambiano. La mano della palla, quella che
// chiede il passaggio e quella appoggiata sull'altro restano del gioco. Un gesto, una girata o un tiro sciolgono la posa.
import * as THREE from 'three';
import dati from './dati/duello-video.js';
import { VIS, clamp } from '../costanti.js';
import { ball, fight, game, goalX } from '../stato.js';
import { GIUNTURE, misuraAvambraccio } from './giunture.js';
import { aMeta, leggiClip, nodiClip } from './clip-video.js';
import { aggiornaGiunture, giraMondo, mescola, portaPolso } from './palla-video.js';

// entra, esce, gesto: secondi per prendere e lasciare la posa (gesto: quando comincia un tiro, una girata, un contrasto); lotta: quanto deve essere viva la
// lotta del gioco per cominciare e per restare; ritmo: secondi di video per secondo di gioco, tenendo la posizione (duro: di più quando si spinge) e cambiando lato.
// v2.06 (Ale, 26/12, con il suo video: il marcatore di boa in pressing «si muove in modo un po' scattoso»): entra ed esce erano 0,6 e 0,45 s: il marcatore
// si stendeva in mezzo secondo vero e si rialzava in meno di quattro decimi, dieci volte al minuto. tiene: il marcatore già disteso resta disteso finché
// lui e il centroboa sono gli stessi, nella stessa azione, a meno di tanti metri l'uno dall'altro e il centroboa a meno di tanti dalla porta e dal centro
// (il duello del gioco comincia a 1,8, 5 e 3,2 m: un po' di più, così non si rialza e si ridistende sul confine); nuota: assetto del gioco oltre il quale il marcatore sta nuotando e la tenuta si scioglie: da lì vale la
// prende: a che distanza (m) dal centroboa il marcatore in duello prende la posizione; svelte: quanto le gambe lavorano di più quando si sposta;
// regola di prima, finché la lotta disegnata non riparte (chi si alza dal nuoto non resta disteso: alza-video). Prima si rialzava appena
// il centroboa dava due bracciate, lui restava mezzo metro indietro o la palla arrivava a un'ala sulla linea dei 2 metri, e si ridistendeva subito dopo: cinque
// volte al minuto. onde: quante onde per giro di gambe tiene il tronco del marcatore disteso di fianco (vedi troncoLento)
export const DUELLO_VIDEO=Object.freeze({ entra:0.8, esce:0.6, gesto:0.25, lotta:[0.3,0.12], tiene:[2.1,5.5,3.6], prende:1.5, nuota:0.6, svelte:0.35, onde:1, ritmo:{ seduto:1, fianco:1, cambio:1.6, anche:1.4, salto:1.3 }, mescola:0.22,
  // verso del corpo del marcatore: gradi fra il campo e le sue gambe, visti dal centroboa. Davanti a lui le gambe vanno verso la palla (30), di fianco di fianco (90),
  // dietro restano di lato e non puntano la porta (130). cambia: di quanto deve passare dall'altra parte (seno) prima di cambiare lato; gira: rad/s; largo: quanto può scostarsi (rad)
  // dalla linea che va via dal centroboa
  // davanti: da quanto davanti al centroboa (coseno) il cambio di lato si fa con le anche invece che a nuoto; appoggia: fotogramma del cambio con le anche dal
  // quale il braccio che finirà sotto si appoggia già al centroboa (nel video gli gira attorno mentre le gambe passano)
  gambe:[30,90,130], cambia:0.22, gira:[2.6,4.2], largo:1.5, campo:0.8, davanti:0.25, appoggia:9,
  // il salto (v2.18): oltre: lo fa se il passaggio in volo arriva almeno tanto dall'altra parte (seno dell'angolo; cambia: 0,22), se no gira a nuoto;
  // traverso: rad dal verso «lontano dal centroboa» a cui stanno le gambe mentre vola, cioè quasi di traverso, con la testa verso il lato nuovo (nel video passa
  // dritto dietro al centroboa, non gli salta addosso); appoggia: fotogramma dal quale il braccio che finirà sotto si appoggia al centroboa; atterra: fotogrammi fra
  // i quali, raccogliendosi, si porta ad almeno largo[0] m dal centroboa (nel video ricade a mezzo metro da lui); largo[1]: di quanto può scostarsi al massimo
  salto:{oltre:0.3, traverso:1.2, appoggia:45, atterra:[26,38], largo:[0.22,0.43]},
  testa:[0.7,2.1], svelta:5,        // quanto la testa può girarsi dalla parte del petto (rad: di più il collo non arriva) e con che velocità
  omero:{ dietro:0.5, alto:0.35 },   // il braccio dietro la schiena: seno dell'angolo oltre il piano del petto (0,5 = 30 gradi), e quanto meno se il braccio è alzato
  collo:0.95,                       // rad: quanto il collo si piega in tutto dal verso del petto. Sdraiato di fianco il marcatore porta la testa inclinata, non dritta su un corpo orizzontale
  // le mani sull'altro: distanza del polso dall'asse del busto (m), braccio comodo (m), quanto in alto (m) e fin dove verso le spalle (parte
  // del busto: più su ci sarebbe la testa), da dove ci arrivano e da dove no, m/s, quanto dietro la schiena (seno) può andare
  // il braccio del centroboa e da dove lascia perdere
  corpo:0.225, comodo:0.36, sopra:0.12, spalla:0.72, tocca:[0.42,0.75], arriva:2.4, dietro:[0.45,0.8],
  // v2.05, la mano si ritira se il braccio non trova una strada libera: quanto entra nell'altro prima di ritirarsi (m), quanto spazio vuole per tornare (m), in quanto si
  // ritira e in quanto torna (s)
  ritira:{dentro:0.012, libero:0.05, via:0.12, torna:0.6},
  torce:420,                         // gradi al secondo con cui un avambraccio troppo girato torna entro la guida delle giunture
  scosta:[0.31,0.9], grossi:{testa:.12,busto:.145,braccio:.055,avambraccio:.042,coscia:.085,gamba:.055},      // i corpi non si compenetrano: di quanto si allarga il marcatore al massimo (m) e m/s; quanto sono grossi (m)
  // il braccio alto (Ale: «la mano va rivolta verso la palla, per intercettarla»): steso verso la palla, palmo aperto davanti a lei. su: quanto sta alto (rad; di più se la
  // palla passa alta), steso: quanto è disteso, lati: fin dove arriva dalla parte del petto (rad dalla testa; v2.65: da 0,35 a 1,6, se no il braccio passava davanti al viso e la spalla si accartocciava),
  // alza: con la palla più dalla parte della testa il braccio sale invece di chiudersi (rad per rad), polso: quanto si piega indietro la mano, largo: appena di lato, per non coprirsi il viso (rad), testa: quanto passa lontano dalla testa del centroboa (m),
  // svelto: rad/s
  mira:{su:[.5,1.15],steso:.93,lati:[1.6,2.95],alza:.7,omero:.85,polso:.95,largo:.16,testa:.3,svelto:7,entra:.25,dal:{cambio:46,anche:39,salto:47}},
  viso:0.1,                         // m: l'osso della testa (la base del cranio) del marcatore non sta mai più in basso: bocca e mento restano fuori dall'acqua
  sotto:-0.13, presto:0.25 });     // m: caviglie e ginocchia restano sotto il pelo dell'acqua; presto: con quanta posa (0-1) il limite vale già per intero
const {CLIP,campiona,indice,SPECCHIO}=leggiClip(dati), D=DUELLO_VIDEO, G=Math.PI/180;
const CAMBI={cambio:true,anche:true,salto:true};      // i tre modi di cambiare lato: a nuoto, con le anche e con il salto. Si fanno una volta, dall'inizio alla fine
// quanta parte del giro attorno alla testa è fatta al fotogramma f del cambio con le anche (0-1) o con il salto (0-1: le gambe vanno di traverso; 1-2: girano al lato nuovo)
const giroClip=(nome,f)=>{const g=CLIP[nome].giro,i=clamp(Math.floor(f),0,g.length-2),u=clamp(f-i,0,1);return (g[i]+(g[i+1]-g[i])*u)/1000;};
export const CLIP_DUELLO=Object.freeze(Object.fromEntries(dati.clips.map(c=>[c.nome,c.frames])));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);},verso=(v,meta,passo)=>v+clamp(meta-v,-passo,passo),angolo=a=>Math.atan2(Math.sin(a),Math.cos(a));
const TESTA=indice('head'),COLLO=indice('neck_01'),PETTO=indice('spine_03'),SU=new THREE.Vector3(0,1,0),GIU=new THREE.Vector3(0,-1,0),BRACCIO=/^(clavicle|upperarm|lowerarm|hand)_/;
const qa=new THREE.Quaternion(),qp=new THREE.Quaternion(),qb=new THREE.Quaternion(),qt=new THREE.Quaternion(),qf=new THREE.Quaternion(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),e=new THREE.Vector3(),prima=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),w=new THREE.Vector3(),z=new THREE.Vector3(),polsi=[new THREE.Vector3(),new THREE.Vector3()];

// IL TRONCO DEL MARCATORE DISTESO DI FIANCO (v2.06). Nel giro di gambe letto dal video (15 fotogrammi, 0,55 s) il petto ha uno scatto di 13 gradi in giù e ritorno in
// tre fotogrammi, 0,12 s: un tronco in acqua non lo fa, è la lettura del video. Ripetuto a ogni giro mandava la testa su e giù di 10 cm quasi sette volte al
// secondo, mentre le spalle del video salgono e scendono di 4 cm una volta sola. Bacino, schiena, clavicole e collo seguono la media del giro più le prime «onde»
// (una: su e giù una volta per spinta di gambe); braccia e gambe restano quelle del video, fotogramma per fotogramma.
const TRONCO=['pelvis','spine_01','spine_02','spine_03','clavicle_l','clavicle_r','neck_01'].map(indice),POSTO=new Map(TRONCO.map((k,i)=>[k,i]));
const ONDE=(()=>{
  const n=CLIP.fianco.frames,pose=dati.ossa.map(()=>new THREE.Quaternion()),orma=new Float32Array(6),K=TRONCO.map(()=>new Float32Array(4+8*D.onde)),primo=[];
  for(let f=0;f<n;f++){
    campiona('fianco',f,pose,orma,false,true);
    TRONCO.forEach((k,i)=>{const q=pose[k],x=[q.x,q.y,q.z,q.w];if(!f)primo[i]=x;const sg=(x[0]*primo[i][0]+x[1]*primo[i][1]+x[2]*primo[i][2]+x[3]*primo[i][3]<0?-1:1)/n;      // q e -q sono la stessa rotazione
      for(let c=0;c<4;c++){K[i][c]+=sg*x[c];for(let h=1;h<=D.onde;h++){const an=2*Math.PI*h*f/n;K[i][8*h-4+c]+=2*sg*x[c]*Math.cos(an);K[i][8*h+c]+=2*sg*x[c]*Math.sin(an);}}});
  }
  return K;
})();
function troncoLento(s){
  for(const k of TRONCO){
    const K=ONDE[POSTO.get(s.specchio?SPECCHIO[k]:k)],q=s.pose[k];let x=K[0],y=K[1],z=K[2],w=K[3];
    for(let h=1;h<=D.onde;h++){const an=2*Math.PI*h*s.f/CLIP.fianco.frames,co=Math.cos(an),si=Math.sin(an),o=8*h-4;x+=K[o]*co+K[o+4]*si;y+=K[o+1]*co+K[o+5]*si;z+=K[o+2]*co+K[o+6]*si;w+=K[o+3]*co+K[o+7]*si;}
    q.set(x,y,z,w).normalize();if(s.specchio)q.set(-q.x,-q.y,q.z,q.w);      // dall'altro lato come in clip-video.js
  }
}
export function preparaDuello(R,C){
  const nodi=nodiClip(dati,R,C);for(const nodo of nodi)if(/^hand_/.test(nodo.nome)){const l=nodo.nome.at(-1);nodo.avam=indice('lowerarm_'+l);nodo.lato=l==='l'?0:1;}
  const q=()=>nodi.map(()=>new THREE.Quaternion());
  return {nodi,pose:q(),altra:q(),da:q(),gioco:q(),strada:nodi.map(()=>new THREE.Quaternion(0,0,0,0)),orma:new Float32Array(6),orma2:new Float32Array(6),altezza:0,altoDa:0,
    chi:null,stato:null,ruolo:null,specchio:false,f:0,mix:1,peso:0,giro:0,via:0,arrivo:null,testa:0,mani:[0,0],mira:0,versoMira:0,altoMira:0,scosta:0,gomito:0,ritira:0,sciolto:false,aperto:[0,0],giroAv:[0,0],torce:[0,0],tocca:new THREE.Vector3(),mano:'S',alto:'D'};
}
// il giro di gambe riparte dal punto più simile a dove sono
function faseVicina(s,nome,specchio){
  let meglio=0,punti=-Infinity;
  for(let f=0;f<CLIP[nome].frames;f++){campiona(nome,f,s.altra,s.orma2,specchio,true);let v=0;for(const n of s.nodi)if(n.gamba)v+=Math.abs(s.altra[n.index].dot(s.pose[n.index]));if(v>punti){punti=v;meglio=f;}}
  return meglio;
}
function passa(s,stato,specchio){
  if(s.peso>0&&s.stato){for(let i=0;i<s.pose.length;i++)s.da[i].copy(s.pose[i]);s.altoDa=s.altezza;s.mix=0;s.f=CAMBI[stato]?0:faseVicina(s,stato,specchio);}
  else{s.mix=1;s.f=0;}
  s.stato=stato;s.specchio=specchio;
}
// Da che parte sta il marcatore attorno al centroboa, rispetto al campo e alla palla: rad, 0 davanti, π dietro, positivo da un lato.
function attorno(boa,def,px=ball.x,pz=ball.z){
  const bx=px-boa.x,bz=pz-boa.z,l=Math.hypot(bx,bz)||1,rx=bx/l+D.campo*(boa.team?.dir?-boa.team.dir:0),rz=bz/l,campo=Math.atan2(rz,rx),lui=Math.atan2(def.z-boa.z,def.x-boa.x);
  return {campo,lui,dove:angolo(lui-campo)};
}
const gambe=x=>{const [da,di,a1]=D.gambe,q=clamp(x/G,0,180);return (q<90?da+(di-da)*q/90:di+(a1-di)*(q-90)/90)*G;};      // x: rad dal davanti, dalla sua parte
// quanto sopra il limite sta la gamba: gira tutta la gamba dall'anca finché caviglia e ginocchio sono sotto
function sottoAcqua(O,l,peso){
  const coscia=O['coscia'+l],tibia=O['gamba'+l],piede=O['piede'+l];
  for(const fine of [tibia,piede]){
    coscia.getWorldPosition(a);fine.getWorldPosition(b);const alto=b.y-D.sotto*VIS;if(alto<=0)continue;
    b.sub(a);const lung=b.length(),da=Math.asin(clamp(b.y/lung,-1,1)),meta=Math.asin(clamp((b.y-alto)/lung,-1,1));c.crossVectors(b,SU);if(c.lengthSq()<1e-8)continue;
    qf.setFromAxisAngle(c.normalize(),(meta-da)*peso);coscia.getWorldQuaternion(qa).premultiply(qf);coscia.parent.getWorldQuaternion(qp).invert();coscia.quaternion.copy(qp.multiply(qa)).normalize();coscia.updateWorldMatrix(false,true);
  }
}
// J: le giunture disegnate (Jv), aggiornate dal modello. Dopo tutti gli altri movimenti del corpo.
export function applicaDuello(R,p,J,dt,{gesto=false}={}){
  const C=R.corpo,s=C?.duello;if(!s||p.isGK)return false;
  const chi=p.uid+'|'+p.num;if(s.chi!==chi){s.chi=chi;s.peso=0;s.stato=null;s.scosta=0;s.ritira=0;s.sciolto=false;s.tocca.set(0,0,0);}
  // v2.06: il marcatore già disteso resta disteso finché sono gli stessi due nella stessa azione, vicini (D.tiene), il centroboa non si è girato e lui non ha
  // nuotato, non è stato fermato dal fischio e la sua squadra non è in inferiorità: la lotta disegnata che si spegne per un attimo (lotta-vista.js) o il duello
  // del gioco che si ferma perché la palla è a un'ala vicino alla linea di porta (lotta.js) non bastano più a farlo rialzare
  const B=fight.boa,w=p.lottaVivaW||0;if((p.oriz||0)>=D.nuota)s.sciolto=true;else if(s.peso===0||w>D.lotta[0])s.sciolto=false;
  const regge=s.peso>0&&s.ruolo==='def'&&!!B&&fight.def===p&&game.state==='play'&&!game.penalty&&game.possTeam===B.team&&fight.possT===game.possT&&
    !B.girata&&!(B.turnedUntil>game.time)&&!B.excluded&&!B.uscendo&&!(game.time<p.stunUntil)&&!p.team.players.some(q=>q.excluded)&&!s.sciolto&&
    Math.hypot(B.x-p.x,B.z-p.z)<D.tiene[0]&&Math.abs(goalX(B.team)-B.x)<D.tiene[1]&&Math.abs(B.z)<D.tiene[2];
  // v2.65 (Ale, 29/12: «una gamba sempre dritta anche quando si muove»): il marcatore prende la posizione appena è in duello, anche se il centroboa si sta spostando a
  // nuoto e la lotta disegnata non è ancora cominciata: prima restava mezzo disteso con le gambe quasi ferme
  const comincia=p.lottaRuolo==='def'&&fight.active&&fight.def===p&&!!B&&(p.oriz||0)<D.nuota&&fight.stato!=='girata'&&fight.stato!=='fronte'&&!B.girata&&!B.uscendo&&game.state==='play'&&Math.hypot(B.x-p.x,B.z-p.z)<D.prende;
  const o=p.lottaCon||(regge||comincia?B:null),vivo=!!o&&!gesto&&!p.excluded&&(w>D.lotta[s.peso>0?1:0]||regge||comincia);
  if(!vivo&&s.peso===0){s.stato=null;return false;}
  if(vivo){
    const ruolo=p.lottaRuolo;
    if(s.ruolo!==ruolo||!s.stato){if(s.ruolo!==ruolo)s.peso=0;s.ruolo=ruolo;s.stato=null;}
    if(ruolo==='def'){
      const A=attorno(o,p);
      if(!s.stato){s.lato=A.dove<0?-1:1;passa(s,'fianco',s.lato<0);s.giro=null;}
      else if(s.stato==='fianco'&&s.mix===1&&Math.sin(A.dove)*s.lato<-D.cambia){
        // davanti al centroboa passa con le anche. Da dietro (Ale, 27/12: «serve quando il difensore in pressing finisce dietro all'attaccante e quindi prova ad
        // anticiparlo con quel movimento») salta, se un passaggio in volo porta la palla dall'altra parte e bisogna fare presto; se no gira a nuoto
        const davanti=Math.cos(A.dove)>D.davanti,salta=!davanti&&ball.state==='flight'&&ball.kind==='pass'&&Number.isFinite(ball.tx)&&Math.sin(attorno(o,p,ball.tx,ball.tz).dove)*s.lato<-D.salto.oltre;
        s.lato=-s.lato;s.via0=s.via;s.arrivo=null;passa(s,davanti?'anche':salta?'salto':'cambio',s.lato<0);}
      // verso delle gambe, contato da «lontano dal centroboa»: così il corpo gira sempre al largo e non gli passa mai sopra
      const via=angolo(A.campo+s.lato*gambe(A.dove*s.lato<-Math.PI/2?Math.PI:A.dove*s.lato)-A.lui),meta=clamp(via,-D.largo,D.largo),gira=D.gira[CAMBI[s.stato]?1:0]*dt;
      // v2.33: nel passaggio con le anche e nel salto anche il punto d'arrivo si sposta per gradi: se un passaggio lo portava dall'altra parte a metà del
      // movimento, il corpo girava di 40 gradi in un fotogramma
      const arrivo=s.arrivo=s.arrivo==null?meta:s.arrivo+clamp(meta-s.arrivo,-gira,gira);
      if(s.giro===null||s.peso===0)s.via=meta;
      else if(s.stato==='anche')s.via=s.via0+(arrivo-s.via0)*giroClip('anche',s.f);      // le gambe girano attorno alla testa con il tempo del video
      else if(s.stato==='salto'){const g=giroClip('salto',s.f),tr=s.lato*D.salto.traverso;s.via=g<1?s.via0+(tr-s.via0)*g:tr+(arrivo-tr)*(g-1);}      // di traverso mentre vola, poi le gambe girano al lato nuovo
      else s.via+=clamp((meta-s.via)*(1-Math.exp(-dt*7)),-gira,gira);
      s.giro=angolo(A.lui+s.via+Math.PI);      // verso della testa, nel mondo (x,z)
    }else{
      const lato=-(o.x-p.x)*p.fz+(o.z-p.z)*p.fx,sp=s.stato&&Math.abs(lato)<.25?s.specchio:lato<0;      // nel video il marcatore è alla sua destra
      if(!s.stato||s.specchio!==sp&&s.mix===1)passa(s,'seduto',sp);
      s.giro=Math.atan2(p.fz,p.fx);
    }
  }
  s.peso=verso(s.peso,vivo?1:0,dt/(vivo?D.entra:gesto?D.gesto:D.esce));
  if(s.peso===0){s.stato=null;for(const q of s.strada)q.set(0,0,0,0);return false;}
  const peso=ease(s.peso),def=s.ruolo==='def',n=CLIP[s.stato].frames;
  s.f+=dt*dati.fps*D.ritmo[s.stato]*(s.stato==='fianco'?1+D.svelte*clamp(Math.hypot(p.vx,p.vz)/1.2,0,1):1);      // v2.65: più si sposta, più le gambe lavorano
  if(CAMBI[s.stato]){if(s.f>=n-1&&vivo)passa(s,'fianco',s.specchio);}else s.f%=n;
  campiona(s.stato,s.f,s.pose,s.orma,s.specchio,!CAMBI[s.stato]);if(s.stato==='fianco')troncoLento(s);
  s.altezza=s.orma[1];      // quanto stanno sotto il pelo dell'acqua le spalle: da un movimento all'altro passa piano come le giunture, se no il corpo saltava su e giù di 18 cm in un fotogramma
  if(s.mix<1){s.mix=Math.min(1,s.mix+dt/D.mescola);mescola(s,s.da,1-ease(s.mix));s.altezza+=(s.altoDa-s.altezza)*(1-ease(s.mix));}
  const O=C.ossa;R.g.updateWorldMatrix(true,true);
  O.testa.getWorldQuaternion(qt);O.manoD.getWorldPosition(polsi[0]);O.manoS.getWorldPosition(polsi[1]);
  O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);prima.copy(a).add(b).multiplyScalar(.5);
  // quanto ogni braccio è del video: il marcatore tutti e due; al centroboa resta del gioco quello con la palla e quello che la chiede
  const M=p.lottaMani||{R:0,L:0},palla=ball.holder===p||(ball.state==='flight'&&ball.target===p)?(p.mano==='S'?1:0):-1,suo=s.specchio?1:0;
  for(const i of [0,1])s.mani[i]=verso(s.mani[i],p.spintaCentroVista?0:def?1:i===palla?0:i===suo?1:1-clamp(M[i?'L':'R']||0,0,1),dt/.2);
  qb.setFromAxisAngle(SU,-s.giro);
  for(const nodo of s.nodi)nodo.osso.getWorldQuaternion(s.gioco[nodo.index]);
  for(const nodo of s.nodi){
    if(nodo.index===TESTA||!def&&nodo.nome==='neck_01')continue;
    const k=BRACCIO.test(nodo.nome)?peso*ease(s.mani[nodo.nome.endsWith('_r')?0:1]):peso;
    if(nodo.avam>=0){
      const av=s.nodi[nodo.avam];qa.copy(s.pose[nodo.avam]).multiply(av.riposo).invert().multiply(qf.copy(s.pose[nodo.index]).multiply(nodo.riposo));
      nodo.osso.quaternion.copy(aMeta(s.strada[nodo.index],nodo.osso.quaternion,qa,k)).normalize();continue;
    }
    qa.copy(qb).multiply(s.pose[nodo.index]).multiply(nodo.riposo);nodo.osso.parent.getWorldQuaternion(qp).invert();
    nodo.osso.quaternion.copy(qp).multiply(aMeta(s.strada[nodo.index],s.gioco[nodo.index],qa,k)).normalize();
  }
  // la testa resta dritta: il centroboa guarda dove guardava, il marcatore la palla fin dove il collo arriva
  if(def){
    const nt=s.nodi[TESTA];a.set(1,0,0).applyQuaternion(qa.copy(qt).multiply(qf.copy(nt.riposo).invert()));let g=angolo(Math.atan2(a.z,a.x)-s.giro)*(s.specchio?-1:1);if(g<-1.75)g+=2*Math.PI;
    if(CAMBI[s.stato]){a.set(1,0,0).applyQuaternion(s.pose[TESTA]);g=Math.atan2(a.z,a.x);}else g=clamp(g,...D.testa)*(s.specchio?-1:1);s.testa=vivo&&s.peso>=1?s.testa+clamp(angolo(g-s.testa),-D.svelta*dt,D.svelta*dt):g;
    qt.slerp(qa.setFromAxisAngle(SU,-s.giro-s.testa).multiply(nt.riposo),peso);
    // il collo: dal petto alla testa non più di D.collo in tutto, metà alla base del collo e metà alla testa (Ale, 26/12: niente giunture ad angoli estremi)
    const pe=s.nodi[PETTO],nc=s.nodi[COLLO];pe.osso.getWorldQuaternion(qp).multiply(qf.copy(pe.riposo).invert());qa.copy(qp).multiply(nt.riposo);      // qa: la testa se il collo fosse dritto
    const ang=2*Math.acos(Math.min(1,Math.abs(qa.dot(qt))));if(ang>D.collo)qt.copy(qf.copy(qa).slerp(qt,D.collo/ang));
    qf.copy(qp).multiply(nc.riposo);qb.copy(qa).invert().premultiply(qt);qa.set(0,0,0,1).slerp(qb,.5).multiply(qf);      // la base del collo fa metà della piega
    nc.osso.getWorldQuaternion(qf).slerp(qa,peso);nc.osso.parent.getWorldQuaternion(qp).invert();nc.osso.quaternion.copy(qp.multiply(qf)).normalize();nc.osso.updateWorldMatrix(false,true);
  }
  O.testa.parent.getWorldQuaternion(qp).invert();O.testa.quaternion.copy(qp.multiply(qt)).normalize();
  // le spalle: il centroboa dov'erano, il marcatore sopra al suo punto di gioco e alla quota del video
  R.g.updateWorldMatrix(true,true);O.bracD.getWorldPosition(a);O.bracS.getWorldPosition(b);a.add(b).multiplyScalar(.5);
  // chi viene spinto via cede di spalla e va giù (lotta-vista.js): la quota del filmato scende con lui, se no la spinta non si vedeva
  if(def){R.g.getWorldPosition(b);b.y=(s.altezza+(p.spintaCentroVista?.quota||0))*VIS;const fuori=s.giro+Math.PI-s.via;b.x+=Math.cos(fuori)*s.scosta;b.z+=Math.sin(fuori)*s.scosta;prima.lerp(b,peso);}
  const padre=O.bacino.parent;padre.worldToLocal(a);padre.worldToLocal(prima);O.bacino.position.add(prima.sub(a));R.g.updateWorldMatrix(true,true);
  // v2.65 (Ale, 29/12: «sta sdraiato con la faccia in acqua»): la testa del marcatore non scende mai sotto D.viso, in nessuno dei movimenti; se scende, sale tutto il corpo
  if(def){const manca=D.viso*VIS+Math.min(0,p.spintaCentroVista?.quota||0)*VIS-O.testa.getWorldPosition(b).y;s.su=manca>0?manca:0;if(s.su>0){O.bacino.getWorldPosition(a);a.y+=s.su*peso;O.bacino.position.copy(padre.worldToLocal(a));R.g.updateWorldMatrix(true,true);}}
  // v2.65: il limite vale quasi da subito mentre la posa entra o esce. Con il peso della posa, a metà strada fra il nuoto e il fianco la gamba dietro arrivava a pelo d'acqua
  const sotto=ease(clamp(s.peso/D.presto,0,1));sottoAcqua(O,'D',sotto);sottoAcqua(O,'S',sotto);
  O.puntaD?.quaternion.slerp(C.riposo.puntaD,peso);O.puntaS?.quaternion.slerp(C.riposo.puntaS,peso);
  R.g.updateWorldMatrix(true,true);
  if(!def)for(const i of [0,1]){      // le mani che restano del gioco tornano dov'erano: la spalla si è mossa con il busto
    const k=1-ease(s.mani[i])*peso,sf=i?'S':'D';if(k<.01)continue;O['mano'+sf].getWorldPosition(a);if(a.distanceToSquared(polsi[i])<1e-6)continue;portaPolso(O,sf,a.lerp(polsi[i],k));
  }
  const Q=vivo?o?.mesh?.corpo?.ossa:null;
  if(def){scostati(s,O,Q,dt);tieni(s,O,Q&&(s.stato==='fianco'||s.stato==='anche'&&s.f>=D.appoggia||s.stato==='salto'&&s.f>=D.salto.appoggia)?s.specchio?'D':'S':null,Q,dt,peso,true);miraPalla(s,C,Q,dt,peso,vivo);spalle(O,peso);avambracci(s,O,dt,peso);}
  else{tieni(s,O,Q&&suo!==palla&&!p.spintaCentroVista?s.specchio?'S':'D':null,Q,dt,peso*ease(s.mani[suo]),false);for(const i of [0,1])if(i!==palla)apri(s,O,i,Q,dt,peso);}
  R.g.updateWorldMatrix(true,true);aggiornaGiunture(R,C,J);
  return true;
}
// Le spalle del marcatore, dopo tutto il resto: il braccio non va dietro la schiena più di quanto arriva una persona, meno ancora se è alzato (Ale, 26/12: il braccio
// sembrava staccato dal corpo). Si riporta in avanti fino al limite girando solo la spalla: gomito e mano lo seguono.
function spalle(O,peso){
  O.bracD.getWorldPosition(u);O.bracS.getWorldPosition(v);w.subVectors(u,v).normalize();e.addVectors(u,v).multiplyScalar(.5).sub(O.bacino.getWorldPosition(z)).normalize();z.crossVectors(e,w).normalize();      // e: verso la testa, z: avanti del petto
  for(const sf of 'DS'){
    const brac=O['brac'+sf];brac.getWorldPosition(a);O['avam'+sf].getWorldPosition(b).sub(a).normalize();const troppo=-b.dot(z)-(D.omero.dietro-D.omero.alto*Math.max(0,b.dot(e)));if(troppo<=0)continue;
    giraMondo(brac,qf.setFromUnitVectors(b,c.copy(b).addScaledVector(z,troppo*peso).normalize()));
  }
}
// v2.65: gli avambracci del marcatore non girano su se stessi più di quanto arriva una persona (GIUNTURE.avambraccio). Il giro si segue da un fotogramma all'altro, così a mezzo
// giro non cambia verso di colpo; a gomito quasi disteso, dove non si misura, la correzione sfuma. La mano resta dov'è.
const arr=v=>[v.x,v.y,v.z];
function avambracci(s,O,dt,peso){
  for(const [i,sf] of ['D','S'].entries()){
    const avam=O['avam'+sf],mano=O['mano'+sf],S0=arr(O['brac'+sf].getWorldPosition(u)),E0=arr(avam.getWorldPosition(v)),H0=arr(mano.getWorldPosition(w));mano.getWorldQuaternion(qa);
    const m=misuraAvambraccio(sf,S0,E0,H0,[qa.x,qa.y,qa.z,qa.w]),max=GIUNTURE.avambraccio.gira-4;let g=m.gira;if(s.giroAv[i]-g>180)g+=360;else if(g-s.giroAv[i]>180)g-=360;if(Math.abs(g)>270)g=m.gira;s.giroAv[i]=g;
    const meta=(g-clamp(g,-max,max))*clamp((m.gomito-16)/9,0,1);s.torce[i]=s.peso<1?meta:verso(s.torce[i],meta,D.torce*dt);if(Math.abs(s.torce[i])<.05)continue;
    giraMondo(avam,qa.setFromAxisAngle(w.sub(v).normalize(),-s.torce[i]*G*peso*(sf==='D'?-1:1)));
  }
}
// Il braccio alto sulla linea del passaggio: punta la palla con il palmo verso di lei, gomito sotto la linea fra spalla e mano. Nel cambio di lato torna su alla fine.
function miraPalla(s,C,Q,dt,peso,vivo){
  if(s.mira===0)s.alto=s.specchio?'S':'D';      // il braccio che era alto finisce di scendere prima che l'altro salga
  const M=D.mira,O=C.ossa,sf=s.alto,brac=O['brac'+sf],avam=O['avam'+sf],mano=O['mano'+sf],presa=C.prese?.[sf],suo=sf===(s.specchio?'S':'D');
  s.mira=verso(s.mira,vivo&&suo&&(s.stato==='fianco'||CAMBI[s.stato]&&s.f>M.dal[s.stato])?1:0,dt/M.entra);if(s.mira===0||!presa)return;
  const k=ease(s.mira)*peso,seg=sf==='S'?-1:1;brac.getWorldPosition(a);b.set(ball.x,Math.max(0,ball.y)*VIS,ball.z).sub(a);const piano=Math.hypot(b.x,b.z);
  let g=angolo(Math.atan2(b.z,b.x)-s.giro)*seg;if(g<-1.75)g+=2*Math.PI;const stretto=Math.max(0,M.lati[0]-g-M.largo);g=clamp(g+M.largo,...M.lati);
  if(Q){Q.testa.getWorldPosition(e).sub(a);const lontano=Math.hypot(e.x,e.z);if(lontano<1)g=clamp(Math.max(g,angolo(Math.atan2(e.z,e.x)-s.giro)*seg+Math.atan2(M.testa,lontano)),...M.lati);}      // non attraverso la testa del centroboa
  const su=clamp(Math.atan2(b.y,piano||1e-3)+stretto*M.alza,...M.su);
  if(s.mira<.2){s.versoMira=g;s.altoMira=su;}else{s.versoMira=verso(s.versoMira,g,M.svelto*dt);s.altoMira=verso(s.altoMira,su,M.svelto*dt);}
  const an=s.giro+s.versoMira*seg;c.set(Math.cos(an)*Math.cos(s.altoMira),Math.sin(s.altoMira),Math.sin(an)*Math.cos(s.altoMira));
  qf.copy(brac.quaternion);qt.copy(avam.quaternion);qb.copy(mano.quaternion);
  avam.getWorldPosition(b);mano.getWorldPosition(e);const lung=b.distanceTo(a)+e.distanceTo(b);
  portaPolso(O,sf,e.copy(a).addScaledVector(c,lung*M.steso));
  gomitoVerso(brac,avam,mano,GIU);svolgi(brac,avam,mano,C.riposo['brac'+sf],M.omero);
  // palmo verso la palla: prima gira l'avambraccio, poi il polso si piega indietro fin dove arriva
  const palmo=v=>v.copy(C.normaliPrese[sf]).applyQuaternion(presa.getWorldQuaternion(qa));
  polsi[0].set(ball.x,Math.max(0,ball.y)*VIS,ball.z);avam.getWorldPosition(b);mano.getWorldPosition(e);polsi[0].sub(e).normalize();e.sub(b).normalize();
  palmo(polsi[1]);polsi[1].addScaledVector(e,-polsi[1].dot(e)).normalize();b.copy(polsi[0]).addScaledVector(e,-polsi[0].dot(e));
  if(b.lengthSq()<.02)b.copy(SU).multiplyScalar(-1).addScaledVector(e,e.y);b.normalize();
  giraMondo(avam,qa.setFromAxisAngle(e,Math.atan2(prima.crossVectors(polsi[1],b).dot(e),polsi[1].dot(b))));
  palmo(polsi[1]);const ang=Math.min(polsi[1].angleTo(polsi[0]),M.polso);prima.crossVectors(polsi[1],polsi[0]);if(prima.lengthSq()>1e-6)giraMondo(mano,qa.setFromAxisAngle(prima.normalize(),ang));
  if(k<1){brac.quaternion.copy(qf.slerp(brac.quaternion,k));avam.quaternion.copy(qt.slerp(avam.quaternion,k));mano.quaternion.copy(qb.slerp(mano.quaternion,k));brac.updateWorldMatrix(false,true);}
}
// Porta il gomito dalla parte indicata (mondo) girando il braccio attorno alla linea fra spalla e mano: la mano non si muove.
function gomitoVerso(brac,avam,mano,dir){
  brac.getWorldPosition(u);mano.getWorldPosition(v).sub(u).normalize();avam.getWorldPosition(w).sub(u);w.addScaledVector(v,-w.dot(v));u.copy(dir).addScaledVector(v,-dir.dot(v));
  if(w.lengthSq()<1e-6||u.lengthSq()<1e-4)return;w.normalize();u.normalize();giraMondo(brac,qa.setFromAxisAngle(v,Math.atan2(z.crossVectors(w,u).dot(v),w.dot(u))));
}
// v2.65: con il gomito dritto in giù il braccio alto era girato su se stesso di quasi 100 gradi e la pelle della spalla si accartocciava. Oltre «max» il gomito esce di lato
// (resta sotto la linea fra spalla e mano) e la mano non si muove.
function svolgi(brac,avam,mano,riposo,max){
  qa.copy(riposo).invert().multiply(brac.quaternion);v.copy(avam.position).normalize();const t=angolo(2*Math.atan2(qa.x*v.x+qa.y*v.y+qa.z*v.z,qa.w)),troppo=t-clamp(t,-max,max);if(!troppo)return;
  brac.getWorldPosition(u);mano.getWorldPosition(v).sub(u).normalize();giraMondo(brac,qa.setFromAxisAngle(v,-troppo));
}
// Una mano sull'altro, senza entrarci: il marcatore tiene quella di sotto sul busto del centroboa, il centroboa la sua sulla spalla bassa del marcatore. Mentre si cambia lato
// (quale: null) le mani sono della bracciata; passando con le anche, quella che finirà sotto si appoggia a lui già durante il passaggio.
function tieni(s,O,quale,Q,dt,peso,sulBusto){
  if(quale&&s.mano!==quale&&s.tocca.lengthSq()<1e-5)s.mano=quale;
  const brac=O['brac'+s.mano],avam=O['avam'+s.mano],mano=O['mano'+s.mano];c.set(0,0,0);mano.getWorldPosition(b);
  if(quale&&s.mano===quale){
    // il punto del busto dell'altro a braccio comodo (né tutto piegato né teso), poi la superficie dalla parte della spalla che arriva
    Q.bacino.getWorldPosition(a);e.addVectors(Q.bracD.getWorldPosition(polsi[0]),Q.bracS.getWorldPosition(polsi[1])).multiplyScalar(.5).sub(a);const lung=e.length()||1;e.divideScalar(lung);
    brac.getWorldPosition(c).sub(a);const lungo=c.dot(e),fuori=Math.max(0,c.lengthSq()-lungo*lungo),comodo=D.comodo+D.corpo;
    a.addScaledVector(e,clamp(lungo-Math.sqrt(Math.max(0,comodo*comodo-fuori)),.15*lung,(sulBusto?.9:D.spalla)*lung));
    // (di lato al busto, mai dentro; il centroboa appoggia la sua in alto, verso il pelo dell'acqua, e i due bracci non si incrociano)
    const alto=c.copy(e).negate();brac.getWorldPosition(e).sub(a);const quanto=e.length();if(!sulBusto)e.y+=D.sopra;e.addScaledVector(alto,-e.dot(alto)*.8).normalize();c.copy(a).addScaledVector(e,D.corpo).sub(b);
    // da dove arriva: non più lontano del braccio e non con il braccio dietro la schiena (v2.65: anche il marcatore)
    let k=1-ease((quanto-D.corpo-D.tocca[0])/(D.tocca[1]-D.tocca[0]));
    {O.bracD.getWorldPosition(u);O.bracS.getWorldPosition(v);w.subVectors(u,v).normalize();z.addVectors(u,v).multiplyScalar(.5).sub(O.bacino.getWorldPosition(v)).normalize();z.cross(w).normalize();      // z: avanti del petto
      brac.getWorldPosition(u);k*=1-ease((-v.copy(c).add(b).sub(u).normalize().dot(z)-D.dietro[0])/(D.dietro[1]-D.dietro[0]));}
    c.multiplyScalar(k*(1-ease(s.ritira)));
  }
  c.multiplyScalar(peso).sub(s.tocca);const passo=D.arriva*dt;if(c.length()>passo)c.setLength(passo);s.tocca.add(c);
  if(s.tocca.lengthSq()<1e-6)return;
  portaPolso(O,s.mano,b.add(s.tocca));O.bracD.getWorldPosition(e);O.bracS.getWorldPosition(a);e.sub(a).multiplyScalar(s.mano==='D'?.6:-.6);e.y-=.4;qf.copy(brac.quaternion);
  gomitoVerso(brac,avam,mano,e);
  if(Q){      // il gomito gira attorno alla linea fra spalla e mano fin dove il braccio non entra nell'altro
    pezzi(Q,suoi);brac.getWorldPosition(braccio.a);mano.getWorldPosition(avambraccio.b);avam.getWorldPosition(polsi[0]);z.subVectors(avambraccio.b,braccio.a).normalize();let meglio=Infinity,meta=0,dentro=0,spazio=0;
    for(const g of GOMITI){
      braccio.b.copy(polsi[0]).sub(braccio.a).applyAxisAngle(z,g).add(braccio.a);avambraccio.a.copy(braccio.b);let costo=Math.abs(g)*.012+Math.abs(g-s.gomito)*.006,entra=0,largo=Infinity;
      for(const n of suoi){const su=distanza(braccio,n)-braccio.r-n.r,giu=distanza(avambraccio,n)-avambraccio.r-n.r;entra+=Math.max(0,-su)+Math.max(0,-giu);largo=Math.min(largo,su,giu);}
      costo+=entra;if(costo<meglio){meglio=costo;meta=g;dentro=entra;spazio=largo;}
    }
    s.gomito=verso(s.gomito,meta,D.svelta*dt);
    // v2.05: se nemmeno girando il gomito il braccio resta fuori dall'altro (le braccia dei due che si incrociano), la mano si ritira verso la posa del filmato e
    // torna sull'altro quando c'è spazio; in mezzo resta dov'è, così non va avanti e indietro
    const T=D.ritira;s.ritira=dentro>T.dentro?Math.min(1,s.ritira+dt/T.via):spazio>T.libero?Math.max(0,s.ritira-dt/T.torna):s.ritira;
  }
  brac.getWorldPosition(a);mano.getWorldPosition(b).sub(a).normalize();giraMondo(brac,qa.setFromAxisAngle(b,s.gomito));
  brac.quaternion.copy(qf.slerp(brac.quaternion,clamp(s.tocca.length()/.1,0,1)*peso));brac.updateWorldMatrix(false,true);
}
const GOMITI=[-1.75,-1.4,-1.05,-.7,-.35,0,.35,.7,1.05,1.4,1.75];
// Le braccia del centroboa che non stanno sul marcatore si aprono di lato finché non gli entrano dentro.
function apri(s,O,i,Q,dt,peso){
  const sf=i?'S':'D',brac=O['brac'+sf],avam=O['avam'+sf],mano=O['mano'+sf],segno=i?1:-1;let meta=0;
  if(Q&&(s.ritira>0||!(s.mano===sf&&s.tocca.lengthSq()>4e-4))){      // v2.06: anche mentre la mano appoggiata si ritira, non solo quando è tornata
    pezzi(Q,suoi);brac.getWorldPosition(braccio.a);avam.getWorldPosition(polsi[0]).sub(braccio.a);mano.getWorldPosition(polsi[1]).sub(braccio.a);let meglio=Infinity;
    for(const g of APERTE){
      braccio.b.copy(polsi[0]).applyAxisAngle(SU,segno*g).add(braccio.a);avambraccio.a.copy(braccio.b);avambraccio.b.copy(polsi[1]).applyAxisAngle(SU,segno*g).add(braccio.a);let costo=Math.abs(g-s.aperto[i])*.01+g*.01;
      for(const n of suoi)costo+=Math.max(0,braccio.r+n.r-distanza(braccio,n))+Math.max(0,avambraccio.r+n.r-distanza(avambraccio,n));
      if(costo<meglio){meglio=costo;meta=g;}
    }
  }
  s.aperto[i]=verso(s.aperto[i],meta,D.svelta*dt);if(s.aperto[i]>0)giraMondo(brac,qa.setFromAxisAngle(SU,segno*s.aperto[i]*peso));
}
const APERTE=[0,.25,.5,.75,1,1.25,1.5];
// Il marcatore si allarga quel tanto che basta perché testa, busto e braccia dei due non si compenetrino.
function scostati(s,O,Q,dt){
  let troppo=0;
  if(Q){pezzi(O,mio);pezzi(Q,corpoSuo);for(const m of mio)for(const n of corpoSuo)troppo=Math.max(troppo,m.r+n.r-distanza(m,n));}
  // nel salto ricade in piedi accanto al centroboa, che sta seduto a gambe larghe: lì contano anche le gambe dei due, e si tiene largo già mentre si raccoglie
  const salto=s.stato==='salto',L=D.salto;
  if(Q&&salto){gambePezzi(O,gambeMie);gambePezzi(Q,gambeSue);for(const m of gambeMie){troppo=Math.max(troppo,m.r+corpoSuo[1].r-distanza(m,corpoSuo[1]));for(const n of gambeSue)troppo=Math.max(troppo,m.r+n.r-distanza(m,n));}
    troppo=Math.max(troppo,L.largo[0]*ease((s.f-L.atterra[0])/(L.atterra[1]-L.atterra[0]))-s.scosta);}
  const passo=D.scosta[1]*dt,tetto=Math.max(salto?L.largo[1]:D.scosta[0],s.scosta-passo*.35);      // finito il salto, se era più largo rientra piano
  if(troppo>.005)s.scosta=Math.min(tetto,s.scosta+Math.min(passo,troppo));else if(troppo<-.04||!Q)s.scosta=Math.max(0,s.scosta-passo*.35);
}
const segmento=r=>({r:r*VIS,a:new THREE.Vector3(),b:new THREE.Vector3()}),corpo=()=>[segmento(D.grossi.testa),segmento(D.grossi.busto),segmento(D.grossi.braccio),segmento(D.grossi.braccio)],mio=corpo(),braccio=segmento(D.grossi.braccio),avambraccio=segmento(D.grossi.avambraccio),corpoSuo=corpo();
const suoi=[...corpoSuo,segmento(D.grossi.avambraccio),segmento(D.grossi.avambraccio)];
const gambe4=()=>[segmento(D.grossi.coscia),segmento(D.grossi.coscia),segmento(D.grossi.gamba),segmento(D.grossi.gamba)],gambeMie=gambe4(),gambeSue=gambe4();
function gambePezzi(O,P){
  O.cosciaD.getWorldPosition(P[0].a);O.gambaD.getWorldPosition(P[0].b);O.cosciaS.getWorldPosition(P[1].a);O.gambaS.getWorldPosition(P[1].b);
  P[2].a.copy(P[0].b);O.piedeD.getWorldPosition(P[2].b);P[3].a.copy(P[1].b);O.piedeS.getWorldPosition(P[3].b);
}
function pezzi(O,P){
  O.testa.getWorldPosition(P[0].a);P[0].b.copy(P[0].a);P[0].a.y+=.07;P[0].b.y+=.17;O.bracD.getWorldPosition(P[2].a);O.avamD.getWorldPosition(P[2].b);O.bracS.getWorldPosition(P[3].a);O.avamS.getWorldPosition(P[3].b);
  if(P[4]){P[4].a.copy(P[2].b);O.manoD.getWorldPosition(P[4].b);P[5].a.copy(P[3].b);O.manoS.getWorldPosition(P[5].b);}
  O.bacino.getWorldPosition(P[1].a);P[1].b.addVectors(P[2].a,P[3].a).multiplyScalar(.5);
}
function distanza(m,n){      // fra due segmenti
  u.subVectors(m.b,m.a);v.subVectors(n.b,n.a);w.subVectors(m.a,n.a);const uu=u.dot(u),vv=v.dot(v)||1e-9,uv=u.dot(v),uw=u.dot(w),vw=v.dot(w),den=uu*vv-uv*uv;
  let x=den>1e-9?clamp((uv*vw-uw*vv)/den,0,1):0,y=(uv*x+vw)/vv;if(y<0){y=0;x=clamp(-uw/(uu||1e-9),0,1);}else if(y>1){y=1;x=clamp((uv-uw)/(uu||1e-9),0,1);}
  return w.addScaledVector(u,x).addScaledVector(v,-y).length();
}

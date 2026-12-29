// LA GUIDA DELLE GIUNTURE (v2.18). Ale, 27/12: «sarebbe utile che avessi una guida che ti indichi quali sono i movimenti che le giunture di un corpo umano
// non possono fare». Qui c'è quanto può piegarsi ogni giuntura di una persona e la misura delle stesse giunture sullo scheletro disegnato: ogni movimento nuovo
// passa di qui (npm run duello-video, strumenti/sonda-giunture.mjs). La spiegazione a parole è in docs/riferimenti/giunture.md.
// Fonte dei gradi: i valori medi dell'American Academy of Orthopaedic Surgeons («Joint Motion: Method of Measuring and Recording», 1965), che sono quelli
// riportati nelle tabelle di fisioterapia. Dove le tabelle non sono d'accordo (ginocchio 135-150, gomito 140-150, collo che gira 60-80) è preso il numero più
// largo. Tre numeri sono più larghi apposta, perché qui giocano nuotatori (segnati con «nuoto»): l'anca che si apre a ginocchio raccolto (gambata a rana e
// bicicletta), la punta del piede tesa e il collo all'indietro di chi nuota a testa alta. Gradi; `margine` è la tolleranza della misura.
export const GIUNTURE={
  margine:5,
  gomito:{piega:150},                                  // si piega in un verso solo, fino alla mano sulla spalla; non si piega all'indietro
  ginocchio:{piega:150},                               // lo stinco va solo indietro, fino al tallone sul sedere (AAOS 135, altre tabelle 150)
  // anca: quanto la coscia può allontanarsi dal «dritta in giù», secondo dove va. Davanti fino al petto (AAOS 120), di lato 45 a gamba distesa e 65 (nuoto) a
  // ginocchio raccolto e girato in fuori, come nella gambata a rana; dietro 30; verso l'altra gamba 30. In mezzo (avanti e in fuori, avanti e in dentro) vale la
  // via di mezzo. `verso`: gradi attorno al corpo (0 avanti, 90 in fuori, 180 dietro, -90 verso l'altra gamba) con il limite a ognuno.
  // gira: l'anca gira su se stessa 45 per parte (qui 50): è lei che decide da che parte va lo stinco
  anca:{verso:[[-180,30],[-90,30],[-45,100],[0,125],[45,105],[90,65],[135,40],[180,30]], gira:50},
  spalla:{dietro:[60,40,20],                           // il braccio dietro la linea delle spalle: 60 da basso, 40 all'altezza della spalla, 20 sopra la testa
    incrocia:40,                                       // attraverso il petto: 130 dalla posizione a braccio largo, cioè 40 oltre il davanti
    gira:100, finoA:110 },                             // il braccio gira su se stesso 70 in dentro e 90 in fuori (qui 100): a gomito piegato l'avambraccio non punta
                                                       // dietro la schiena. Misurato solo con il braccio sotto `finoA` gradi dal basso: più su il giro non ha un verso solo
  avambraccio:{gira:90},                               // il palmo gira di mezzo giro in tutto: 80-90 per parte, dal pollice in alto
  polso:{palmo:80, dorso:70, lato:30},                 // verso il palmo 80, verso il dorso 70, di lato 20-30
  caviglia:{su:25, riposo:64},                         // la punta tirata verso lo stinco: 20 (25 nuoto); `riposo`: angolo fra stinco e piede nello scheletro a piede piatto
  collo:{avanti:50, indietro:70, lato:45, gira:80},    // mento al petto 45-50, indietro 60 (70 nuoto, a testa alta), orecchio alla spalla 45, gira 60-80
  schiena:{avanti:80, indietro:30, lato:35, gira:45},  // busto sul bacino: in avanti 80, indietro 25-30, di lato 35, gira 45
  // Ale, 27/12, sul salto del marcatore: «Queste gambe incrociate hanno poco senso». Una persona le può incrociare, ma in acqua non serve a niente: ginocchio e
  // caviglia di sinistra restano a sinistra di quelli di destra, guardando dal bacino. In centimetri (il margine vale anche qui: oltre 5 cm è segnato)
  gambe:{incrocio:0},
};

const gr=x=>x*180/Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lung=a=>Math.hypot(a[0],a[1],a[2]),uni=a=>{const l=lung(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},acosg=x=>gr(Math.acos(clamp(x,-1,1))),asing=x=>gr(Math.asin(clamp(x,-1,1)));
const ruota=([x,y,z,w],v)=>{const t=cross([x,y,z],v),u=cross([x,y,z],t);return [v[0]+2*(w*t[0]+u[0]),v[1]+2*(w*t[1]+u[1]),v[2]+2*(w*t[2]+u[2])];};
// la rotazione più corta che porta il versore `da` su `a`, applicata a v
const porta=(da,a,v)=>{const k=cross(da,a),s=lung(k),c=dot(da,a);if(s<1e-6)return v.slice();const n=[k[0]/s,k[1]/s,k[2]/s],kv=cross(n,v),kd=dot(n,v)*(1-c);return [v[0]*c+kv[0]*s+n[0]*kd,v[1]*c+kv[1]*s+n[1]*kd,v[2]*c+kv[2]*s+n[2]*kd];};
const tolto=(v,asse)=>{const d=dot(v,asse);return uni([v[0]-asse[0]*d,v[1]-asse[1]*d,v[2]-asse[2]*d]);};           // la parte di v di traverso all'asse
const attorno=(asse,da,a)=>gr(Math.atan2(dot(cross(da,a),asse),dot(da,a)));                                          // angolo con segno da `da` ad `a`, girando attorno all'asse
// lo scheletro è in posa a T senza rotazioni di riposo: ogni osso ha X verso la sinistra dell'atleta, Y in su, Z in avanti (modelli/pallanuotista.js)
const assi=q=>({sin:ruota(q,[1,0,0]),su:ruota(q,[0,1,0]),av:ruota(q,[0,0,1])});
// un arto si misura sempre come se fosse il sinistro: [in fuori, in avanti, in giù] rispetto a bacino o petto. Il destro è lo stesso allo specchio
const arto=(A,lato)=>v=>[dot(v,A.sin)*(lato==='D'?-1:1),dot(v,A.av),-dot(v,A.su)];
// piega di un pezzo sull'altro (testa sul petto, petto sul bacino): quanto, verso dove e quanto gira su se stesso
function piegaGira(sotto,sopra){
  const u=[dot(sopra.su,sotto.sin),dot(sopra.su,sotto.su),dot(sopra.su,sotto.av)],lato=Math.hypot(u[0],u[2])||1;
  return {piega:acosg(u[1]),avanti:u[2]/lato,fianco:Math.abs(u[0])/lato,gira:attorno(sopra.su,porta(sotto.su,sopra.su,sotto.av),sopra.av)};
}
const ellisse=(x,y,a,b)=>1/Math.hypot(x/a,y/b);           // limite in una direzione a metà fra due (in avanti e di lato, indietro e di lato)

// Il solo braccio, per chi costruisce un movimento e vuole restare nei limiti mentre lo costruisce (tiro-plask-vista.js): quanto gira su se stesso, quanto è
// alto e quanto è piegato il gomito, con le stesse misure di `misuraGiunture`. `petto` = quaternione [x,y,z,w]; i punti sono nel mondo
export function misuraBraccio(petto,lato,spalla,gomito,mano){
  const vp=arto(assi(petto),lato),a=vp(uni(sub(gomito,spalla))),f=vp(uni(sub(mano,gomito)));
  return {gira:attorno(a,porta([0,0,1],a,[0,1,0]),tolto(f,a)),alto:acosg(a[2]),gomito:acosg(dot(a,f))};
}

// Quanto gira l'avambraccio (come `avambraccio` in `misuraGiunture`) e quanto è piegato il gomito, in gradi, dalla posizione di spalla, gomito e mano e dal
// quaternione della mano nel mondo
const MONDO={sin:[1,0,0],su:[0,1,0],av:[0,0,1]};
export function misuraAvambraccio(lato,spalla,gomito,mano,qMano){
  const v=arto(MONDO,lato),a=v(uni(sub(gomito,spalla))),f=v(uni(sub(mano,gomito)));
  return {gomito:acosg(dot(a,f)),gira:attorno(f,uni(cross(a,f)),tolto(v(assi(qMano).av),f))};
}
// Quanto gira l'anca su se stessa (come `ancaGira` in `misuraGiunture`) e quanto si vede: 0 a ginocchio quasi dritto o con la coscia tutta di lato, dove la misura
// salta. `bacino` = quaternione [x,y,z,w]; i punti sono nel mondo
export function misuraAnca(bacino,lato,anca,ginocchio,piede){
  const v=arto(assi(bacino),lato),d=v(uni(sub(ginocchio,anca))),t=v(uni(sub(piede,ginocchio))),largo=Math.hypot(d[1],d[2]),sale=Math.atan2(d[1],d[2]);
  return {gira:-attorno(d,tolto([0,-Math.cos(sale),Math.sin(sale)],d),tolto(t,d)),si:clamp((acosg(dot(d,t))-25)/12,0,1)*clamp((largo-.35)/.15,0,1)};
}
// Quanto gira il petto sul bacino (gradi con segno), dai loro quaternioni [x,y,z,w] nel mondo
export const giraSchiena=(bacino,petto)=>piegaGira(assi(bacino),assi(petto)).gira;
// Legge lo scheletro disegnato di un giocatore (corpo.js): posizioni delle giunture e orientamento di bacino, petto, testa e mani, nel mondo
export function leggiCorpo(C){
  const O=C.ossa,pos={},p=o=>{const v=o.getWorldPosition(o.position.clone());return [v.x,v.y,v.z];},q=o=>{const k=o.getWorldQuaternion(o.quaternion.clone());return [k.x,k.y,k.z,k.w];};
  for(const k in O)pos[k]=p(O[k]);
  return {pos,quat:{bacino:q(O.bacino),petto:q(C.schiena.find(o=>o.name==='spine_03')||C.schiena[C.schiena.length-1]),testa:q(O.testa),manoD:q(O.manoD),manoS:q(O.manoS)}};
}

// Tutte le giunture di una posa, in gradi. NaN dove la misura non ha senso (a gomito o ginocchio distesi non si vede quanto gira il braccio o l'anca)
export function misuraGiunture({pos:P,quat}){
  const G=GIUNTURE,bacino=assi(quat.bacino),petto=assi(quat.petto),testa=assi(quat.testa),m={};
  const c=piegaGira(petto,testa),s=piegaGira(bacino,petto);
  m.colloPiega=c.piega;m.colloVerso=[c.avanti,c.fianco];m.colloGira=c.gira;m.schienaPiega=s.piega;m.schienaVerso=[s.avanti,s.fianco];m.schienaGira=s.gira;
  for(const l of ['D','S']){
    // braccio: [in fuori, in avanti, in giù] rispetto al petto
    const vp=arto(petto,l),a=vp(uni(sub(P['avam'+l],P['brac'+l]))),f=vp(uni(sub(P['mano'+l],P['avam'+l]))),gomito=acosg(dot(a,f)),alto=acosg(a[2]);
    m['gomito'+l]=gomito;m['spallaAlto'+l]=alto;m['spallaDietro'+l]=a[1]<0?asing(-a[1]):0;m['spallaIncrocia'+l]=a[0]<0&&a[1]>0?asing(-a[0]):0;
    // il braccio gira su se stesso: a braccio basso e gomito piegato l'avambraccio guarda avanti (0), verso la pancia (+, in dentro) o in fuori (-)
    m['spallaGira'+l]=gomito>30&&gomito<165&&alto<G.spalla.finoA?attorno(a,porta([0,0,1],a,[0,1,0]),tolto(f,a)):NaN;
    // avambraccio: 0 con il pollice dalla parte del braccio (palmo verso il corpo), + palmo in giù, - palmo in su
    const mano=assi(quat['mano'+l]),palmo=vp(mano.av),dita=mano.sin.map(x=>x*(l==='D'?-1:1)),av=uni(sub(P['mano'+l],P['avam'+l]));
    m['avambraccio'+l]=gomito>25&&gomito<165?attorno(f,uni(cross(a,f)),tolto(palmo,f)):NaN;
    // polso: + la mano piegata verso il palmo, - verso il dorso; di lato verso il pollice o il mignolo
    m['polso'+l]=gr(Math.atan2(-dot(av,mano.av),dot(av,dita)));m['polsoLato'+l]=asing(dot(av,mano.su));
    // gamba: [in fuori, in avanti, in giù] rispetto al bacino
    const vb=arto(bacino,l),d=vb(uni(sub(P['gamba'+l],P['coscia'+l]))),t=vb(uni(sub(P['piede'+l],P['gamba'+l]))),ginocchio=acosg(dot(d,t));
    m['ginocchio'+l]=ginocchio;m['anca'+l]=acosg(d[2]);m['ancaVerso'+l]=gr(Math.atan2(d[0],d[1]));
    // l'anca gira su se stessa: a ginocchio piegato lo stinco sta dietro alla coscia (0), con il piede verso l'altra gamba (+, in fuori) o in fuori (-, in dentro).
    // «Dietro» è quello di chi sta seduto: a coscia alzata davanti lo stinco pende in giù anche a ginocchia larghe (così si misura in ortopedia: prima quanto
    // la coscia sale, poi quanto si apre, poi quanto gira). Con la coscia quasi tutta di lato non si misura
    const sale=Math.atan2(d[1],d[2]);
    m['ancaGira'+l]=ginocchio>25&&Math.hypot(d[1],d[2])>.35?-attorno(d,tolto([0,-Math.cos(sale),Math.sin(sale)],d),tolto(t,d)):NaN;
    if(P['punta'+l])m['caviglia'+l]=acosg(dot(uni(sub(P['piede'+l],P['gamba'+l])),uni(sub(P['punta'+l],P['piede'+l]))))-G.caviglia.riposo;
  }
  // gambe incrociate: di quanti centimetri il ginocchio (o la caviglia) di sinistra sta a destra di quello di destra, guardando dal bacino; 0 se ognuno è dalla sua parte
  const passa=(a,b)=>Math.max(0,-dot(sub(P[a],P[b]),bacino.sin)*100);
  m.incrocioGinocchia=passa('gambaS','gambaD');m.incrocioCaviglie=passa('piedeS','piedeD');
  return m;
}

// Le giunture oltre il limite di una persona: [{quale, valore, limite, oltre}] con `oltre` in gradi (già tolto il margine); per `gambeIncrociate` in centimetri
export function fuoriGiunture(m,margine=GIUNTURE.margine){
  const G=GIUNTURE,F=[],vedi=(quale,valore,limite)=>{if(Number.isFinite(valore)&&valore>limite+margine)F.push({quale,valore:+valore.toFixed(1),limite:+limite.toFixed(1),oltre:+(valore-limite-margine).toFixed(1)});};
  for(const [n,L] of [['collo',G.collo],['schiena',G.schiena]]){
    const [av,fi]=m[n+'Verso'];vedi(n+'Piega',m[n+'Piega'],m[n+'Piega']>1?ellisse(av,fi,av>0?L.avanti:L.indietro,L.lato):L.lato);vedi(n+'Gira',Math.abs(m[n+'Gira']),L.gira);}
  for(const l of ['D','S']){
    const alto=m['spallaAlto'+l],[d0,d1,d2]=G.spalla.dietro;
    vedi('gomito'+l,m['gomito'+l],G.gomito.piega);
    vedi('spallaDietro'+l,m['spallaDietro'+l],alto<=60?d0:alto<=90?d0+(d1-d0)*(alto-60)/30:d1+(d2-d1)*(alto-90)/90);
    vedi('spallaIncrocia'+l,m['spallaIncrocia'+l],G.spalla.incrocia);vedi('spallaGira'+l,Math.abs(m['spallaGira'+l]),G.spalla.gira);
    vedi('avambraccio'+l,Math.abs(m['avambraccio'+l]),G.avambraccio.gira);
    vedi('polsoPalmo'+l,m['polso'+l],G.polso.palmo);vedi('polsoDorso'+l,-m['polso'+l],G.polso.dorso);vedi('polsoLato'+l,Math.abs(m['polsoLato'+l]),G.polso.lato);
    const v=m['ancaVerso'+l],V=G.anca.verso,i=Math.max(0,V.findIndex(([x])=>x>v)-1),[[v0,l0],[v1,l1]]=[V[i],V[Math.min(i+1,V.length-1)]];
    vedi('ginocchio'+l,m['ginocchio'+l],G.ginocchio.piega);
    vedi(Math.abs(v)<=45?'ancaAvanti'+l:Math.abs(v)>=135?'ancaIndietro'+l:v>0?'ancaApre'+l:'ancaChiude'+l,m['anca'+l],v1>v0?l0+(l1-l0)*(v-v0)/(v1-v0):l0);
    vedi('ancaGira'+l,Math.abs(m['ancaGira'+l]),G.anca.gira);vedi('caviglia'+l,m['caviglia'+l],G.caviglia.su);
  }
  vedi('gambeIncrociate',Math.max(m.incrocioGinocchia,m.incrocioCaviglie),G.gambe.incrocio);
  return F;
}

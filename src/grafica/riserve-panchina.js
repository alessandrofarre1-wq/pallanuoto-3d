import { applicaDivisa } from './stampe-divise.js';
import { codiceTatuaggio } from './tatuaggi-atleta.js';
import * as THREE from 'three';
import { TONI_PELLE, valoriDisegno, scalaStatura } from '../aspetto.js';
import { creaDivisePanchina } from './divise-panchina.js';

// Le sei scocche di ogni panchina sono sul bordo lontano. Il posto interno
// all'estremità ospita gli asciugamani della squadra.
export const PANCA = Object.freeze({ centroX:9.6, zDalBordo:1.8, suolo:.312, passo:.82, posti:6 });
export const xSedia = (lato, i) => lato * PANCA.centroX + (i - 2.5) * PANCA.passo;

const sedieSinistra=[0,1,2,3,4], sedieDestra=[5,4,3,2,1];
const aspetti=new WeakMap();
const neutro=valoriDisegno({skinTone:1,hairColor:'castano',beardStyle:'nessuna',forma:[0,0,0,0]});
function aspettoPanchina(profilo) {
  if(!profilo)return neutro;
  if(!aspetti.has(profilo)){
    const aspetto=valoriDisegno(profilo);
    aspetto.codiceTatuaggio=codiceTatuaggio(aspetto);
    aspetti.set(profilo,aspetto);
  }
  return aspetti.get(profilo);
}
// Al cambio resta libero il posto del riservista già sceso in acqua. Gli
// altri compagni mantengono la sedia anche se cambia l'ordine nella rosa.
export function aggiornaSeduti(posti, squadra, comparsa) {
  const disponibile = g => g && !g.inAcqua && !g.fuori && squadra.rosa.includes(g)
    && g !== squadra.cambio?.entra && !(comparsa?.visibile && comparsa.num === g.num);
  for (let i=0;i<posti.length;i++) if (!disponibile(posti[i])) posti[i]=null;
  for (const g of squadra.rosa) {
    const vuoto=posti.indexOf(null);
    if (vuoto<0) break;
    if (disponibile(g) && !posti.includes(g)) posti[vuoto]=g;
  }
}

const morbida = x => { x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };

const ritardi=[.10,.09,.37,.31,.12];
const salitaPosto=[.68,.57,.76,.66,0];
const ritornoPosto=[1.89,1.97,1.32,1.80,0];
const tempoApplauso=[.54,0,.65,.45,0];

// Velocità nulla al contatto e all'apertura successiva. Le mani
// si incontrano una volta per battito e si riaprono per una via più lenta.
function battimani(fase) {
  if(fase<=0||fase>=1)return 0;
  return fase<.43?morbida(fase/.43):1-morbida((fase-.43)/.57);
}

export function pesiReazione(tempo, posto, intensa, inUscita, pesi, emozioneGol=null) {
  pesi.fill(0);
  const fase=tempo-ritardi[posto];
  if(fase<=0)return;
  // Tutti si accorgono del gol. Anche chi continua a seguire la partita
  // da seduto si sporge, guarda il compagno e poi si rilassa.
  const seduto=morbida(fase/.45)*(1-.32*morbida((fase-.84)/.58))*(1-morbida((fase-1.78)/.95));
  if(posto===4||(!intensa&&posto!==1)){
    pesi[4]=seduto*(intensa?1:.46);
    return;
  }
  // Il compagno al centro torna a sedersi per primo; gli altri finiscono
  // l'applauso. Anche la regia breve mostra l'inizio di questo rientro.
  const ritorno=inUscita||posto===2?morbida((tempo-ritornoPosto[posto])/.86):0;
  const salita=morbida(fase/salitaPosto[posto])*(1-ritorno);
  pesi[4]=(1-salita)*seduto;
  if(posto===1){
    // Sul gol che scioglie la tensione questo solo compagno trattiene il pugno
    // presso il petto, espira sullo slancio e recupera. Gli applausi vicini
    // proseguono ai loro tempi, anche se il primo piano taglia il gesto a metà.
    const liberatoria=emozioneGol==='liberatoria';
    const slancio=liberatoria?morbida((tempo-.59)/.30):morbida((tempo-.48)/.34);
    const rientro=liberatoria?morbida((tempo-1.04)/.50):morbida((tempo-.82)/.62);
    const pugno=slancio*(1-.89*rientro)*(intensa||liberatoria?1:.56);
    pesi[2]=salita*pugno;
    pesi[3]=salita*(1-pugno);
    return;
  }
  const battito=(fase-salitaPosto[posto]+.08)/tempoApplauso[posto];
  // Chi ha aspettato il compagno batte le mani una volta e si risiede;
  // gli altri gli rispondono con due battiti distanziati.
  const applauso=battimani(battito)+(posto===2?0:battimani((battito-1.12)/1.08));
  pesi[0]=salita*(1-applauso);
  pesi[1]=salita*applauso;
}

const sfera=new THREE.Sphere(new THREE.Vector3(),1.18), frustum=new THREE.Frustum(), vp=new THREE.Matrix4();
const trasformazione=new THREE.Object3D();
export function creaPanchine(scene, atleta, atlante, semiVascaZ) {
  const root=new THREE.Group();root.name='Panchine delle nazionali';root.userData.panchina3D=true;scene.add(root);
  const z=-semiVascaZ-PANCA.zDalBordo;
  const lotto=creaDivisePanchina(atleta,atlante);
  const gruppi=[0,1].map(idx=>{
    const gruppo={posti:new Array(5).fill(null),lotti:[]};
    for(const abito of ['accappatoio','costume']){
      gruppo[abito]={};
      for(const dettaglio of ['vicina','lontana']){
        const nome='Riserve '+idx+(dettaglio==='vicina'?' primo piano':' campo')+(abito==='costume'?' costume':'');
        const l=lotto(root,nome,abito,dettaglio);
        gruppo[abito][dettaglio]=l;gruppo.lotti.push(l);
      }
    }
    return gruppo;
  });
  let evento=null, tempo=0, taglio=null, costo={chiamate:0,triangoli:0};

  function leggi(t,comparse) {
    const gruppo=gruppi[t.idx];
    if(!t.rosa){gruppo.posti.fill(null);return;}
    aggiornaSeduti(gruppo.posti,t,comparse[t.idx]);
  }
  function gol(t,contesto,totale,periodo,comparse,emozioneGol) {
    leggi(t,comparse);
    evento={squadra:t,dir:t.dir,codice:t.short,rosa:t.rosa,totale,periodo,emozioneGol,da:tempo,
      intensa:contesto==='pareggio'||contesto==='decisivo',posti:gruppi[t.idx].posti.slice()};
  }
  // v1.55: la variazione dei replay accetta anche i gol normali (il primo piano poi usa l'esultanza piena, panchina-replay.js)
  function reazione(info,ancheTranquilla=false) {
    if(!evento||(!evento.intensa&&!ancheTranquilla)||evento.rosa!==evento.squadra.rosa||
      evento.totale!==info.numeroGol||evento.codice!==info.squadra||evento.dir!==info.dir||
      evento.periodo!==info.periodo||!evento.posti.some(Boolean)) return null;
    return evento;
  }
  function prepara(camera,altezza,base,squadre,comparse,inReplay,attiva) {
    for(const g of gruppi)for(const l of g.lotti){l.mesh.count=0;l.mesh.visible=false;}
    costo={chiamate:0,triangoli:0};
    if(!attiva) return costo;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Le riserve usano una parte del margine; il pubblico calcola il proprio LOD
    // sul totale aggiornato. In un campo lontano i volti non occupano abbastanza pixel.
    // v2.72: tutto insieme, senza pubblico, resta sotto il massimo storico di 148.734 triangoli (costumi-v044).
    const margine=Math.max(0,148700-base.triangoli), massimeChiamate=98-base.chiamate-13;
    for(const t of squadre) {
      leggi(t,comparse);
      if(!t.rosa||!t.profiloCostume)continue;
      const gruppo=gruppi[t.idx],ripresa=taglio?.evento.squadra===t;
      const persone=ripresa?taglio.evento.posti:gruppo.posti;
      const lato=-(ripresa?taglio.evento.dir:t.dir),sedie=lato<0?sedieSinistra:sedieDestra;
      const squadraEsulta=evento?.squadra===t&&evento.rosa===t.rosa;
      const eta=ripresa?taglio.secondi:(!inReplay&&squadraEsulta?tempo-evento.da:-1);
      const intensa=ripresa?taglio.evento.intensa:evento?.intensa;
      for(let i=0;i<persone.length;i++){
        const g=persone[i];if(!g)continue;
        const x=xSedia(lato,sedie[i]),scala=scalaStatura(g.profilo);
        sfera.center.set(x,PANCA.suolo+1.04,z+.05);
        if(!frustum.intersectsSphere(sfera))continue;
        const metri=Math.max(.5,sfera.center.distanceTo(camera.position));
        const px=altezza/(metri*Math.tan(camera.fov*Math.PI/360));
        const abito=i===1||i===3?'costume':'accappatoio',divisa=gruppo[abito];
        let l=(ripresa||px>95)?divisa.vicina:divisa.lontana;
        if(costo.triangoli+l.tri>margine)l=divisa.lontana;
        if(costo.triangoli+l.tri>margine||(!l.mesh.count&&costo.chiamate>=massimeChiamate))continue;
        if(!l.mesh.count){
          costo.chiamate++;
          // Per il Settebello la divisa di rappresentanza è azzurra.
          l.tessuto.value.setHex(t.short==='ITA'?0x1374bd:t.costume);
          l.stemma.value.fromArray(t.profiloCostume.rettangolo);
          applicaDivisa(t.profiloCostume,t.calottina.cal,false,l.slip.value,l.pannello.value);
          l.calotta.value.setHex(t.calottina.cal);l.inchiostro.value.set(t.calottina.testo);
        }
        costo.triangoli+=l.tri;
        const n=l.mesh.count++;
        const pesi=l.posa.morphTargetInfluences;
        pesiReazione(eta,i,intensa,!ripresa,pesi,ripresa?taglio.evento.emozioneGol:evento?.emozioneGol);
        const inPiedi=pesi[0]+pesi[1]+pesi[2]+pesi[3],versoPorta=-lato;
        // Seduto poggia sulla seduta, in piedi sul bordo alla stessa quota dei compagni.
        trasformazione.position.set(x,PANCA.suolo+.51*(1-scala)*(1-inPiedi),z+.04);
        // I compagni seguono il campo. Chi si alza per primo guarda verso la
        // porta del gol; chi gli siede accanto si gira un po' verso di lui.
        const sguardo=versoPorta*(.17+.035*((g.num??i)%5));
        const reazione=versoPorta*[.52,.68,-.08,.38,.18][i];
        trasformazione.rotation.y=sguardo+(reazione-sguardo)*(inPiedi+.35*pesi[4]);
        trasformazione.scale.setScalar(scala);trasformazione.updateMatrix();
        l.mesh.setMatrixAt(n,trasformazione.matrix);
        const p=aspettoPanchina(g.profilo),portiere=g.ruolo===0;
        l.tonoNumero.setXYZW(n,...(p.tono||TONI_PELLE[1]),portiere?-g.num:g.num);
        // Barba (0–5) e peluria condividono il quarto valore dell’istanza.
        l.tratti.setXYZW(n,...p.capelli,p.barba+8*p.peluria);
        l.forma.setXYZW(n,...p.forma);l.irideMassa.setXYZW(n,...p.iride,p.gonfia);
        l.sopracciglia.set(p.sopracciglia,2*n);l.tinteSopracciglia.set(p.tintaSopracciglia,3*n);
        l.ciocche[n]=p.ciocche;
        l.fisici.set(p.fisico,3*n);
        l.tatuaggi[n]=p.codiceTatuaggio??0;
        l.atleti[n]=g;l.posti[n]=i;
        l.orienta(n,pesi);l.mesh.setMorphAt(n,l.posa);
      }
    }
    for(const g of gruppi)for(const l of g.lotti)if(l.mesh.count){
      l.forma.needsUpdate=l.irideMassa.needsUpdate=true;
      l.mesh.visible=true;l.mesh.instanceMatrix.needsUpdate=l.tonoNumero.needsUpdate=l.tratti.needsUpdate=l.mesh.morphTexture.needsUpdate=true;
    }
    return costo;
  }
  return {prepara,gol,reazione,z,aggiorna:dt=>{tempo+=dt;},impostaTaglio:valore=>{taglio=valore;},
    diagnosi:()=>({...costo,squadra:taglio?.evento.codice||null,posti:gruppi.map(g=>g.posti.map(p=>p?.id??null)),
      atleti:gruppi.map(g=>g.lotti.flatMap(l=>Array.from({length:l.mesh.count},(_,i)=>{
        const atleta=l.atleti[i],portiere=atleta.ruolo===0;
        return {posto:l.posti[i],numero:atleta.num,portiere,abito:l.abito,dettaglio:l.dettaglio,
          coloreCalotta:portiere?0xd62828:l.calotta.value.getHex()};
      })))})};
}

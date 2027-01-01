import { G, GH, GW, HL, HW } from '../costanti.js';
import { FASI_PREGARA } from '../pregara-tempi.js';
import { raggioVistaPalla } from './dimensioni-palla.js';
import { TIRI_PREGARA, durataRipresa, eventiRipresa, figuraRipresa, latoRipresa, ruoliRipresa } from './pregara-tiri.js';

export const DURATA_RISCALDAMENTO = FASI_PREGARA.find(f => f.fase === 'acqua').durata;

const limita = v => Math.max(0, Math.min(1, v));
const dolce = v => { const u = limita(v); return u*u*(3-2*u); };
const giro = 2*Math.PI;
const cicloTiro = 4.60;
// Il telaio è fatto di due profilati quadrati da 80 mm. La sfera sfiora
// contemporaneamente i due spigoli anteriori, prima del piano della porta.
const profonditaUrto=.04+raggioVistaPalla*Math.sin(.32);
const distanzaInterna=raggioVistaPalla*Math.cos(.32);
const contatto=.27, rete=.39, fondo=.74;
export const GOL_PREGARA=Object.freeze({
  rilascio:cicloTiro+3.34, contatto, linea:contatto+(rete-contatto)*profonditaUrto/(fondo+profonditaUrto), rete, acqua:.70,
  lineaPorta:HL, xUrto:HL-profonditaUrto, altezza:GH-distanzaInterna, lato:-GW+distanzaInterna,
  fondo, ricaduta:.62, latoAcqua:-GW+.52,
});
export function traiettoriaGolPregara(out,stacco,verso,eta,pelo){
  const g=GOL_PREGARA;
  if(eta<=g.contatto){
    const u=limita(eta/g.contatto);
    return out.set(stacco.x+(verso*g.xUrto-stacco.x)*u,
      stacco.y+(g.altezza-stacco.y)*u+.5*G*g.contatto*g.contatto*u*(1-u),stacco.z+(g.lato-stacco.z)*u);
  }
  // Il legno devia il pallone verso il basso e verso l'interno del sacco.
  // La deviazione libera entrambe le facce dei profilati anche fra due frame.
  const corsa=g.fondo+profonditaUrto, discesa=.40*corsa, dentro=.44*corsa;
  if(eta<g.rete){
    const u=(eta-g.contatto)/(g.rete-g.contatto);
    return out.set(verso*(g.xUrto+corsa*u),g.altezza-discesa*u,g.lato+dentro*u);
  }
  const u=limita((eta-g.rete)/(g.acqua-g.rete)),rientra=1-(1-u)*(1-u);
  return out.set(verso*(HL+g.fondo+(g.ricaduta-g.fondo)*rientra),
    g.altezza-discesa+(pelo-g.altezza+discesa)*(.12*u+.88*u*u),
    g.lato+dentro+(g.latoAcqua-g.lato-dentro)*rientra);
}

// L'asse x segue le porte, z la larghezza della vasca. La corsia più esterna
// degli scatti rimane fra la metà campo e le due stazioni con il pallone.
export function preparaEsercizi(rosa) {
  const portieri = rosa.filter(p => p.isGK);
  const portiere = portieri[0] || rosa[0];
  const campo = rosa.filter(p => p !== portiere && !p.isGK);
  const nPassaggi = Math.min(4, Math.max(2, Math.floor(campo.length/3)));
  const nScatti = Math.max(1, Math.min(4, Math.floor(campo.length/3), campo.length-nPassaggi-3));
  const passaggi = campo.slice(0,nPassaggi);
  const scatti = campo.slice(nPassaggi,nPassaggi+nScatti);
  const arco = campo.slice(nPassaggi+nScatti);
  for (const [gruppo,gesto] of [[passaggi,'passaggio'],[scatti,'scatto'],[arco,'tiro'],[portieri.length?portieri:[portiere],'portiere']]) {
    gruppo.forEach((p,i) => {
      p.stazioneAcqua = gesto;
      p.postoEsercizio = i;
      p.postiEsercizio = gruppo.length;
    });
  }
  rosa.eserciziAcqua = { portiere, passaggi, arco };
  // v2.80: nella ripresa dei tiri tre dell'arco e il portiere fanno i due tiri registrati dalla partita. Chi passa nella
  // registrazione è mancino: se nell'arco c'è un mancino passa lui, se no il secondo; gli altri aspettano più indietro.
  if (arco.length >= 3) {
    const manoPassa = ruoliRipresa('volo')[0].mano;
    const passa = arco.find(p => (p.mano === 'S' ? 'S' : 'D') === manoPassa) || arco[1];
    const altri = arco.filter(p => p !== passa);
    const [alza, volo, ...attesa] = altri;
    alza.ruoloTiro = 'alza'; passa.ruoloTiro = 'passa'; volo.ruoloTiro = 'volo'; portiere.ruoloTiro = 'portiere';
    attesa.forEach((p,i) => { p.ruoloTiro = 'attesa'; p.postoAttesa = i; });
    rosa.eserciziAcqua.tiri = { alza, passa, volo, portiere };
  }
}

// ---------- i due tiri registrati (v2.80, pregara-tiri.js) ----------
// Tempo della ripresa dell'alza e tira: i primi fotogrammi (l'attesa prima di alzare il pallone) si vedono prima all'indietro e
// poi in avanti, così dopo lo stacco chi tira aspetta un attimo senza restare fermo.
const attesaAlza = () => eventiRipresa('alza').comando;
const tempoAlza = s => Math.abs(s-attesaAlza());
// Tempo della ripresa del tiro al volo. Prima che cominci, chi passa aspetta con il pallone in mano facendo avanti e indietro
// l'attesa registrata; il portiere e chi tira restano al primo fotogramma.
const tempoVolo = s => s-TIRI_PREGARA.volo;
function attesaPassa(tv) { const a = eventiRipresa('volo').comando*.9; return a*(1-Math.cos(Math.PI*tv/a))/2; }
const figura = { x:0, z:0, giro:0 }, prima = { x:0, z:0, giro:0 };
function metti(p, nome, indice, t, verso) {
  figuraRipresa(nome,indice,t,verso,figura);
  p.x = figura.x; p.z = figura.z; p.fx = Math.cos(figura.giro); p.fz = -Math.sin(figura.giro);
}
// La registrazione è fatta verso una porta: per l'altra tutta la scena gira di mezzo giro attorno al centro vasca.
const versoTiri = p => -p.team.dir*latoRipresa('alza');
// Dove sono e che cosa fanno gli atleti dei due tiri al secondo s dallo stacco. Lascia in p.riprese le pose registrate da mettere
// sopra quella d'attesa (grafica/pregara-animazioni.js) e in p.x, p.z e nel fronte il posto, così anche l'acqua attorno è al suo posto.
function tiriRegistrati(p, s) {
  const verso = versoTiri(p), T = TIRI_PREGARA, ruolo = p.ruoloTiro;
  p.tiene = false; p.riceve = 0; p.act = null;
  if (ruolo === 'attesa') {
    const [metri,lato] = T.attesa[p.postoAttesa%T.attesa.length], porta = -p.team.dir;
    p.x = porta*(HL-metri); p.z = lato; p.fx = porta; p.fz = 0; p.riprese = null;
    p.x += .048*Math.sin(s*1.1+p.uid); p.z += .052*Math.sin(s*.73+p.i*1.2);
    return;
  }
  const ta = tempoAlza(s), tv = tempoVolo(s), fineAlza = durataRipresa('alza');
  if (ruolo === 'alza') {
    // finita la ripresa torna alla posa d'attesa del filmato, nel punto in cui è rimasto
    metti(p,'alza',0,ta,verso);
    p.riprese = [{ nome:'alza', indice:0, t:ta, peso:1-dolce((ta-(fineAlza-T.sfuma))/T.sfuma), verso }];
  } else if (ruolo === 'passa') {
    // dopo il passaggio la registrazione rallenta e si ferma (nel gioco ripartiva a nuoto e finiva accanto a chi tira)
    const F = T.passa, t0 = eventiRipresa('volo').passaggio+F.dopo;
    const t = tv<0 ? attesaPassa(tv) : tv<t0 ? tv : t0+F.frena*(1-Math.exp(-(tv-t0)/F.frena));
    metti(p,'volo',0,t,verso);
    p.riprese = [{ nome:'volo', indice:0, t, peso:1-dolce((tv-t0-.1)/F.torna), verso }];
  } else if (ruolo === 'volo') {
    // prima che cominci la ripresa aspetta nel punto da cui parte, con la posa d'attesa del filmato
    metti(p,'volo',1,Math.max(0,tv),verso);
    p.riprese = [{ nome:'volo', indice:1, t:Math.max(0,tv), peso:dolce((tv+T.sfuma)/T.sfuma), verso }];
  } else {
    // il portiere: il primo tiro, poi torna al centro mentre comincia il secondo
    const cambio = dolce((tv+T.portiere)/T.portiere), t2 = Math.max(0,tv);
    figuraRipresa('alza',1,ta,verso,prima); figuraRipresa('volo',2,t2,verso,figura);
    let giro = figura.giro-prima.giro; while (giro > Math.PI) giro -= 2*Math.PI; while (giro < -Math.PI) giro += 2*Math.PI;
    const g = prima.giro+giro*cambio;
    p.x = prima.x+(figura.x-prima.x)*cambio; p.z = prima.z+(figura.z-prima.z)*cambio; p.fx = Math.cos(g); p.fz = -Math.sin(g);
    p.riprese = [{ nome:'alza', indice:1, t:ta, peso:1, verso }, { nome:'volo', indice:2, t:t2, peso:cambio, verso }];
  }
}
// I due palloni della ripresa dei tiri, per pregara.js.
function palloniRegistrati(tiri, s) {
  const verso = versoTiri(tiri.portiere), tv = tempoVolo(s);
  return [
    { ripresa:{ nome:'alza', t:tempoAlza(s), verso, attori:[tiri.alza,tiri.portiere], numero:0 } },
    { ripresa:{ nome:'volo', t:tv<0 ? attesaPassa(tv) : tv, verso, attori:[tiri.passa,tiri.volo,tiri.portiere], numero:1 } },
  ];
}

// Accelerazione e frenata sono integrate nella distanza: il corpo si distende
// con le prime battute e si rimette in verticale dopo l'ultima bracciata.
function scatto(p, sec) {
  const posto = p.postoEsercizio;
  const durata = 9.84, spinta = .70, freno = .84;
  const t = Math.max(0, Math.min(durata, sec-.09-.21*posto-.13*p.team.idx));
  const bordo = HW-.86;
  const maxVel = 2*bordo/(durata-(spinta+freno)/2);
  const verso = (posto+p.team.idx)%2 ? -1 : 1;
  let metri, velocita;
  if (t < spinta) {
    velocita = maxVel*t/spinta;
    metri = velocita*t/2;
  } else if (t <= durata-freno) {
    velocita = maxVel;
    metri = maxVel*(t-spinta/2);
  } else {
    const rimane = durata-t;
    velocita = maxVel*rimane/freno;
    metri = 2*bordo-velocita*rimane/2;
  }
  p.x = -p.team.dir*(.95+1.12*posto);
  p.z = verso*(metri-bordo);
  p.fx = 0; p.fz = verso;
  p.vz = verso*velocita;
  p.oriz = .93*dolce(velocita/maxVel);
}

export function stazioneAcqua(p, sec) {
  const lato = -p.team.dir, posto = p.postoEsercizio;
  p.secco = false;
  p.gesto = p.stazioneAcqua;
  p.riprese = null;
  if (p.ruoloTiro && sec >= TIRI_PREGARA.taglio) { tiriRegistrati(p,sec-TIRI_PREGARA.taglio); return; }
  if (p.gesto === 'scatto') {
    scatto(p,sec);
    return;
  }
  if (p.gesto === 'portiere') {
    // Il secondo portiere può seguire le conclusioni accanto alla porta.
    p.x = lato*(posto ? 6.85 : HL-.49);
    // La riserva fa scivolamenti laterali sul lato opposto al palleggio, fuori dai pali.
    p.z = posto ? -7.80+.48*Math.sin(sec*1.25+p.uid) : .19*Math.sin(sec*1.1+p.team.idx);
    p.fx = -lato; p.fz = 0;
  } else if (p.gesto === 'tiro') {
    const angolo = p.postiEsercizio<2 ? 0 : (posto/(p.postiEsercizio-1)-.5)*2.12;
    const raggio = 4.70+.08*Math.sin(2.2*posto);
    p.x = lato*(HL-raggio*Math.cos(angolo));
    p.z = raggio*Math.sin(angolo);
    p.fx = lato*Math.cos(angolo); p.fz = -Math.sin(angolo);
  } else {
    const angolo = giro*posto/p.postiEsercizio+.31+.09*Math.sin(2.4*posto);
    const centroX = lato*8.55, centroZ = 7.82;
    const dx = lato*2.25*Math.cos(angolo), dz = 1.17*Math.sin(angolo);
    p.x = centroX+dx; p.z = centroZ+dz;
    const d = Math.hypot(dx,dz);
    p.fx = -dx/d; p.fz = -dz/d;
  }
  // Piccole correzioni di appoggio sulla bicicletta, diverse per ciascuna calotta.
  p.x += .048*Math.sin(sec*1.1+p.uid);
  p.z += .052*Math.sin(sec*.73+p.i*1.2);
}

function fronteFra(p, da, verso, peso) {
  const a = Math.atan2(da.z-p.z, da.x-p.x);
  const b = Math.atan2(verso.z-p.z, verso.x-p.x);
  const angolo = a + Math.atan2(Math.sin(b-a), Math.cos(b-a))*peso;
  p.fx = Math.cos(angolo); p.fz = Math.sin(angolo);
}

// Per ogni pallone c'è sempre un solo percorso: resta sulla mano del ricevente
// fino al prossimo caricamento. Il volo comincia alla fine della frustata.
function lancio(da, aChi, numero, t, rilascio, volo, inPorta=false) {
  const frusta = inPorta ? .17 : .10;
  const carica = inPorta ? .53 : .22;
  const eta = t-rilascio+frusta+carica;
  if (eta>=0 && t<=rilascio+.27) {
    if (da.esecuzione?.numero!==numero || da.esecuzione?.bersaglio!==aChi.uid) {
      da.esecuzione = { numero, bersaglio:aChi.uid, kind:inPorta?'shot':'pass',
        wind:carica, frusta, power:inPorta?.87:.60, aim:[aChi.x,aChi.z] };
      // Gesto in continuità con la ricezione appena disegnata sulla mano.
      if (inPorta) da.esecuzione.primaIntenzione = 'sopraSpalla';
    }
    da.act = da.esecuzione;
    da.act.t = eta; da.act.done = t>=rilascio;
  }
  const arrivo = rilascio+volo;
  da.tiene = t<=rilascio;
  aChi.tiene = t>=arrivo;
  aChi.riceve = dolce((t-rilascio+.10)/Math.min(.38,volo))*(1-dolce((t-arrivo-.07)/.23));
  aChi.direzioneRicezione = aChi.isGK ? (aChi.mano==='S'?-1:1) : 0;
  return {da,aChi,numero,volo:limita((t-rilascio)/volo),eta:t-rilascio,durataVolo:volo,inPorta};
}

function tempoPassaggio(da,aChi){
  const metri=Math.hypot(aChi.x-da.x,aChi.z-da.z);
  return Math.min(.59,Math.max(.14,metri/12));
}

// Tempo di appoggio diverso nelle quattro stazioni: si riceve dalla mano
// del compagno, si porta la spalla sul nuovo bersaglio e si rilancia.
const iniziPassaggio=[0,.80,1.71,2.50,3.37];
const rilascioPassaggio=.40;
function palleggio(passaggi, t) {
  const n=passaggi.length, durataGiro=iniziPassaggio[n];
  const giro=Math.floor(t/durataGiro), nelGiro=t-giro*durataGiro;
  let posto=0;
  for(let i=0;i<n;i++){
    if(nelGiro>=iniziPassaggio[i])posto=i;
    let eta=nelGiro-iniziPassaggio[i];
    if(eta>durataGiro-.5)eta-=durataGiro;
    if(eta<-.5)eta+=durataGiro;
    const guardaUscita=dolce((eta+.09)/.34)*(1-dolce((eta-.44)/.40));
    fronteFra(passaggi[i],passaggi[(i+n-1)%n],passaggi[(i+1)%n],guardaUscita);
  }
  const numero=giro*n+posto,locale=nelGiro-iniziPassaggio[posto];
  const da=passaggi[posto],aChi=passaggi[(posto+1)%n],stazionePrima=(posto+n-1)%n;
  const scambio=lancio(da,aChi,numero,locale,rilascioPassaggio,tempoPassaggio(da,aChi));
  if(numero>0){
    const passoPrima=iniziPassaggio[stazionePrima+1]-iniziPassaggio[stazionePrima];
    const dallaPresa=locale+passoPrima-rilascioPassaggio-tempoPassaggio(passaggi[stazionePrima],da);
    da.riceve=1-dolce((dallaPresa-.07)/.23);
  }
  return scambio;
}

function tiroInPorta(portiere, arco, sec) {
  const gol=portiere.team.idx===0&&sec>=cicloTiro+2.64;
  const turno=gol?1:Math.floor(sec/cicloTiro),t=sec-turno*cicloTiro,n=arco.length;
  // Nel secondo giro inquadrato tira il giocatore sul mezzo destro dell'arco.
  const posto = (turno+Math.round(.64*(n-1))-1+n)%n;
  const tiratore = arco[posto], sponda = arco[(posto+1)%n];
  const giraSponda = dolce((t-.97)/.58)*(1-dolce((t-2.27)/.64));
  fronteFra(sponda,portiere,tiratore,giraSponda);
  const vedeSponda = dolce((t-.98)/.55)*(1-dolce((t-2.40)/.55));
  fronteFra(tiratore,portiere,sponda,vedeSponda);
  const cornice = {x:portiere.x+portiere.team.dir*4,z:0};
  const segueServizio = dolce((t-.05)/.40)*(1-dolce((t-.95)/.70));
  const segueTiro = dolce((t-1.75)/.60)*(1-dolce((t-3.85)/.65));
  // Il portiere guarda il servizio, poi si sposta verso la linea di tiro
  // prima del rilascio. Nei primi scambi la mano intercetta il pallone.
  portiere.z += .26*(tiratore.z/4.7)*segueTiro;
  fronteFra(portiere,cornice,sponda,segueServizio);
  if (segueTiro>0) fronteFra(portiere,cornice,tiratore,segueTiro);
  if (t<1.35) return lancio(portiere,sponda,3*turno,t,.47,tempoPassaggio(portiere,sponda));
  if (t<2.64) return lancio(sponda,tiratore,3*turno+1,t,1.86,tempoPassaggio(sponda,tiratore));
  const tiro=lancio(tiratore,portiere,3*turno+2,t,3.34,.26,true);
  if(!gol)return tiro;
  const g=GOL_PREGARA,eta=sec-g.rilascio,verso=-tiratore.team.dir;
  const angolo={x:verso*HL,z:g.lato};
  const sguardo={x:tiratore.x+tiratore.fx,z:tiratore.z+tiratore.fz};
  fronteFra(tiratore,sguardo,angolo,dolce((eta+.70)/.47));
  if(tiratore.act)tiratore.act.aim=[angolo.x,angolo.z];
  // La spinta delle gambe porta il busto fuori; in cima la mano conclude
  // la frustata registrata. Il disegno scende con la ricaduta del giocatore.
  tiratore.quota+=.39*dolce((eta+.59)/.53)*(1-dolce((eta-.02)/.50));
  portiere.tiene=false;portiere.riceve=0;
  portiere.attesaTiro=dolce((eta+.52)/.36)*(1-dolce((eta-.01)/.23));
  const parata=dolce((eta-.045)/.28)*(1-dolce((eta-.34)/.58));
  portiere.tuffoSulTiro=parata;
  portiere.z-=.46*parata;
  portiere.quota+=.13*parata;
  if(eta>.36){
    const avanti={x:portiere.x+portiere.fx,z:portiere.z+portiere.fz};
    fronteFra(portiere,avanti,angolo,dolce((eta-.36)/.72));
  }
  return {...tiro,aChi:null,volo:limita(eta/g.linea),gol:{eta,verso}};
}

export function preparaScambi(squadre, secondi) {
  const scambi = [];
  for (const gruppo of squadre) {
    const { portiere, passaggi, arco } = gruppo.eserciziAcqua;
    const sec = secondi+.94*portiere.team.idx;
    if (passaggi.length>=2) scambi.push(palleggio(passaggi,sec+.27));
    const tiri = gruppo.eserciziAcqua.tiri;
    if (tiri && secondi >= TIRI_PREGARA.taglio) scambi.push(...palloniRegistrati(tiri,secondi-TIRI_PREGARA.taglio));
    else if (arco.length>=2) scambi.push(tiroInPorta(portiere,arco,sec));
  }
  return scambi;
}

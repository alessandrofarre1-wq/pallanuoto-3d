// ASPETTO DEI GIOCATORI (solo disegno: non tocca mai statistiche, valutazioni o fisica; non usa i numeri casuali del gioco).
// Ogni giocatore ha un profilo visivo stabile, ricavato:
//  - dai dati DOCUMENTATI quando ci sono (rose-db.json: altezza e peso dal database e dal file di Ale; capelli e barba osservati
//    da foto ufficiali, con la fonte) → tipo 'verified';
//  - da calcoli sui dati documentati (corporatura dall'indice peso/altezza, scala dall'altezza) → tipo 'derived';
//  - altrimenti da un generatore con seme = id stabile del giocatore + versione del sistema (mai dall'ordine di caricamento, dal
//    numero di calottina o dalla squadra in cui gioca) → tipo 'generated'. Pelle e colore dei capelli mancanti sono scelti con
//    probabilità per nazionalità (decisione di Ale): sono una scelta per il disegno, NON un dato sul giocatore vero.
// Stesso giocatore = stesso aspetto in ogni partita e sessione. Cambia solo se cambiano i dati o VERSIONE_ASPETTO.
// Vedi docs/versioni/v232-identita-giocatori.md.
export const VERSIONE_ASPETTO = 3;
export const MODELLO_BASE = 'pallanuotista-v2';

// Le sette categorie sono anche gli indici dei salvataggi. Nel GLB la pelle
// di guance, avambracci e mani ha un albedo lineare vicino a [.78,.32,.12].
// Compensa il fondo dorato della texture lasciando un sottotono di pelle anche
// sotto la luce azzurra della vasca. La luce riflessa usa il materiale bagnato.
export const PELLI = ['molto chiara', 'chiara', 'chiara calda', 'olivastra', 'ambrata', 'scura', 'molto scura'];
export const TONI_PELLE = [
  [1.025,1.14,1.88], [.96,.965,1.46], [.82,.875,1.16], [.64,.78,1.21],
  [.574,.685,.978], [.350,.412,.616], [.175,.211,.342]
];
// Tinte condivise dalle ciocche bagnate e dalla barba.
export const CAPELLI = { nero: [0.06, 0.045, 0.035], castano_scuro: [0.15, 0.095, 0.06], castano: [0.26, 0.165, 0.095], castano_chiaro: [0.4, 0.28, 0.16],
  biondo_scuro: [0.52, 0.39, 0.23], biondo: [0.72, 0.57, 0.36], rosso: [0.5, 0.22, 0.1], grigio: [0.45, 0.44, 0.42] };
export const BARBE = ['nessuna', 'barba_leggera', 'barba_corta', 'barba_piena', 'baffi', 'pizzetto'];
export const PELURIA = ['glabro', 'petto', 'petto_addome', 'diffusa', 'arti'];
export const CORPORATURE = ['snello', 'atletico', 'robusto'];
export const TATUAGGI = ['nessuno','onda','bussola','ancora','fulmine','montagna','fasce'];
export const ZONE_TATUAGGIO = ['braccio_sinistro','braccio_destro','petto_sinistro','petto_destro','schiena'];
// Accetta anche le schede con il solo motivo attivo. Ogni zona ha al massimo un disegno.
export function tatuaggiAtleta(aspetto){
  const disegni={};
  for(const zona of ZONE_TATUAGGIO){
    const motivo=aspetto.tatuaggi?.[zona];
    if(TATUAGGI.indexOf(motivo)>0) disegni[zona]=motivo;
  }
  const zona=aspetto.posizioneTatuaggio??'braccio_sinistro', motivo=aspetto.tatuaggio;
  if(ZONE_TATUAGGIO.includes(zona)&&TATUAGGI.includes(motivo)){
    if(motivo==='nessuno') delete disegni[zona];
    else disegni[zona]=motivo;
  }
  return disegni;
}
export const OCCHI = ['marroni', 'nocciola', 'verdi', 'azzurri', 'grigi'];
// Albedo lineare della corona pigmentata. Luce e riflessi sono quelli della vasca.
const TINTE_IRIDE = { marroni:[.114,.050,.022], nocciola:[.335,.178,.050], verdi:[.162,.258,.135],
  azzurri:[.135,.306,.435], grigi:[.280,.306,.315] };

// probabilità per nazionalità (solo per i valori mancanti)
const GRUPPO = { ITA: 'med', ESP: 'med', GRE: 'med', HUN: 'est', ROU: 'est', SRB: 'est', CRO: 'est', MNE: 'est',
  USA: 'mista', CAN: 'mista', AUS: 'mista', RSA: 'mista', BRA: 'bra', JPN: 'asia', CHN: 'asia', SGP: 'asia' };
const P_PELLE = { med: [5, 25, 35, 30, 5, 0, 0], est: [15, 45, 30, 10, 0, 0, 0], mista: [12, 35, 25, 12, 8, 5, 3], bra: [3, 15, 25, 25, 17, 10, 5],
  asia: [0, 25, 45, 25, 5, 0, 0] };
const P_CAPELLI = { med: { nero: 35, castano_scuro: 40, castano: 17, castano_chiaro: 6, biondo_scuro: 2 },
  est: { nero: 20, castano_scuro: 35, castano: 25, castano_chiaro: 10, biondo_scuro: 7, biondo: 3 },
  mista: { nero: 12, castano_scuro: 22, castano: 24, castano_chiaro: 18, biondo_scuro: 12, biondo: 9, rosso: 3 },
  bra: { nero: 45, castano_scuro: 35, castano: 15, castano_chiaro: 5 }, asia: { nero: 90, castano_scuro: 10 } };
const P_OCCHI = { med: [70, 15, 8, 5, 2], est: [40, 15, 15, 20, 10], mista: [45, 15, 12, 20, 8], bra: [75, 15, 5, 4, 1], asia: [95, 5, 0, 0, 0] };
// Conserva lunghezze e sequenza delle vecchie rose. Alcuni rasati e alcune
// ricrescite senza riferimento fotografico ricevono un taglio individuale.
const TAGLI_BARBA = {nessuna:{nessuna:38,baffi:7,pizzetto:5},
  barba_leggera:{barba_leggera:22,barba_corta:3,barba_piena:3,pizzetto:2}};
const P_BARBA = [50, 30, 15, 5], P_CORPO = [25, 50, 25];

// generatore deterministico (stesso seme = stessi numeri), separato da quello del gioco
function hash(t) { let h = 2166136261; for (const ch of t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function generatore(seme) { let a = hash(seme); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pesca(r, pesi) { const tot = pesi.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < pesi.length; i++) { x -= pesi[i]; if (x < 0) return i; } return pesi.length - 1; }
function pescaChiave(r, tab) { const k = Object.keys(tab); return k[pesca(r, k.map(q => tab[q]))]; }
const CAPELLI_DOC = { nero: 'nero', castano_scuro: 'castano_scuro', castano: 'castano', castano_chiaro: 'castano_chiaro', biondo_scuro: 'biondo_scuro',
  biondo: 'biondo', rosso: 'rosso', grigio: 'grigio', brizzolato: 'grigio', calvo: 'castano' };

// Le schede dei club senza un id federale hanno come id di gioco la posizione
// in rosa. Per il disegno il nome completo resta utilizzabile anche dopo un trasferimento.
function identitaVisiva(g,id) {
  if(g.idAspetto)return g.idAspetto;
  const nome=g.nomeCompleto||g.nomeIntero||g.nome;
  if(nome&&!g.senzaNome&&(!g.id||(g.club&&String(id).startsWith('club-')))){
    return `nome|${g.nazione||''}|${nome.normalize('NFC').trim().toLowerCase()}`;
  }
  return id;
}

const altezzaValida = cm => Number.isFinite(cm) && cm>=140 && cm<=235;
const scalaDaCm = cm => Math.min(1.15,Math.max(.85,cm/192));
const scalaScelta = cm => Math.min(220,Math.max(160,cm))/192;
const morfologiaValida = o => o && altezzaValida(o.altezza) && Number.isFinite(o.peso) && o.peso>0
  && ['spalle','vita','volume','definizione'].every(k=>Number.isFinite(o[k]) && Math.abs(o[k])<=1);

// Nei vecchi profili il disegno comprimeva la differenza di statura al 60%.
// I centimetri documentati permettono di recuperare anche gli estremi tagliati.
export function scalaStatura(p) {
  if(!p) return 1;
  const statura=p.sourceMetadata?.heightScale;
  if(statura?.tipo==='personalizzato' && Number.isFinite(statura.valore)) return scalaScelta(statura.valore);
  if(p.appearanceVersion===1 || p.appearanceVersion===2){
    const fonte=p.sourceMetadata?.heightScale;
    if(fonte?.tipo==='verified'){
      const cm=Number(fonte.valore);
      return altezzaValida(cm)?scalaDaCm(cm):1;
    }
    if(Number.isFinite(p.heightScale)) return scalaDaCm(192*(1+(p.heightScale-1)/.6));
  }
  return Number.isFinite(p.heightScale)?Math.min(1.15,Math.max(.85,p.heightScale)):1;
}

function taglioGenerato(id) {
  return pescaChiave(generatore(`${id}|taglio|v1`),{
    corto:71,medio_mosso:13,medio_liscio:6,medio_riccio:3,lungo_mosso:5,lungo_liscio:2
  });
}

function lunghezzaCiocche(p) {
  // Nei primi profili "corto" era il segnaposto per ogni taglio senza fonte.
  const vecchio=p.appearanceVersion<3 && p.sourceMetadata?.hairStyle?.tipo==='generated';
  const taglio=vecchio?taglioGenerato(p.playerId):(p.hairStyle||'corto');
  const lunghezza=String(taglio).toLowerCase().trim().split(/[ _-]/);
  if(lunghezza.some(t=>t==='lungo'||t==='lunghi')) return 2;
  if(lunghezza.includes('medio')||lunghezza.includes('medi')) return 1;
  return 0;
}

function sfumaturaPelle(id) {
  const r=generatore(`${id}|incarnato|v1`);
  return [2*r()-1,2*r()-1,2*r()-1];
}

export function tonoPelleProfilo(p) {
  // Le schede vecchie possono avere soltanto l'indice, o nessun dato.
  const classe=p.skinTone;
  if(!Number.isInteger(classe)||classe<0||classe>=TONI_PELLE.length)return TONI_PELLE[1];
  const base=TONI_PELLE[classe];
  if(!p.sfumaturaPelle&&!p.playerId)return base;
  const [profondita,rosato,dorato]=p.sfumaturaPelle??sfumaturaPelle(p.playerId);
  // Contiene la sovrapposizione fra classi adiacenti conservando i sottotoni individuali.
  const ampiezza=p.sourceMetadata?.skinTone?.tipo==='verified' ? .22 : .36;
  const vicino=TONI_PELLE[Math.max(0,Math.min(TONI_PELLE.length-1,classe+Math.sign(profondita)))];
  const sottotono=[1+.035*rosato+.016*dorato,1-.043*rosato,1+.065*rosato-.09*dorato];
  return base.map((v,i)=>(v+(vicino[i]-v)*Math.abs(profondita)*ampiezza)*sottotono[i]);
}

function formaAtleta(id,corporatura,indiceMassa) {
  const r=generatore(`${id}|forma|v2`);
  const mandibola=2*r()-1, zigomi=2*r()-1, naso=2*r()-1;
  const variazione=2*r()-1;
  const baseSpalle={snello:-.60,atletico:0,robusto:.60}[corporatura]??0;
  const spalle=Number.isFinite(indiceMassa)
    ? Math.max(-.84,Math.min(.84,(indiceMassa-26)/4.5))+.16*variazione
    : baseSpalle+.40*variazione;
  return [mandibola,zigomi,naso,spalle];
}

// Il disegno dei peli corporei ha un seme proprio, indipendente da barba,
// corporatura e nazionalità. Le varianti modulano la densità e i ciuffi.
function peluriaAtleta(id, esplicita) {
  const r=generatore(`${id}|peli-corpo|v1`);
  const generata=PELURIA[pesca(r,[36,24,18,14,8])];
  return {bodyHair:PELURIA.includes(esplicita)?esplicita:generata,variantePeluria:Math.floor(8*r())};
}

function sopraccigliaAtleta(id) {
  const r=generatore(`${id}|sopracciglia|v2`);
  return [2*r()-1,2*r()-1];
}

// Il corpo segue altezza e peso del giocatore (v2.71, dalle foto mandate da Ale: due centroboa della stessa altezza possono essere asciutti o massicci).
// Il ruolo della scheda sposta poco; conta di più quando il peso non si conosce, e allora vale la media dei pesi veri di quel ruolo nel database, più quanto
// un giocatore può scostarsene (ignoto).
// Peso e altezza informano il volume. Non permettono di dedurre la definizione dei muscoli: quella varia da un giocatore all'altro (muscoli: centro e ampiezza),
// quasi sempre più liscia del modello, che ha gli addominali scolpiti come nessuno nelle foto.
// media: indice peso/altezza² medio per ruolo (portiere, centroboa, posizioni 1, 5, 2 e 4, difensore centrale; 93 giocatori con il peso vero);
// pieno: di quanto deve scostarsi l'indice da 26 per arrivare al fisico più asciutto o più massiccio.
export const FISICO=Object.freeze({ media:Object.freeze([25.3,27.9,25.2,24.9,26.3,24.6,25.3]), pieno:4.5, massaVita:.70, massaVolume:.68, vita:Object.freeze([-.05,.28,-.10,-.10,-.05,-.05,.04]), volume:Object.freeze([-.08,.14,-.04,-.04,.04,.04,.08]), caso:.18, ignoto:.60, muscoli:Object.freeze([-.42,.48]) });
function fisicoAtleta(id,ruolo,indiceMassa,corporatura) {
  const r=generatore(`${id}|fisico|v2`),F=FISICO;
  const limita=x=>Math.max(-1,Math.min(1,x));
  const suo=F.ignoto*(r()+r()-1), massa=limita(Number.isFinite(indiceMassa)?(indiceMassa-26)/F.pieno:((F.media[ruolo]??26)-26)/F.pieno+({snello:-.40,robusto:.44}[corporatura]??0)+suo);
  const vita=limita((F.vita[ruolo]??0)+F.massaVita*massa+F.caso*(2*r()-1));
  const volume=limita((F.volume[ruolo]??0)+F.massaVolume*massa+F.caso*(2*r()-1));
  return [vita,volume,limita(F.muscoli[0]+F.muscoli[1]*(2*r()-1))];
}

// Riflettanza dei peli dell'arcata, sotto la stessa luce della pelle.
const TINTE_SOPRACCIGLIA = {
  nero:[.022,.017,.015], castano_scuro:[.074,.039,.025], castano:[.175,.092,.057],
  castano_chiaro:[.26,.158,.090], biondo_scuro:[.36,.246,.129], biondo:[.50,.383,.216],
  rosso:[.34,.105,.043], grigio:[.32,.305,.286]
};
function tintaSopracciglia(id,colore) {
  const r=generatore(`${id}|pigmento-arcata|v2`);
  const base=TINTE_SOPRACCIGLIA[colore]??TINTE_SOPRACCIGLIA.castano;
  const intensita=.90+.20*r(),calore=.965+.07*r();
  return [base[0]*intensita*calore,base[1]*intensita,base[2]*intensita/calore];
}

export function profiloVisivo(g, codice) {
  const id = g.id || `${codice}-${g.num}-${g.nomeCompleto || g.nome}`;
  const identita=identitaVisiva(g,id);
  // La nuova forma usa un seme separato dai colori e dalle stature della v1.
  const r = generatore(`${identita}|aspetto|v1|0`);
  const gr = GRUPPO[codice] || 'mista', D = g.aspetto || {}, fonte = D.fonte || 'documentato';
  const meta = {};
  const personalizzato=g.carriera&&D.fonte==='editor carriera';
  const tipoFonte=personalizzato?'personalizzato':'verified';
  let alt=Number(g.altezza);
  const misurata=altezzaValida(alt);
  if(misurata) meta.heightScale={tipo:tipoFonte,da:'altezza',valore:alt};
  else {
    // Un valore corrotto in una vecchia scheda non deve risorteggiare i colori.
    const statura=g.altezza?generatore(`${identita}|statura`):r;
    alt=Math.round(192+(statura()+statura()+statura()-1.5)*12);
    meta.heightScale={tipo:'generated'};
  }
  const heightScale=personalizzato&&misurata?scalaScelta(alt):scalaDaCm(alt);
  // corporatura: dall'indice peso/altezza se c'è il peso, altrimenti generata
  let bodyBuild;
  if (g.peso && misurata) { const bmi = g.peso / (g.altezza / 100) ** 2; bodyBuild = bmi < 25.5 ? 'snello' : bmi > 28.5 ? 'robusto' : 'atletico'; meta.bodyBuild = { tipo: 'derived', da: ['altezza', 'peso'], indice: Math.round(bmi * 10) / 10 }; }
  else { bodyBuild = CORPORATURE[pesca(r, P_CORPO)]; meta.bodyBuild = { tipo: 'generated' }; }
  // pelle
  const nomePelle=typeof D.pelle==='string'?D.pelle.trim().toLowerCase().replace(/[_-]+/g,' '):'';
  let skinTone;
  if (PELLI.includes(nomePelle)) { skinTone = PELLI.indexOf(nomePelle); meta.skinTone = { tipo: tipoFonte, fonte }; }
  else { skinTone = pesca(r, P_PELLE[gr]); meta.skinTone = { tipo: 'generated', da: 'nazionalità' }; }
  // capelli (colore e taglio)
  let hairColor;
  if (D.capelli && CAPELLI_DOC[D.capelli]) { hairColor = CAPELLI_DOC[D.capelli]; meta.hairColor = { tipo: tipoFonte, fonte }; }
  else { hairColor = pescaChiave(r, P_CAPELLI[gr]); meta.hairColor = { tipo: 'generated', da: 'nazionalità' }; }
  const taglioNoto=D.taglio||(D.capelli==='calvo'?'rasato':null);
  const hairStyle=taglioNoto||taglioGenerato(identita);
  meta.hairStyle=taglioNoto?{tipo:tipoFonte,fonte}:{tipo:'generated'};
  // barba
  const indiceBarba=BARBE.indexOf(D.barba);
  // Il generatore storico consumava un'estrazione anche per i baffi che
  // ancora non riconosceva. Manteniamo la sequenza dei successivi colori.
  const estratta=indiceBarba<0 || indiceBarba>=P_BARBA.length ? BARBE[pesca(r,P_BARBA)] : D.barba;
  let beardStyle=indiceBarba>=0 ? D.barba : estratta;
  if(indiceBarba<0 && TAGLI_BARBA[estratta]){
    beardStyle=pescaChiave(generatore(`${identita}|taglio-barba|v2`),TAGLI_BARBA[estratta]);
  }
  meta.beardStyle=indiceBarba>=0 ? {tipo:tipoFonte,fonte} : {tipo:'generated'};
  // Colore leggibile nei primi piani.
  let eyeColor;
  if (D.occhi) { eyeColor = D.occhi; meta.eyeColor = { tipo: tipoFonte, fonte }; }
  else { eyeColor = OCCHI[pesca(r, P_OCCHI[gr])]; meta.eyeColor = { tipo: 'generated', da: 'nazionalità' }; }
  meta.formaViso={tipo:'generated'};
  // Per i giocatori reali restano le proporzioni tarate sulle misure documentate.
  // Una misura dell'editor varia per ogni chilo, anche agli estremi del cursore.
  const indiceBase=personalizzato?26:meta.bodyBuild.indice;
  const forma=formaAtleta(identita,bodyBuild,indiceBase);
  const fisico=fisicoAtleta(identita,g.ruolo,indiceBase,bodyBuild);
  const origine=personalizzato&&morfologiaValida(D.morfologiaOrigine)?D.morfologiaOrigine:null;
  let gonfiaScelta;
  if(personalizzato&&misurata&&Number.isFinite(g.peso)){
    const indiceOrigine=origine?origine.peso/(origine.altezza/100)**2:26;
    const scarto=g.peso/(alt/100)**2-indiceOrigine;
    // Un indice di massa superiore o inferiore di 7 punti percorre il 71% della
    // distanza residua dal limite della mesh. L'avvicinamento non ha un gradino.
    const massa=scarto/Math.hypot(7,scarto);
    const adatta=base=>base+massa*(massa<0?1+base:1-base);
    const rilievoBase=origine?(indiceOrigine>28.5?.003:0):.001;
    gonfiaScelta=rilievoBase+massa*(massa<0?rilievoBase:.003-rilievoBase);
    forma[3]=adatta(origine?.spalle??forma[3]);
    fisico[0]=adatta(origine?.vita??.88*fisico[0]);
    fisico[1]=adatta(origine?.volume??.88*fisico[1]);
  }
  meta.fisico={tipo:'generated',da:Number.isFinite(meta.bodyBuild.indice)?['ruolo','altezza','peso']:['ruolo','corporatura generata']};
  if(Number.isFinite(D.definizione)){
    fisico[2]=origine&&Math.round(100*origine.definizione)===D.definizione?origine.definizione:Math.max(-1,Math.min(1,D.definizione/100));
    meta.definizione={tipo:'personalizzato',fonte};
  }
  const coloreArcata=CAPELLI_DOC[D.sopracciglia];
  meta.tintaSopracciglia=coloreArcata?{tipo:tipoFonte,fonte}:{tipo:'generated',da:'colore dei capelli'};
  const peliCorpo=peluriaAtleta(identita,D.peluria);
  meta.bodyHair=PELURIA.includes(D.peluria)?{tipo:tipoFonte,fonte}:{tipo:'generated'};
  meta.sfumaturaPelle={tipo:'generated',da:'classe di carnagione'};
  const tatuaggi=tatuaggiAtleta(D);
  const posizioneTatuaggio=ZONE_TATUAGGIO.includes(D.posizioneTatuaggio)?D.posizioneTatuaggio:'braccio_sinistro';
  return { playerId: id, modelBaseId: MODELLO_BASE, appearanceVersion: VERSIONE_ASPETTO, heightScale, bodyBuild, skinTone, sfumaturaPelle:sfumaturaPelle(identita), eyeColor, hairColor, hairStyle, beardStyle, ...peliCorpo, forma,
    ...(gonfiaScelta!=null?{gonfiaScelta}:{}), tatuaggi, posizioneTatuaggio, tatuaggio:tatuaggi[posizioneTatuaggio]??'nessuno',
    fisico, sopracciglia:sopraccigliaAtleta(identita), tintaSopracciglia:tintaSopracciglia(identita,coloreArcata||hairColor), sourceMetadata: meta };
}

// La geometria individuale distingue anche compagni con la stessa pelle, barba e
// corporatura. Il profilo di una persona è identico nel club e nella nazionale.
export function profiliSquadra(rosa, codice) {
  for (const g of rosa) g.profilo=profiloVisivo(g,g.nazione||codice);
  return rosa;
}

// valori per il disegno (corpo.js)
export function valoriDisegno(p) {
  const peli=PELURIA.includes(p.bodyHair) && Number.isInteger(p.variantePeluria)
    ? p : peluriaAtleta(p.playerId,p.bodyHair??(p.playerId?undefined:'glabro'));
  const tipo=PELURIA.indexOf(peli.bodyHair);
  const peluria=tipo>0 ? 8*tipo+Math.max(0,Math.min(7,peli.variantePeluria)) : 0;
  // La mesh neutra ha già una corporatura da pallanuotista. Le coordinate
  // della scheda sono tratti individuali, non percentuali di volume:
  // sul torace si sommano larghezza delle spalle, coste e muscoli.
  const [mandibola,zigomi,naso,spalle]=p.forma??formaAtleta(p.playerId,p.bodyBuild,p.sourceMetadata?.bodyBuild?.indice);
  const [vita,muscoli,definizione]=p.fisico??fisicoAtleta(p.playerId,undefined,p.sourceMetadata?.bodyBuild?.indice,p.bodyBuild);
  return { tatuaggi:p.tatuaggi??tatuaggiAtleta(p), tatuaggio:p.tatuaggio??'nessuno', posizioneTatuaggio:p.posizioneTatuaggio??'braccio_sinistro',
    ciocche:lunghezzaCiocche(p), peluria, tono: tonoPelleProfilo(p), capelli: CAPELLI[p.hairColor] || CAPELLI.castano, barba: Math.max(0,BARBE.indexOf(p.beardStyle)),
    gonfia: p.gonfiaScelta??(p.bodyBuild==='robusto' ? .003 : 0), scala: scalaStatura(p),
    forma:[mandibola,zigomi,naso,spalle*(spalle<0 ? .75 : .55)],
    fisico:[.20+vita*(vita<0 ? .30 : .42),muscoli*(muscoli<0 ? .66 : .62),definizione],
    iride:TINTE_IRIDE[p.eyeColor]??TINTE_IRIDE.marroni, sopracciglia:p.sopracciglia??sopraccigliaAtleta(p.playerId),
    tintaSopracciglia:p.tintaSopracciglia??tintaSopracciglia(p.playerId,p.hairColor) };
}

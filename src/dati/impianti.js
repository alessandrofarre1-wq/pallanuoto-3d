// Impianti generici e piscine italiane. La descrizione distingue le ricostruzioni dall’arena di fantasia.
export const IMPIANTI=Object.freeze([
  Object.freeze({ id:'mare', nome:'Sul mare', descrizione:'All’aperto su una punta sul mare, di giorno' }),
  Object.freeze({ id:'sera', nome:'Di sera', descrizione:'All’aperto vicino al mare, con i fari accesi' }),
  Object.freeze({ id:'palazzetto', nome:'Palazzetto', descrizione:'Piscina coperta di città, finestre alte e travi d’acciaio' }),
  Object.freeze({ id:'arena', nome:'Grande arena', descrizione:'Coperta, gradinate tutto intorno, luci di scena e maxischermo' }),
  Object.freeze({ id:'stadio', nome:'Stadio del nuoto', descrizione:'All’aperto, grandi tribune su tutti i lati e la città dietro' }),
  Object.freeze({ id:'storica', nome:'Piscina storica', descrizione:'Coperta, con la volta, il lucernario e i finestroni ad arco' }),
  Object.freeze({ id:'foro-italico', nome:'Foro Italico · piscina coperta', descrizione:'Roma, sala storica dei mosaici del Palazzo delle Terme' }),
  Object.freeze({ id:'stadio-roma', nome:'Stadio del Nuoto · Roma', descrizione:'Foro Italico, vasca all’aperto tra le tribune e i pini' }),
  Object.freeze({ id:'bianchi', nome:'Bruno Bianchi · Trieste', descrizione:'Centro federale coperto, sette oblò su un lato, pontone e zona tuffi' }),
  Object.freeze({ id:'monumentale', nome:'Stadio Monumentale · Torino', descrizione:'Vasca coperta con torre dei tuffi centrale, volta e gradinate bianche sui due lati' }),
  Object.freeze({ id:'scandone', nome:'Felice Scandone · Napoli', descrizione:'Fuorigrotta, tribune in pietra chiara e testata vetrata con il tabellone' }),
  Object.freeze({ id:'sciorba', nome:'Sciorba · Genova', descrizione:'Vasca con copertura telescopica parzialmente aperta sulla Val Bisagno' }),
  Object.freeze({ id:'sella', nome:'Sella del Diavolo · Cagliari', descrizione:'Campo di fantasia in mare aperto sotto il promontorio, con pontili galleggianti' }),
  Object.freeze({ id:'su-siccu', nome:'Su Siccu · Cagliari', descrizione:'Ricostruzione della piscina storica della Rari Nantes affacciata sul porto' }),
]);
export const IMPIANTO_PREDEFINITO='mare';
const ID=new Set(IMPIANTI.map(i=>i.id));
export const impiantoValido=id=>ID.has(id);
export const nomeImpianto=id=>(IMPIANTI.find(i=>i.id===id)||IMPIANTI[0]).nome;

// Tipo della piscina di casa di ogni club (piscine in dati/club.json). Recco resta nella piscina di sempre, ispirata a Punta
// Sant'Anna; le piscine all'aperto senza mare giocano di sera, come si gioca d'estate e nei recuperi infrasettimanali.
export const IMPIANTO_CLUB=Object.freeze({
  PRO:'mare', BRE:'palazzetto', SAV:'sera', POS:'scandone', TRI:'bianchi', QUI:'mare', DEA:'palazzetto', RVN:'sera',
  OLR:'palazzetto', CNA:'scandone', ORT:'sera', TEL:'sera', CHI:'mare', LAZ:'storica',
  OLY:'sera', JAD:'mare', SAB:'palazzetto', HAN:'storica', RAD:'palazzetto', ORA:'palazzetto', BAR:'mare', MLA:'sera',
  NOV:'arena', SPL:'mare', FTC:'storica', MAR:'mare', PAN:'stadio', STE:'palazzetto',
});

// Scelta per la partita: competizione e fase decidono le grandi occasioni (Final Four e Europei nella grande arena, Mondiali e
// Olimpiadi nello stadio del nuoto), nei campionati e nei gironi dei club si gioca nella piscina della squadra di casa. La carriera
// (v1.48) passa la sua competizione vera; un'altra gara con una nazionale di casa gira fra i sei tipi (sempre lo stesso per la stessa).
export function impiantoPartita({ tipo=null, fase=null, casa=null, scelta=null }={}){
  if(tipo==='champions'&&['semifinali','finale','bronzo'].includes(fase)) return 'arena';
  if(tipo==='mondiali'||tipo==='olimpiadi') return 'stadio';
  if(tipo==='europei') return 'arena';
  if(tipo&&casa&&IMPIANTO_CLUB[casa]) return IMPIANTO_CLUB[casa];
  if(tipo&&casa){
    let h=0; for(const c of String(casa)) h=(h*31+c.charCodeAt(0))>>>0;
    return IMPIANTI[h%6].id;  // le nazionali conservano i sei impianti delle partite salvate
  }
  return impiantoValido(scelta)?scelta:IMPIANTO_PREDEFINITO;
}

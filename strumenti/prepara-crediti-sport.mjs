// Rigenera il solo indice pubblico. I testi, i nomi dei file audio e i dati
// individuali dei cataloghi di partenza non sono necessari nella pagina Crediti.
import { readFileSync, writeFileSync } from 'node:fs';
import { notizieMercato } from '../src/telecronaca/dati/mercato-pregara.js';
const radice = new URL('../src/', import.meta.url);
const leggi = path => JSON.parse(readFileSync(new URL(path, radice), 'utf8'));
const storiche = leggi('telecronaca/dati/schede-storiche.json').schede;
const servizi = leggi('telecronaca/dati/audio-pregara.json').clips.filter(c => c.phase === 'servizio');
const club = leggi('dati/club.json').club;
const nomi = new Map([...leggi('dati/squadre.json').squadre, ...club].map(s => [s.codice, s.nome]));
const fontiClub = club.map(c => ({titolo:c.nome, url:c.fonte.url}));
const atleti = new Map(Object.values(leggi('dati/rose-db.json').tutti).flat().map(g=>[g.id,g.nomeIntero]));
const mercato = notizieMercato.map(c => {
  const [codice,id] = c.subjectIds[0].split(':');
  const giocatore = atleti.get(id), squadra = nomi.get(codice), url = new URL(c.fonti[0]);
  if (!giocatore || !squadra || url.origin !== 'https://total-waterpolo.com' || url.search || url.hash)
    throw Error('Fonte di mercato da verificare: ' + c.id);
  return {titolo:giocatore+' · '+squadra,url:url.href};
});
const editori = {
  'www.omegatiming.com':'OMEGA Timing', 'api.worldaquatics.com':'World Aquatics',
  'www.sportresult.com':'SportResult', 'waterpolo.sportresult.com':'SportResult',
  'wp2018bcn.microplustiming.com':'Microplus', 'len.microplustimingservices.com':'Microplus', 'split2022.microplustimingservices.com':'Microplus',
  'olympics.com':'Olympics.com', 'www.olympedia.org':'Olympedia', 'www.worldaquatics.com':'World Aquatics',
  'championsleague.europeanaquatics.org':'European Aquatics', 'championsleague.len.eu':'European Aquatics',
  'www.federnuoto.it':'Federazione Italiana Nuoto', 'en.wikipedia.org':'Wikipedia', 'it.wikipedia.org':'Wikipedia',
  'www.ilcentro.it':'Il Centro', 'waterpololegends.blogspot.com':'Water Polo Legends', 'www.swimbiz.it':'Swimbiz',
  'www.repubblica.it':'la Repubblica', 'total-waterpolo.com':'Total Waterpolo',
  'www.pianeta-sport.net':'Pianeta Sport', 'www.rarinantes.sv.it':'Rari Nantes Savona',
  'waterpolo360news.com':'Waterpolo 360', 'swimswam.com':'SwimSwam',
  'www.waterpoloplanet.com':'Water Polo Planet', 'www.waterpolopeople.com':'Waterpolo People', 'www.wpdworld.com':'Waterpolo Development World',
  'www.nuoto.com':'Nuoto.com', 'www.oasport.it':'OA Sport',
  'www.pao1908.com':'Panathinaikos A.O.', 'www.anbrescia.it':'AN Brescia', 'www.romavnpallanuoto.com':'Roma Vis Nova', 'sslazionuoto.it':'S.S. Lazio Nuoto',
  'europeanaquatics.org':'European Aquatics', 'ea.microplustimingservices.com':'Microplus',
};
const edizioni = {
  parigi:'Giochi di Parigi 2024', singapore:'Mondiali di Singapore 2025', doha:'Mondiali di Doha 2024',
  fukuoka:'Mondiali di Fukuoka 2023', zagabria:'Europei di Croazia 2024', spalato:'Europei di Spalato 2022',
  barcellona:'Europei di Barcellona 2018', eindhoven:'Europei di Eindhoven 2012',
};
const clubGioco = new Map(fontiClub.map(s => [s.url,s.titolo]));
const articoli = new Map();
for (const s of [...storiche, ...servizi]) for (const originale of s.fonti) {
  const copia = originale.match(/^https:\/\/web\.archive\.org\/web\/\d+(?:id_)?\/(https?:\/\/.+)$/);
  const url = new URL(copia ? copia[1] : originale);
  // Unica scheda di provenienza interna: i ruoli di Cagliari sono accreditati
  // in chiaro nella sezione storica. Nessun collegamento al repository.
  if (url.hostname === 'github.com') continue;
  const editore = editori[url.hostname];
  const parametriGara = ['c','g','t','gr','s1','s2','st','sch','curDayWeb'];
  if (editore === 'World Aquatics' && url.searchParams.get('disciplines') === 'WP') {
    parametriGara.push('disciplines');
    if (/^\/competitions\/\d+\/[^/]+\/results$/.test(url.pathname)) parametriGara.push('event','unit');
  }
  if (!editore || url.username || url.password || (!copia && url.protocol !== 'https:')
      || [...url.searchParams.keys()].some(k => !parametriGara.includes(k))) throw Error('Fonte sportiva da verificare: ' + url.hostname);
  if (editore === 'Wikipedia') url.hash=''; // Ogni edizione ha una sola pagina per più turni.
  const chiave = url.href;
  const riferimento = copia ? originale : chiave;
  let fonte = articoli.get(riferimento);
  if (!fonte) {
    fonte = {editore,url:copia ? originale : chiave,schede:[], percorso:decodeURIComponent(url.pathname), chiave};
    articoli.set(riferimento,fonte);
  }
  fonte.schede.push(s);
}

const gruppi = new Map();
for (const {editore,url,schede,percorso,chiave} of articoli.values()) {
  const s = schede.find(s => s.squadre?.length===2) || schede[0];
  const torn = Object.keys(edizioni).find(k => schede.some(c => (c.id+'_'+c.episodio).includes(k)));
  const coppaClub = ['European Aquatics','Microplus'].includes(editore) && schede.some(c => c.competizione === 'champions');
  const refertoMondiale = editore === 'World Aquatics' && (chiave.includes('/fina/events/') || chiave.includes('/results?'));
  const nazionali = !coppaClub && (['SportResult','Microplus','OMEGA Timing','Olympics.com','Olympedia'].includes(editore) || refertoMondiale);
  const italiana = editore==='Federazione Italiana Nuoto' && (chiave.includes('/campionato-a1-maschile/') || chiave.includes('#/tabellino/'));
  const tabellino = nazionali || italiana || coppaClub && (chiave.includes('#/') || /\/(?:PBP|STA)_/i.test(percorso) || /\.pdf(?:$|[?#])/i.test(chiave));
  const editoriale = !tabellino && schede.find(c => c.titoliFonti && (!c.riscontro || c.phase === 'servizio') && c.fonti.includes(url));
  const torneo = editore === 'Olympedia' && s.data.startsWith('2016-') ? 'Giochi di Rio 2016' : edizioni[torn];
  const gruppo = editoriale ? 'Interviste e cronache di gara' : nazionali ? torneo || 'Tornei internazionali'
    : coppaClub ? 'Champions League' : italiana ? 'Serie A1' : editore==='Wikipedia' ? 'Pagine delle competizioni e dei club' : 'Cronache e archivi';
  const anno = Number(s.data.slice(0,4)), inizio = anno - (Number(s.data.slice(5,7)) < 8 ? 1 : 0);
  const stagione = !editoriale && (italiana || coppaClub) && !chiave.includes('#/rankings') ? ' '+inizio+'–'+String(inizio+1).slice(-2) : '';
  const nome = gruppo+stagione+' · '+editore;
  let titolo;
  if (editoriale) titolo = editoriale.titoliFonti[editoriale.fonti.indexOf(url)];
  else if (editore === 'Wikipedia') titolo = clubGioco.get(chiave) || percorso.split('/wiki/')[1].replaceAll('_',' ');
  else if (chiave.includes('#/rankings')) titolo = 'Classifica dei gironi';
  else if (nazionali || coppaClub || italiana) {
    const squadre = s.squadre.map(c => nomi.get(c) || c).join(' – ');
    const data = s.dataRiferimento==='stagione conclusa' ? '' : s.data.split('-').reverse().join('.');
    titolo = [squadre, data, /\/PBP_/i.test(percorso) ? 'Cronologia delle azioni' : ''].filter(Boolean).join(' · ');
  } else if (editore === 'la Repubblica') titolo = 'Il calendario del centenario della Rari Nantes Cagliari';
  else if (editore === 'Rari Nantes Savona') titolo = 'Storia della Rari Nantes Savona · Copia d’archivio';
  else {
    const leaf = percorso.replace(/\/$/,'').split('/').pop().replace(/\.(html|pdf)$/i,'').replace(/^(\d+|\d+[.-]\d+)[ -]*/,'').replaceAll('-',' ').trim();
    titolo = leaf && leaf!=='storia' ? leaf[0].toUpperCase()+leaf.slice(1) : editore+' · '+(s.stagione || s.data.slice(0,4));
  }
  if (!gruppi.has(nome)) gruppi.set(nome,{nome,contributo:editoriale?'Articoli sui precedenti fra le squadre. Le dichiarazioni di atleti e tecnici sono raccontate in italiano dai telecronisti.':editore==='Olympedia'?'Risultati e azioni degli incontri olimpici.':nazionali?'Tabellini ufficiali del torneo maschile.':coppaClub?'Risultati, classifiche e referti delle partite di coppa.':italiana?'Referti federali del campionato e dei playoff.':editore==='Wikipedia'?'Riscontri su stagioni, risultati e storia delle squadre.':'Cronache e documenti citati nelle storie dei telecronisti.',fonti:[]});
  gruppi.get(nome).fonti.push({titolo,url});
}
const alfabeto = (a,b) => a.localeCompare(b,'it');
const archivio = [...gruppi.values()].sort((a,b)=>alfabeto(a.nome,b.nome));
for (const gruppo of archivio) gruppo.fonti.sort((a,b)=>alfabeto(a.titolo,b.titolo) || alfabeto(a.url,b.url));
const file = new URL('dati/crediti-referti.json',radice);
const json = JSON.stringify({club:fontiClub,mercato,archivio},null,1)+'\n';
if (process.argv.includes('--check')) {
  if (readFileSync(file,'utf8')!==json) throw Error('Indice dei crediti sportivi da aggiornare');
} else writeFileSync(file,json);

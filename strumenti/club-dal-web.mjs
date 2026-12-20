// Club della Serie A1 e della Champions League 2026-27 (v1.45, Ale 20/12: «facciamo così, creiamo altre due competizioni. Uno è il
// campionato italiano di A1 e l'altro è la Champions League ... devi andare online a prenderti le info»).
//
// Due passi:
//  1. node strumenti/club-dal-web.mjs --estrai=<cartella>   legge le pagine Wikipedia scaricate (testo «action=raw», un file per club:
//     <CODICE>.wiki o it-<CODICE>.wiki, più de-GER.wiki per Hannover) e scrive dati-sorgente/club-2026-27.json con le rose come sono
//     nelle fonti (nome, nazionalità, ruolo, numero) e la stagione indicata dalla pagina;
//  2. node strumenti/club-dal-web.mjs                        dalle rose in dati-sorgente e dal database delle nazionali (rose-db.json)
//     scrive src/dati/club.json.
//
// METODO (parole semplici):
//  - chi gioca anche in nazionale ed è nel database di Ale si riconosce dal nome (e dalla nazionalità) e porta nel club le sue
//    statistiche, il ruolo e la mano del database: nel file resta solo il suo identificativo;
//  - gli altri hanno statistiche STIMATE uguali per ruolo, dal livello del club (stesso metodo delle convocazioni europee senza dati:
//    nessuna differenza individuale inventata). Il livello viene dai risultati veri: classifica della Serie A1 2025-26 per i club
//    italiani, piazzamento nel girone della Champions League 2026-27 per gli altri;
//  - la forza del club (partite simulate e valutazione nei menu) è la valutazione dei suoi 14 riportata sulla scala del ranking delle
//    nazionali con la stessa retta che lega valutazione e ranking delle 24 nazionali.
import fs from 'node:fs';
import { registerHooks } from 'node:module';

const SORGENTE = new URL('../dati-sorgente/club-2026-27.json', import.meta.url);
const USCITA = new URL('../src/dati/club.json', import.meta.url);

// ---------- i club: nomi, colori sociali e impianti (Wikipedia), livello dai risultati ----------
// a1: posto nella Serie A1 2025-26 (0 = promossa dalla A2); cl: girone e posto finale nella fase a gironi della Champions League 2026-27
export const META = [
  { codice: 'PRO', nome: 'Pro Recco', citta: 'Recco', nazione: 'ITA', piscina: 'Polo Natatorio della Sciorba', colori: ['#5BC2F0', '#FFFFFF'], a1: 1, cl: ['B', 1], pagina: 'it:Pro_Recco_Waterpolo_1913' },
  { codice: 'BRE', nome: 'AN Brescia', citta: 'Brescia', nazione: 'ITA', piscina: 'Centro Natatorio Mompiano', colori: ['#1E6FC2', '#FFFFFF'], a1: 2, cl: ['B', 3], pagina: 'it:Associazione_Nuotatori_Brescia' },
  { codice: 'SAV', nome: 'RN Savona', citta: 'Savona', nazione: 'ITA', piscina: 'Piscina Carlo Zanelli', colori: ['#E30613', '#FFFFFF'], a1: 3, pagina: 'it:Rari_Nantes_Savona' },
  { codice: 'POS', nome: 'CN Posillipo', citta: 'Napoli', nazione: 'ITA', piscina: 'Piscina Felice Scandone', colori: ['#C8102E', '#1E8C45'], a1: 4, pagina: 'it:Circolo_Nautico_Posillipo_(pallanuoto)' },
  { codice: 'TRI', nome: 'Pallanuoto Trieste', citta: 'Trieste', nazione: 'ITA', piscina: 'Polo Natatorio Bruno Bianchi', colori: ['#161384', '#FFFFFF'], a1: 5, pagina: 'it:Pallanuoto_Trieste' },
  { codice: 'QUI', nome: 'SC Quinto', citta: 'Genova', nazione: 'ITA', piscina: 'Piscina Marco Paganuzzi', colori: ['#FFFFFF', '#E30613'], a1: 6, pagina: 'it:Sporting_Club_Quinto' },
  { codice: 'DEA', nome: 'De Akker Bologna', citta: 'Bologna', nazione: 'ITA', piscina: 'Piscina Carmen Longo', colori: ['#191970', '#E30613'], a1: 7, pagina: 'it:De_Akker_Team' },
  { codice: 'RVN', nome: 'Roma Vis Nova', citta: 'Roma', nazione: 'ITA', piscina: 'Stadio del Nuoto di Monterotondo', colori: ['#F2C500', '#8B1A1A'], a1: 8, pagina: 'it:Società_Sportiva_Roma_Vis_Nova_Pallanuoto' },
  { codice: 'OLR', nome: 'Olympic Roma', citta: 'Roma', nazione: 'ITA', piscina: 'Piscina Valco San Paolo', colori: ['#A52A2A', '#FFA500'], a1: 9, pagina: 'it:Training_Academy_Olympic_Roma' },
  { codice: 'CNA', nome: 'Canottieri Napoli', citta: 'Napoli', nazione: 'ITA', piscina: 'Piscina Felice Scandone', colori: ['#E6002E', '#FEE66C'], a1: 10, pagina: 'it:Circolo_Canottieri_Napoli_(pallanuoto)' },
  { codice: 'ORT', nome: 'CC Ortigia', citta: 'Siracusa', nazione: 'ITA', piscina: 'Piscina Paolo Caldarella', colori: ['#0B6238', '#FFFFFF'], a1: 11, pagina: 'it:Circolo_Canottieri_Ortigia_1928' },
  { codice: 'TEL', nome: 'Telimar Palermo', citta: 'Palermo', nazione: 'ITA', piscina: 'Piscina del CUS Palermo', colori: ['#1F4FA3', '#D7262E'], a1: 12, pagina: 'it:Telimar_Palermo' },
  { codice: 'CHI', nome: 'Chiavari Nuoto', citta: 'Chiavari', nazione: 'ITA', piscina: 'Piscina Mario Ravera', colori: ['#228B22', '#1F3FB0'], a1: 0, pagina: 'it:Associazione_Sportiva_Chiavari_Nuoto' },
  { codice: 'LAZ', nome: 'Lazio Nuoto', citta: 'Roma', nazione: 'ITA', piscina: 'Piscina Le Cupole', colori: ['#87CEEB', '#FFFFFF'], a1: 0, pagina: 'it:Società_Sportiva_Lazio_Nuoto' },
  { codice: 'OLY', nome: 'Olympiacos', citta: 'Pireo', nazione: 'GRE', piscina: 'Piscina Papastrateio', colori: ['#D7182A', '#FFFFFF'], cl: ['A', 1], pagina: 'it:Olympiakos_Syndesmos_Filathlon_Pireos_(pallanuoto)' },
  { codice: 'JAD', nome: 'Jadran Herceg Novi', citta: 'Herceg Novi', nazione: 'MNE', piscina: null, colori: ['#F2C500', '#1F3F9A'], cl: ['A', 2], pagina: 'it:Plivački_vaterpolo_klub_Jadran' },
  { codice: 'SAB', nome: 'CN Sabadell', citta: 'Sabadell', nazione: 'ESP', piscina: null, colori: ['#161384', '#FFFFFF'], cl: ['A', 3], pagina: 'it:Club_Natació_Sabadell_(pallanuoto_maschile)' },
  { codice: 'HAN', nome: 'Waspo 98 Hannover', citta: 'Hannover', nazione: 'GER', piscina: null, colori: ['#1C4FA0', '#F5D000'], cl: ['A', 4], pagina: 'de:Deutsche_Wasserballnationalmannschaft' },
  { codice: 'RAD', nome: 'Radnički Kragujevac', citta: 'Kragujevac', nazione: 'SRB', piscina: 'Sportski Centar Park', colori: ['#E30613', '#FFFFFF'], cl: ['B', 2], pagina: 'it:Vaterpolo_klub_Radnički_Kragujevac' },
  { codice: 'ORA', nome: 'CSM Oradea', citta: 'Oradea', nazione: 'ROU', piscina: 'Piscina Ioan Alexandrescu', colori: ['#D7262E', '#1F3F9A'], cl: ['B', 4], pagina: 'it:Clubul_Sportiv_Municipal_Oradea_(pallanuoto)' },
  { codice: 'BAR', nome: 'Atlètic-Barceloneta', citta: 'Barcellona', nazione: 'ESP', piscina: null, colori: ['#0E3B8C', '#E8C547'], cl: ['C', 1], pagina: 'it:Club_Natació_Atlètic_Barceloneta' },
  { codice: 'MLA', nome: 'HAVK Mladost', citta: 'Zagabria', nazione: 'CRO', piscina: null, colori: ['#F2C500', '#1F3F9A'], cl: ['C', 2], pagina: 'it:Hrvatski_akademski_vaterpolski_klub_Mladost' },
  { codice: 'NOV', nome: 'Novi Beograd', citta: 'Belgrado', nazione: 'SRB', piscina: null, colori: ['#E60707', '#021FC2'], cl: ['C', 3], pagina: 'it:Vaterpolo_klub_Novi_Beograd' },
  { codice: 'SPL', nome: 'Jadran Split', citta: 'Spalato', nazione: 'CRO', piscina: null, colori: ['#2424AC', '#E42019'], cl: ['C', 4], pagina: 'it:Vaterpolski_klub_Jadran_(Spalato)' },
  { codice: 'FTC', nome: 'Ferencváros', citta: 'Budapest', nazione: 'HUN', piscina: null, colori: ['#008736', '#FFFFFF'], cl: ['D', 1], pagina: 'it:Ferencvárosi_Torna_Club_(pallanuoto)' },
  { codice: 'MAR', nome: 'CN Marseille', citta: 'Marsiglia', nazione: 'FRA', piscina: 'Piscine Jean Alezard', colori: ['#161384', '#F6DE14'], cl: ['D', 2], pagina: 'it:Cercle_des_Nageurs_de_Marseille' },
  { codice: 'PAN', nome: 'Panathinaikos', citta: 'Atene', nazione: 'GRE', piscina: 'Centro Acquatico Olimpico', colori: ['#00843D', '#FFFFFF'], cl: ['D', 3], pagina: 'it:Panathinaikos_Water_Polo_Club' },
  { codice: 'STE', nome: 'Steaua București', citta: 'Bucarest', nazione: 'ROU', piscina: null, colori: ['#1F3F9A', '#D7262E'], cl: ['D', 4], pagina: 'it:Clubul_Sportiv_al_Armatei_Steaua_București_(pallanuoto)' },
];
// livello di base delle statistiche stimate (stessa scala della forza 60-92 delle nazionali, base 57 = forza 60): A1 dal posto 2025-26
// (68 al primo, un punto in meno per posto, 56 alle promosse), Champions dal posto nel girone (67, 65, 63, 61); vale il più alto
const LIVELLO_CL = { 1: 67, 2: 65, 3: 63, 4: 61 };
export const livello = m => Math.max(m.a1 != null ? (m.a1 ? 68 - (m.a1 - 1) : 56) : 0, m.cl ? LIVELLO_CL[m.cl[1]] : 0);

// ---------- passo 1: estrazione dalle pagine ----------
// codici ISO e nomi per esteso che alcune pagine usano al posto del codice sportivo
const ISO = { HRV: 'CRO', GRC: 'GRE', DEU: 'GER', NLD: 'NED', SVN: 'SLO', ZAF: 'RSA', CHE: 'SUI', PRT: 'POR', ITALIA: 'ITA', CROAZIA: 'CRO', MALTA: 'MLT',
  SERBIA: 'SRB', AUSTRIA: 'AUT', AUSTRALIA: 'AUS', 'PAESI BASSI': 'NED' };
const codiceNazione = c => ISO[c] || c;
const pulisci = s => s.replace(/<ref[^>]*\/>|<ref.*?<\/ref>/gs, '').replace(/'''?/g, '').trim();
function nomeDa(v) {
  const m = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/.exec(v);
  const link = m ? m[1].replace(/\s*\([^)]*\)\s*$/, '').trim() : null, testo = m ? (m[2] || m[1]).replace(/\s*\([^)]*\)\s*$/, '').trim() : pulisci(v);
  return { nome: testo, link: link && link !== testo ? link : null };
}
function rosaItaliana(testo) {
  const righe = testo.split('\n'); let inizio = -1, livelloTitolo = 0, stagione = null;
  for (let i = 0; i < righe.length; i++) {
    const m = /^(=+)\s*Rosa(?: maschile)?(?: (\d{4}[-/]\d{4})| attuale)?\s*\1\s*$/i.exec(righe[i].trim());
    if (m && !/femminile/i.test(righe[i])) { inizio = i; livelloTitolo = m[1].length; stagione = m[2] ? m[2].replace('/', '-') : 'attuale'; break; }
  }
  if (inizio < 0) return null;
  const giocatori = [];
  for (let i = inizio + 1; i < righe.length; i++) {
    const t = righe[i].trim(), h = /^(=+)[^=].*\1$/.exec(t);
    if ((h && h[1].length <= livelloTitolo) || /\{\{Pallanuotista in rosa\/fine/.test(t)) break;
    const m = /\{\{Pallanuotista in rosa\|(.*)\}\}/.exec(t); if (!m) continue;
    const par = {}; for (const pezzo of m[1].split(/\|(?![^[]*\]\])/)) { const k = pezzo.indexOf('='); if (k > 0) par[pezzo.slice(0, k).trim()] = pezzo.slice(k + 1).trim(); }
    const { nome, link } = nomeDa(par.nome || '');
    if (!nome || giocatori.some(g => g.nome === nome)) continue;      // la stessa riga ripetuta nella pagina (succede: Bustos al Barceloneta)
    giocatori.push({ nome, ...(link ? { link } : {}), nazione: codiceNazione((par.nazione || '').toUpperCase()), ruolo: (par.ruolo || '').toUpperCase() || null, num: parseInt(par['n°'], 10) || null });
  }
  return { stagione, giocatori };
}
function rosaHannover(testo) {
  // tabella della nazionale tedesca (Nr. / Name / Verein): solo i giocatori del Waspo 98 Hannover
  const blocchi = testo.split('|-').map(b => b.split('\n').map(r => r.replace(/^\|/, '').trim()).filter(Boolean));
  return { stagione: 'nazionale tedesca (pagina senza data)', giocatori: blocchi.filter(b => b.length >= 2 && /Hannover/.test(b.at(-1))).map(b => ({ ...nomeDa(b.at(-2)), nazione: 'GER', ruolo: null, num: null })) };
}
function estrai(cartella) {
  const club = {};
  for (const m of META) {
    const [lingua, titolo] = m.pagina.split(':');
    const file = [`${cartella}/it-${m.codice}.wiki`, `${cartella}/${m.codice}.wiki`, `${cartella}/de-GER.wiki`].find(f => fs.existsSync(f) && (m.codice !== 'HAN') === !f.endsWith('de-GER.wiki'));
    if (!file) throw new Error(`Pagina mancante per ${m.codice}`);
    const r = m.codice === 'HAN' ? rosaHannover(fs.readFileSync(file, 'utf8')) : rosaItaliana(fs.readFileSync(file, 'utf8'));
    if (!r || !r.giocatori.length) throw new Error(`Rosa non trovata per ${m.codice} in ${file}`);
    club[m.codice] = { url: `https://${lingua}.wikipedia.org/wiki/${encodeURIComponent(titolo)}`, stagione: r.stagione, giocatori: r.giocatori };
    console.log(`${m.codice}: ${r.giocatori.length} giocatori, rosa ${r.stagione}`);
  }
  const dati = { fonte: 'Wikipedia (it, de), pagine dei club consultate il 20 dicembre 2026; squadre e gironi da «Serie A1 2026-2027 (pallanuoto maschile)» e «2026–27 European Aquatics Champions League».', consultato: '2026-12-20', club };
  fs.writeFileSync(SORGENTE, JSON.stringify(dati, null, 1) + '\n');
}

// ---------- passo 2: dati del gioco ----------
const norma = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[ıİ]/g, 'i').replace(/[đĐ]/g, 'd').replace(/[łŁ]/g, 'l').replace(/[øØ]/g, 'o')
  .toLowerCase().replace(/[^a-z\s-]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
// nomi greci e diminutivi: la stessa persona può comparire come «Giannis» o «Ioannis», «Manos» o «Emmanouil»
const DIMINUTIVI = { giannis: 'ioannis', zannis: 'ioannis', manos: 'emmanouil', manolis: 'emmanouil', vangelis: 'evangelos', kostas: 'konstantinos',
  spyros: 'spyridon', nikos: 'nikolaos', stelios: 'stylianos', panos: 'panagiotis', dimos: 'dimitrios', takis: 'dimitrios', aggelos: 'angelos', max: 'maxwell', sam: 'samuel' };
const canonico = (s, dj = 'dj') => norma(String(s || '').replace(/[đĐ]/g, dj)).split(' ').map(w => DIMINUTIVI[w] || w);
const chiave = s => canonico(s).sort().join(' ');
const PARTICELLE = new Set(['di', 'de', 'del', 'della', 'dei', 'da', 'van', 'von', 'der', 'dos', 'das', 'le', 'la']);
function cognomeDa(nome) {
  const t = nome.split(/\s+/); let i = t.length - 1;
  while (i > 1 && PARTICELLE.has(t[i - 1].toLowerCase())) i--;
  return t.slice(i).join(' ');
}
// ruolo della fonte → ruolo del gioco (0 portiere, 1 centroboa, 2-5 ali e mezzi, 6 punto/difensore centrale); gli attaccanti senza
// lato si distribuiscono in ordine sui quattro posti del perimetro
const PERIMETRO = [4, 5, 2, 3];
function costruisci() {
  const hook = registerHooks({ load(url, context, next) {
    if (url.includes('/src/') && url.endsWith('.json')) return { format: 'module', shortCircuit: true, source: 'export default ' + fs.readFileSync(new URL(url), 'utf8') };
    return next(url, context);
  } });
  return Promise.all([import('../src/dati/rose.js'), import('../src/dati/rose-db.json')]).then(([R, { default: DB }]) => {
    hook.deregister();
    const fonte = JSON.parse(fs.readFileSync(SORGENTE, 'utf8'));
    // indice del database: tutti i giocatori delle 24 nazionali
    const tuttiDb = Object.entries(DB.tutti).flatMap(([naz, P]) => P.map(g => ({ ...g, naz })));
    const perChiave = new Map(); for (const g of tuttiDb) for (const k of new Set([chiave(g.nomeIntero), chiave(g.nomeCompleto)])) { const a = perChiave.get(k) || []; a.push(g); perChiave.set(k, a); }
    function trova(p) {
      const varianti = [p.nome, p.link].filter(Boolean);
      // 1. nome completo uguale (con đ scritta «dj» o «d»), oppure i primi due nomi («Lucas Andrade De Oliveira» = «Lucas Andrade»)
      for (const v of varianti) for (const k of [chiave(v), canonico(v, 'd').sort().join(' '), canonico(v).slice(0, 2).sort().join(' ')]) {
        const a = (perChiave.get(k) || []); const s = a.filter(g => g.naz === p.nazione); if (s.length === 1) return s[0]; if (a.length === 1 && k !== canonico(v).slice(0, 2).sort().join(' ')) return a[0]; }
      for (const v of varianti) {
        // stesso cognome e stessa iniziale del nome (anche dopo i diminutivi), nella stessa nazionale; Irwing/Irving e simili restano fuori
        const t = canonico(v), cogn = canonico(cognomeDa(v)).join(' '), iniziale = t[0][0];
        const a = tuttiDb.filter(g => g.naz === p.nazione && canonico(g.nome.replace(/ \S+\.$/, '')).join(' ') === cogn && canonico(g.nomeIntero)[0][0] === iniziale);
        if (a.length === 1) return a[0];
      }
      // 3. stesso cognome e il nome della fonte è uno dei nomi del database («Darian Luncan» = «Iosif-Darian Luncan»), anche in un'altra nazionale
      for (const v of varianti) {
        const t = canonico(v, 'd'), cogn = canonico(cognomeDa(v), 'd').join(' ');
        const a = tuttiDb.filter(g => { const n = canonico(g.nomeIntero, 'd'); return n.slice(-cogn.split(' ').length).join(' ') === cogn && n.slice(0, -1).includes(t[0]); });
        const s = a.filter(g => g.naz === p.nazione); if (s.length === 1) return s[0]; if (a.length === 1) return a[0];
      }
      return null;
    }
    // retta valutazione → ranking delle nazionali (minimi quadrati)
    const punti = R.squadre.map(s => [R.ratingSquadra(s.codice), s.forza]);
    const mx = punti.reduce((a, p) => a + p[0], 0) / punti.length, my = punti.reduce((a, p) => a + p[1], 0) / punti.length;
    const pendenza = punti.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / punti.reduce((a, p) => a + (p[0] - mx) ** 2, 0), scarto = my - pendenza * mx;
    const club = [], riassunto = [];
    for (const m of META) {
      const F = fonte.club[m.codice]; if (!F) throw new Error(`Rosa mancante per ${m.codice}: rifare --estrai`);
      const base = livello(m), usati = new Set(); let perimetro = 0;
      const giocatori = F.giocatori.map(p => {
        const g = trova(p);
        if (g && !usati.has(g.id)) { usati.add(g.id); return { db: g.id, naz: g.naz, ...(p.num ? { num: p.num } : {}) }; }
        const r = p.ruolo, ruolo = r === 'P' ? 0 : r === 'CB' ? 1 : (r === 'D' || r === 'CV') ? 6 : PERIMETRO[perimetro++ % 4];
        return { nome: cognomeDa(p.nome), nomeIntero: p.nome, nazione: p.nazione || m.nazione, ruolo, ...(p.num ? { num: p.num } : {}) };
      });
      // Hannover: la fonte nomina solo tre giocatori; i posti mancanti restano senza nome (da completare con una rosa ufficiale)
      if (m.codice === 'HAN') for (const ruolo of [0, 0, 1, 6, 4, 5, 2, 3, 4, 5, 6, 1].slice(0, Math.max(0, 15 - giocatori.length)))
        giocatori.push({ nome: `Waspo ${giocatori.length + 1}`, nomeIntero: 'Nome da completare', nazione: 'GER', ruolo, senzaNome: true });
      const voce = { codice: m.codice, nome: m.nome, citta: m.citta, nazione: m.nazione, piscina: m.piscina, colori: m.colori,
        competizioni: { ...(m.a1 != null ? { a1: true } : {}), ...(m.cl ? { champions: m.cl[0] } : {}) }, livello: base,
        fonte: { url: F.url, rosa: F.stagione }, giocatori };
      club.push(voce);
    }
    // forza: valutazione dei 14 (stessa scelta del gioco) riportata sulla scala del ranking
    const dati = { _nota: 'Generato da strumenti/club-dal-web.mjs: non modificare a mano.', fonte: fonte.fonte, consultato: fonte.consultato,
      metodo: 'Giocatori del database delle nazionali riconosciuti per nome: statistiche, ruolo e mano dal database. Gli altri: statistiche stimate uguali per ruolo dal livello del club (risultati veri). Forza: valutazione dei 14 sulla retta valutazione-ranking delle nazionali.',
      retta: { pendenza: +pendenza.toFixed(4), scarto: +scarto.toFixed(2) }, club };
    for (const c of dati.club) {
      const v = R.ratingLista(R.listaPartita(R.giocatoriClub(c)));
      c.forza = Math.max(55, Math.min(95, Math.round(pendenza * v + scarto)));
      riassunto.push(`${c.codice} ${c.nome}: ${c.giocatori.length} giocatori (${c.giocatori.filter(g => g.db).length} dal database), valutazione ${v}, forza ${c.forza}, rosa ${c.fonte.rosa}`);
    }
    fs.writeFileSync(USCITA, JSON.stringify(dati) + '\n');
    console.log(`retta: forza = ${pendenza.toFixed(3)} × valutazione + ${scarto.toFixed(1)}\n` + riassunto.join('\n'));
  });
}

const arg = process.argv.find(a => a.startsWith('--estrai='));
if (arg) estrai(arg.slice(9)); else await costruisci();

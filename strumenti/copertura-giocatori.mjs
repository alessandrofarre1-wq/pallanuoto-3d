import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'vite';
import { rapportoProtagonisti } from './protagonisti.mjs';
import { creaFrasiNomi } from '../src/telecronaca/nomi.js';
import { selezionaSchede } from '../src/telecronaca/storico.js';
import { creaScalettaPregara } from '../src/telecronaca/pregara.js';
import { profiloGiocatore } from '../src/telecronaca/profili-giocatori.js';

const leggi = async nome => JSON.parse(await readFile(new URL('../src/telecronaca/dati/'+nome+'.json',import.meta.url)));
const [nomi, interpretati, schede, registrazioni, pregara] = await Promise.all(
  ['nomi-audio-v121','nomi-interpretati','schede-storiche','audio-storico','audio-pregara'].map(leggi));
async function incisioniPresenti(clips) {
  const presenti = [];
  for (const clip of clips) {
    if (!clip.text || !clip.url || !(clip.duration > 0)) continue;
    const file = await stat(new URL('../public/' + clip.url,import.meta.url)).catch(() => null);
    if (file?.isFile() && file.size > 0 && (!clip.bytes || file.size === clip.bytes)) presenti.push(clip);
  }
  return presenti;
}
const [nomiUdibili, storieUdibili, prepartita] = await Promise.all([
  incisioniPresenti([...nomi.clips,...interpretati.clips].filter(c => !c.delivery || c.delivery === 'ricezione')),
  incisioniPresenti(registrazioni.clips), incisioniPresenti(pregara.clips.filter(c=>c.phase==='servizio')),
]);
const al = new Date().toISOString().slice(0,10);
const vite = await createServer({logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null}});
const richiesto = process.argv.find(arg=>arg.startsWith('--squadra='))?.slice(10).toUpperCase();
const righe = [];
async function preparaRapporto() {
  const {squadre,club,tutti,rosa} = await vite.ssrLoadModule('/src/dati/rose.js');
  const elenco = [...squadre,...club];
  const teams = new Map(elenco.map(s => [s.codice,{codice:s.codice,rosa:tutti(s.codice)}]));
  const attive = new Map();
  const nuove = new Set([...schede.schede,...prepartita].filter(s => s.titoliFonti).map(s => s.id));
  function annota(identity,id) {
    if (!attive.has(identity)) attive.set(identity,new Set());
    attive.get(identity).add(id);
  }
  const coppie = new Set([...schede.schede,...prepartita].filter(s=>s.squadre.length===2 && s.squadre.every(c=>teams.has(c)))
    .map(s => [...s.squadre].sort().join('/')));
  for (const coppia of coppie) {
    const avversarie = coppia.split('/').map(c=>teams.get(c));
    const {storiche} = selezionaSchede({schedeStoriche:schede,audioStorico:{clips:storieUdibili},
      nazionali:squadre.map(s=>s.codice),club:club.map(s=>s.codice),al,
      teams:avversarie});
    for (const s of storiche) {
      if (s.matchEligible && s.storia.giocatore && s.storia.squadreIncontro?.slice().sort().join('/')===coppia)
        annota(s.storia.giocatore,s.id);
    }
    for (const presa of prepartita.filter(c=>[...c.squadre].sort().join('/')===coppia)) {
      const persone = [...(presa.duello || []).map(p=>p.squadra+':'+p.id),...(presa.giocatore?[presa.giocatore]:[])];
      if (!persone.length) continue;
      const piano=creaScalettaPregara({teams:avversarie,al},{clips:[presa],storiche});
      if (piano.cues.some(c=>c.episodio?.id===presa.id)) for (const identity of persone) annota(identity,presa.id);
    }
  }
  if (process.argv.includes('--protagonisti')) {
    return rapportoProtagonisti({elenco,teams,rosa,archivio:await leggi('precedenti-documentati'),
      attive,registrazioni:[...storieUdibili,...prepartita],al,squadra:richiesto});
  }
  const chiamate = creaFrasiNomi({teams:[...teams.values()],manifest:{clips:nomiUdibili}});
  const fileNomi = new Map(nomiUdibili.map(c => [c.phraseId || c.id,c]));
  const voci = new Map();
  for (const p of chiamate) {
    if (p.event === 'pass' && (!p.delivery || p.delivery === 'ricezione' && !voci.has(p.subject.id))) {
      voci.set(p.subject.id,fileNomi.get(p.clipId));
    }
  }
  for (const {codice,nome} of elenco) {
    const team = teams.get(codice);
    for (const giocatore of team.rosa.filter(p => !p.senzaNome)) {
      const identity = codice+':'+giocatore.id, profilo = profiloGiocatore({squadra:codice,giocatore,al});
      const multigara = profilo.filter(g=>teams.has(g.avversaria)).reduce((n,g)=>n+g.contributi.filter(c=>c.gare>=2).length,0);
      const referti = profilo.flatMap(g=>g.referti);
      righe.push({squadra:codice,nomeSquadra:nome,id:giocatore.id,nome:giocatore.nomeIntero || giocatore.nome,
        portiere:giocatore.ruolo===0,multigara,nomeInciso:voci.has(identity),referti:referti.length,
        gol:referti.reduce((tot,r)=>tot+(r.gol || 0),0),parate:referti.reduce((tot,r)=>tot+(r.parate || 0),0),
        letture:[...(attive.get(identity) || [])],nuove:[...(attive.get(identity) || [])].filter(id=>nuove.has(id))});
    }
  }

}

let protagonisti;
try { protagonisti = await preparaRapporto(); } finally { await vite.close(); }
const selezione = righe.filter(r=>!richiesto || r.squadra===richiesto);
if (protagonisti) {
  process.stdout.write(protagonisti);
} else if (!selezione.length) {
  throw Error('Nessuna squadra corrente con questo codice.');
} else if (process.argv.includes('--json')) {
  process.stdout.write(JSON.stringify(selezione,null,2)+'\n');
} else {
  const conta = gruppo => {
    const persone = condizione => new Set(gruppo.filter(condizione).map(r=>r.id)).size;
    return [persone(()=>true),persone(r=>r.nomeInciso),persone(r=>r.referti),persone(r=>r.multigara),persone(r=>r.letture.length),persone(r=>r.nuove.length)];
  };
  console.log('# Copertura dei giocatori');
  console.log('\nNazionali e club delle rose correnti. Il nome inciso è verificato nel repertorio della gara. Un referto contiene almeno una prestazione identificata. La colonna multigara conta chi ha gol o parate documentati in almeno due referti della stessa edizione contro la medesima avversaria. Un racconto personale ha un MP3 integrale, un protagonista convocabile e un incontro identificabile fra le due avversarie. L’ultima colonna conta le persone con almeno un racconto che riporta i titoli delle fonti nei Crediti. Un giocatore può comparire per il club e per la nazionale. Nel totale la stessa identità conta una sola volta.\n');
  console.log('| Squadra | Giocatori | Nome inciso | Con referto | Con statistica multigara documentata | Con racconto personale | Con racconto e titoli delle fonti |');
  console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const nome of new Set(selezione.map(r=>r.nomeSquadra))) {
    console.log('| '+[nome,...conta(selezione.filter(r=>r.nomeSquadra===nome))].join(' | ')+' |');
  }
  console.log('| **Totale persone distinte** | '+conta(selezione).join(' | ')+' |');
  if (process.argv.includes('--mancanti')) {
    console.log('\n## Giocatori ancora da approfondire\n');
    for (const r of selezione.filter(r=>!r.letture.length).sort((a,b)=>a.squadra.localeCompare(b.squadra)
      || b.referti-a.referti || a.nome.localeCompare(b.nome,'it'))) {
      console.log('- '+r.squadra+' · '+r.nome+' · '+r.referti+' referti individuali');
    }
  }
}

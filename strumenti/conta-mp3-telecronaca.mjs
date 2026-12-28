// Conta per URL e contenuto. Due eventi possono esporre lo stesso MP3,
// anche con soggetti diversi o un secondo pezzo nella stessa chiamata.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';
import { catalogoPartita } from '../src/telecronaca/catalogo-partita.js';
import { applicaCurazione } from '../src/telecronaca/editoriale.js';
import { indiceComposizioni } from '../src/telecronaca/composizioni.js';
import { eligiblePhrase, selectPhrase } from '../src/telecronaca/selettore.js';
import { createMemory } from '../src/telecronaca/memoria.js';
import { isGoalEvent, compositionWindowMs, pausaFraIncisioni } from '../src/telecronaca/regia.js';
import { selezionaSchede, schedaStoricaAmmessa } from '../src/telecronaca/storico.js';
import { fileAttivabiliPregara } from './conta-mp3-pregara.mjs';

const root = new URL('../', import.meta.url);
const option = key => process.argv.find(s => s.startsWith(key+'='))?.slice(key.length+1);
const al = option('--al') || '2026-12-27';
const vecchia = process.argv.includes('--v222');
const dati = nome => JSON.parse(readFileSync(new URL('src/telecronaca/dati/'+nome+'.json',root)));
const { azioniDecisive, nomiConAzione, vociSquadre } = vecchia
  ? { azioniDecisive:dati('azioni-decisive'), nomiConAzione:dati('nomi-e-azioni') }
  : await import('../src/telecronaca/dati/voci-di-gara.js');
const manifest=dati('audio-v123');
const audioStorico=dati('audio-storico'), schedeStoriche=dati('schede-storiche'), pregara=dati('audio-pregara');
const pacco = { manifest, catalog:dati('frasi-audio-v123'), diretta:dati('diretta207'), bordovasca:dati('bordovasca'),
  azioni:dati('azioni-live218'), bordocampo:dati('diretta-estesa218'), raccordi:dati('raccordi218'), azioniDecisive,
  nomi:dati('nomi-audio-v121'), nomiInterpretati:dati('nomi-interpretati'), nomiConAzione, vociSquadre };
const server=await createServer({ server:{middlewareMode:true,hmr:false,watch:null}, appType:'custom',logLevel:'error' });
let categorie, regia, leggende;
try {
  const {squadre,club,tutti}=await server.ssrLoadModule('/src/dati/rose.js');
  ({LEGGENDE:leggende}=await server.ssrLoadModule('/src/dati/leggende.js'));
  ({REGIA:regia}=await server.ssrLoadModule('/src/telecronaca/avvio.js'));
  const squadra=t=>({...t,rosa:tutti(t.codice)});
  categorie={nazionali:squadre.map(squadra),club:club.map(squadra),leggende:leggende.map(squadra)};
} finally { await server.close(); }
const squadre=Object.values(categorie).flat();
const catalogo=catalogoPartita({...pacco,teams:squadre});
const perId=new Map(catalogo.manifest.clips.map(c=>[c.phraseId||c.id,c]));
const perTesto=new Map(catalogo.manifest.clips.map(c=>[JSON.stringify([c.speaker,c.text,c.audioId??null]),c]));
const registrazione=p=>perId.get(p.clipId||p.id)||perTesto.get(JSON.stringify([p.speaker,p.text,p.audioId??null]));
const durata=p=>registrazione(p).duration*1000;
const frasi=applicaCurazione(catalogo.phrases), nomiPerPregara=new Map();
const tutto=new Map([...catalogo.manifest.clips,...audioStorico.clips,...pregara.clips,...(vecchia?[]:dati('fischi-archiviati').clips)].map(c=>[c.url,c]));
for (const c of tutto.values()) {
  const bytes=readFileSync(new URL('public/'+c.url,root));
  assert.ok(c.url.endsWith('.mp3') && c.duration>0 && c.bytes===bytes.length,c.id);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256,c.id);
}
// I soli tipi emessi dall’adapter o collegati al suo dispatch come alternative.
const tipi=new Set([
  'goal','save','ordinary_foul','offensive_foul','exclusion','penalty_awarded','timeout','replay','period_end','match_end',
  'pass','shot','shot_lob','shot_beduina','post','crossbar','second_personal_foul','third_personal_foul','penalty_saved',
  'period_start','sprint_won','equalizer','lead_change','deficit_reduced','maximum_lead','scoring_run','penalty_goal',
  'shootout_start','shootout_goal','shootout_save','shootout_win','shot_clock_low','match_end_draw','interception','steal',
  'center_steal','block','shot_clock_violation','corner_awarded','throw_in','goalkeeper_restart','substitution_completed',
  'player_returned','simultaneous_exclusions','simulation_warning','advantage_played','shootout_missed','goal_under_arm',
  'shot_timing_disruption','shot_wide',
]);
const rilasci=new Set(['shot','shot_lob','shot_beduina','shot_timing_disruption']);
const tempiMorti=new Set(['replay','timeout','period_end','period_start','match_end','match_end_draw','shootout_start','shootout_win']);
const registro=new Map(), categorieFile=new Map(), cautele=new Set();
const fuoriReplay=new Set(), inCampo=new Set(), battute=new Set(), battuteCampo=new Set();
const raccordiFisici=new Set(pacco.raccordi.clips.map(c=>c.url));
function aggiungi(p, singola) {
  const c=registrazione(p);
  assert.ok(c && c.text===p.text && c.speaker===p.speaker,p.id);
  registro.set(c.url,c);
  if (!categorieFile.has(c.url)) {
    const categoria=c.event==='player_name' ? c.delivery?.endsWith('_nominale')?'azioni nominative':'nomi'
      : c.url.includes('/raccordi') || p.raccordo?.posizione==='dettaglio' ? 'raccordi'
      : c.speaker==='analyst'?'commento tecnico':'azioni e situazioni';
    categorieFile.set(c.url,categoria);
  }
  const inAzione = !tempiMorti.has(p.event) && (p.speaker==='play_by_play' || p.event==='pass' ||
    p.event==='save' && p.requiredFacts?.includes('save.heldConfirmed'));
  if(p.event!=='replay') fuoriReplay.add(c.url);
  if(inAzione) inCampo.add(c.url);
  // Solo notizie autonome riproducibili prima di un replay. L'intero pack dei
  // raccordi resta fuori, anche nei casi in cui un'apertura sia grammaticalmente autonoma.
  if(singola && p.event!=='replay' && p.kind!=='player_name' && !raccordiFisici.has(c.url) && !p.raccordo
      && categorieFile.get(c.url)!=='raccordi') {
    battute.add(c.url);
    if(inAzione) battuteCampo.add(c.url);
  }
}
function evento(p,q) {
  const facts=[...new Set([...(p.requiredFacts||[]),...(q?.requiredFacts||[])])];
  const subjectIds={};
  for(const frase of [p,q]) if(frase?.subject) subjectIds[frase.subject.role]=frase.subject.id;
  return {type:p.event,facts,subjectIds,alternativeTypes:[],context:{phase:p.event==='replay'?'replay':'live',
    score:[12,1],state:'play',shotClock:28,replay:{remainingMs:10000}}};
}
const mem=createMemory({seed:1});
function sola(p) {
  if(!tipi.has(p.event)) return false;
  if(p.speaker==='analyst' && isGoalEvent({type:p.event}) && regia.preferReplayAnalysis
    && (p.editorialKind!=='analysis'||!p.requiredFacts.includes('goal.confirmed')||p.requiredFacts.length<2)) return false;
  return selectPhrase({phrases:[p],event:evento(p),memory:mem,now:0,config:regia,speaker:p.speaker})?.phrase === p;
}
for(const p of frasi) {
  if(p.kind==='player_name' && p.event==='pass' && (!p.delivery || p.delivery==='ricezione')) nomiPerPregara.set(p.subject.id,registrazione(p));
  if(!sola(p)) continue;
  if(rilasci.has(p.event) && durata(p)>1400) {cautele.add(registrazione(p).url);continue;}
  aggiungi(p,true);
}
const alternative=indiceComposizioni(frasi);
const chiuse=new Set(frasi.filter(p=>p.raccordo?.posizione==='dettaglio'||p.kind==='player_name'&&p.delivery==='gol').map(p=>registrazione(p).url));
for(const p of frasi) {
  if(!regia.composeCalls||!chiuse.size) break;
  if(p.kind==='player_name'||p.kind==='azione_con_nome'||!registro.has(registrazione(p).url)||!sola(p)||rilasci.has(p.event)) continue;
  for(const [a,b] of alternative(p)) {
    if(a!==p || !chiuse.has(registrazione(b).url)) continue;
    const e=evento(a,b);
    if(a.event!==b.event||a.speaker!==b.speaker||!eligiblePhrase(a,e,mem,0,regia,[]).ok||!eligiblePhrase(b,e,mem,0,regia,[],true).ok) continue;
    if(durata(a)+pausaFraIncisioni(a,b)+durata(b)>compositionWindowMs(e)) continue;
    aggiungi(b,false);
    chiuse.delete(registrazione(b).url);
  }
}
const codici=xs=>xs.map(t=>t.codice);
const argStorie={audioStorico,schedeStoriche,leggende,al,nazionali:codici(categorie.nazionali),club:codici(categorie.club)};
for(const categoria of Object.values(categorie)) for(const [i,t] of categoria.entries()) for(const u of categoria.slice(i+1)) {
  const teams=[t,u].map(team=>({...team,players:team.rosa.map(p=>({identity:team.codice+':'+p.id,excluded:false}))}));
  const {clips,storiche}=selezionaSchede({...argStorie,teams});
  for(const [index,c] of clips.entries()) {
    if(registro.has(c.url)) continue;
    const storia=storiche[index];
    const holder=teams.flatMap(s=>s.players).find(p=>p.identity===storia.storia.giocatore);
    if(!schedaStoricaAmmessa(storia,{teams,historyWindow:'quiet',phase:'live',state:'play',ball:{holder}},[],60000)) continue;
    registro.set(c.url,c);
    categorieFile.set(c.url,'schede con fonti');
    for(const group of [fuoriReplay,inCampo,battute,battuteCampo]) group.add(c.url);
  }
}
const pre=fileAttivabiliPregara({categorie,manifest:pregara,nomi:nomiPerPregara,al});
for(const p of pre) assert.ok(tutto.has(p) && !registro.has(p),p);
const contatori=iter=>{const out={};for(const k of iter)out[k]=(out[k]||0)+1;return out;};
const ammessiDallaCurazione=new Set(frasi.map(p=>registrazione(p).url));
const archiviate=manifest.clips.filter(c=>!ammessiDallaCurazione.has(c.url));
function presentiNeiLog(file) {
  const path=new URL(file,root);
  if(!existsSync(path)) return null;
  const lette=new Set();
  for(const {calls} of JSON.parse(gunzipSync(readFileSync(path)))) for(const c of calls) {
    for(const url of c.urls) if(registro.has(url)) lette.add(url);
  }
  return lette.size;
}
const testoAutonomo = url => registro.get(url).text.normalize('NFC').toLocaleLowerCase('it').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const testiAutonomi = new Set([...battute].map(testoAutonomo));
const testiInVasca = new Set([...battuteCampo].map(testoAutonomo));
const distintiSha=new Set([...registro.values()].map(c=>c.sha256));
const rel={al,edizione:vecchia?'v222':'v228',cataloghiFisici:tutto.size,rose:Object.fromEntries(Object.entries(categorie).map(([nome,rose])=>[nome,rose.length])),
  diretta:registro.size,contenutiAudioDistinti:distintiSha.size,perCategoria:contatori(categorieFile.values()),
  confermatiAncheNeiLogV222:presentiNeiLog('docs/verifiche/v222/diretta/partite-dopo.json.gz'),
  fondoPrudenteInVasca:inCampo.size,disponibiliFuoriDagliEventiReplay:fuoriReplay.size,soloEventoReplay:registro.size-fuoriReplay.size,
  battuteAutonomeFuoriReplay:battute.size,testiAutonomiFuoriReplay:testiAutonomi.size,testiAutonomiInVasca:testiInVasca.size,battuteAutonomeInVasca:battuteCampo.size,
  battuteAutonomePerCategoria:contatori([...battute].map(u=>categorieFile.get(u))),
  soloPregaraAttivabili:pre.size,totaleConPregara:registro.size+pre.size,
  mancantiDaDiecimila:Math.max(0,10000-distintiSha.size),mancantiBattuteAutonome:Math.max(0,10000-battute.size),
  esclusiDallaDiretta:tutto.size-registro.size,esclusiAncheDalPregara:tutto.size-registro.size-pre.size,
  rimastiSenzaCoppia:[...chiuse].filter(u=>!registro.has(u)).length,archiviateCurazioneBase:archiviate.length,
  rilascioLungoSenzaAltraVia:[...cautele].filter(u=>!registro.has(u)).length,prepartitaPerFase:contatori([...pre].map(u=>tutto.get(u).phase))};
console.log(JSON.stringify(rel,null,2));
if(option('--rapporto')) writeFileSync(option('--rapporto'),JSON.stringify(rel,null,2)+'\n');
assert.equal(distintiSha.size,registro.size,'due URL condividono il contenuto MP3');
assert.ok(distintiSha.size>=Number(option('--minimo')??(vecchia?0:10000)),'MP3 di partita sotto soglia: '+distintiSha.size);
assert.ok(battute.size>=Number(option('--minimo-battute')??0),'Battute autonome fuori replay sotto soglia: '+battute.size);

assert.ok(testiAutonomi.size >= Number(option('--minimo-testi') ?? 0), 'Testi autonomi distinti fuori replay: '+testiAutonomi.size);

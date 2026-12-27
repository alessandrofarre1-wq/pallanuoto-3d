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
  const {squadre,club,rosa}=await server.ssrLoadModule('/src/dati/rose.js');
  ({LEGGENDE:leggende}=await server.ssrLoadModule('/src/dati/leggende.js'));
  ({REGIA:regia}=await server.ssrLoadModule('/src/telecronaca/avvio.js'));
  const squadra=t=>({...t,rosa:rosa(t.codice)});
  categorie={nazionali:squadre.map(squadra),club:club.map(squadra),leggende:leggende.map(squadra)};
} finally { await server.close(); }

const risultati = new Set(dati('punteggi-di-gara').clips.map(c => c.id));
const campioni = [['ITA','HUN'],['PRO','BRE'],['ESP','CRO'],['GRE','AUS'],['LEG_RECCO','LEG_PARTIZAN']];
const tutti = Object.values(categorie).flat();
const nazionali = categorie.nazionali.map(s=>s.codice);
const unione = new Map(), comuni = new Set(), squadreTest = new Map();
for (const pair of campioni) {
  const teams=pair.map(id=>tutti.find(s=>s.codice===id)); if(teams.some(t=>!t))continue;
  const {manifest}=catalogoPartita({...pacco,teams,schedeStoriche,audioStorico,nazionali,al});
  const base=manifest.clips.filter(c=>!risultati.has(c.id));
  const size=clips=>clips.reduce((n,c)=>n+c.bytes,0);
  for(const c of base)unione.set(c.url,c);
  squadreTest.set(pair.join('/'),base);
  const bytes=size(base), perPunteggio=size(manifest.clips.filter(c=>risultati.has(c.id))),medie=Object.fromEntries(['player_name','historical_note','goal'].map(e=>[e,size(base.filter(c=>c.event===e))]));
  console.log('PESO_ROSA',JSON.stringify({squadre:pair,clip:base.length,byteBase:bytes,baseMiB:bytes/1048576,bytePunteggiTotale:perPunteggio,indici:manifest.clips.length,gruppi:medie}));
}
console.log('PESO_UNIONE', [...unione.values()].reduce((s,c)=>s+c.bytes,0)/1048576);

const rows=[];
for(const group of Object.values(categorie)) for(const [index,t] of group.entries()) for(const u of group.slice(index+1)) {
  const {manifest}=catalogoPartita({...pacco,teams:[t,u],schedeStoriche,audioStorico,nazionali,al});
  const base=manifest.clips.filter(c=>!risultati.has(c.id));
  const size=base.reduce((acc,c)=>acc+c.bytes,0);
  rows.push({squadre:t.codice+'/'+u.codice, convocati:[t.rosa.length,u.rosa.length],clip:base.length, byteBase:size, baseMiB:size/1048576});
}
rows.sort((a,b)=>a.byteBase-b.byteBase);
console.log('PESO_LIMITI',JSON.stringify({coppie:rows.length,minimo:rows[0],massimo:rows.at(-1),mediana:rows[Math.floor(rows.length/2)]}));

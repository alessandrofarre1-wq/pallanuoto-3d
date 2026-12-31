// Il gioco e le prove caricano gli stessi cataloghi dopo l'attivazione delle voci.
import { frasiPrestazioni } from '../prestazioni.js';
import prestazioni from './prestazioni.json' with { type: 'json' };
import decisive from './azioni-decisive.json' with { type: 'json' };
import sequenze from './sequenze-in-acqua.json' with { type: 'json' };
import gol from './gol-in-diretta.json' with { type: 'json' };
import tiri from './tiri-e-parate.json' with { type: 'json' };
import tecnica from './tecnica-in-acqua.json' with { type: 'json' };
import fischi from './falli-e-superiorita.json' with { type: 'json' };
import punteggi from './punteggi-di-gara.json' with { type: 'json' };
import nomi from './nomi-e-azioni.json' with { type: 'json' };
import esclusioni from './esclusioni-con-nome.json' with { type: 'json' };
import tiratori from './esiti-del-tiratore.json' with { type: 'json' };
import portieri from './portieri-in-diretta.json' with { type: 'json' };
export { default as vociSquadre } from './squadre-in-diretta.json' with { type: 'json' };

const generali = [decisive, sequenze, gol, tiri, tecnica, fischi, punteggi, {clips:prestazioni.clips,phrases:frasiPrestazioni(prestazioni.clips)}];
export const azioniDecisive = { phrases: generali.flatMap(c => c.phrases), clips: generali.flatMap(c => c.clips) };
export const nomiConAzione = { clips: [nomi, esclusioni, tiratori, portieri].flatMap(c => c.clips) };

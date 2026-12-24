// La scheda Tattica in pausa: vale subito per la squadra in acqua. Il disegno e le frasi stanno in tattica-vista.js.
import { caricaPersonale, copiaSchema, numeroPosizione } from './schemi.js';
import { scelti as sceltiUomo } from './uomo-in-piu.js';
import { game, other } from './stato.js';
import { pericoloTiro } from './ia.js';
import { scegliZona } from './zona-mista.js';
import { disegnaTattica, lavagna, pianiProposti, pianoScelto, spiega } from './tattica-vista.js';

let scheda='attacco';
export const schedaTattica=()=>scheda;
export function mostraScheda(nuova){ scheda=nuova; }
export const haUomoInPiu=team=>game.possTeam===team&&(other(team)?.players.some(p=>p.excluded)||false);

const alPosto=n=>n===1?'all’1':`al ${n}`;
const compitiUomo=fase=>fase.palla?`La palla va ${alPosto(numeroPosizione(fase.palla,true))}.`:'';
function uomoInPiu(team,schema){
  const base={posti:schema.superiorita,palla:0},uomo=team.uomo,fasi=uomo?.schema.fasi,fase=fasi?.[uomo.fase]||base;
  return {
    voci:[...sceltiUomo().map((s,i)=>({valore:i,nome:s.nome,attiva:uomo?.schema.id===s.id})),{valore:3,nome:'Base, senza schema',attiva:!uomo}],
    disegno:lavagna({schema,superiorita:true,team,faseSup:fase,precedente:uomo?.fase>0?fasi[uomo.fase-1].posti:null}),
    sotto:fasi?.length>1?`Movimento ${uomo.fase+1} di ${fasi.length}`:'',
    testo:spiega(uomo?.schema.nome||'Base, senza schema',compitiUomo(fase))
  };
}
export function renderTattichePausa(team){
  const schema=team.schema||copiaSchema('arco');
  disegnaTattica(document.getElementById('tattichePausa'),{ scheda, schema, team, uomo:haUomoInPiu(team)?uomoInPiu(team,schema):null,
    piani:pianiProposti(schema,caricaPersonale()),
    difesa:team.difesaBase??team.defPlay,      // con l'emergenza in corso resta in evidenza la difesa scelta
    zona:team.zonaScelta||0, zonaDelGioco:scegliZona({...team,players:team.players,zonaScelta:0,zona:null},pericoloTiro), emergenza:team.emergenza===1?1:3 });
}
export { pianoScelto };

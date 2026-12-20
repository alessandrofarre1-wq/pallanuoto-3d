import { HW } from './costanti.js';
import { P as VASCA } from './fisica-palla/parametri.js';
import { ownGoalX } from './stato.js';
import { PANCHINA } from './taratura.js';

// Il bordo lontano è a -12,5 m, la corda a -10,2 m. Ogni squadra usa
// la propria metà, anche quando si invertono le porte.
export const lineaCambio=-HW-.2;
export const corsiaZ=lineaCambio-1;
// v1.50 (Ale: «il giocatore che entra dalla panchina deve entrare in acqua dietro la linea di porta [...]; il limite per fare il cambio
// è metà vasca ma la sostituzione può avvenire anche in uno spazio tra la metà campo e la linea di fondo, dipende da cosa è meglio per
// l'azione»): la riserva si tuffa dietro la propria linea di porta (PANCHINA.ingresso metri oltre la linea, prima 2,9 m davanti) e il
// cinque avviene nel punto scelto all'inizio del cambio (t.cambio.zonaX, scegliZonaCambio in panchina.js), fra PANCHINA.zonaMin metri
// dalla linea di porta e PANCHINA.distZona (il limite prima della metà vasca). Senza un cambio in corso vale il limite.
export const puntoIngresso = t => ({x:ownGoalX(t)-t.dir*PANCHINA.ingresso,z:-VASCA.vascaZ-.15});
export const xZona = (t,metri) => ownGoalX(t)+t.dir*Math.max(PANCHINA.zonaMin,Math.min(PANCHINA.distZona,metri));
export const zonaCambi = t => ({x:Number.isFinite(t.cambio?.zonaX)?t.cambio.zonaX:xZona(t,PANCHINA.distZona),z:lineaCambio-.38});
export const attesaCorsia=t=>({x:zonaCambi(t).x-t.dir*.25,z:corsiaZ});
export const imbocco=t=>({x:zonaCambi(t).x-t.dir*.85,z:-HW+.45});

export const fuoriPerCambio=p=>p.uscendo&&p.z<lineaCambio;

import { HW } from './costanti.js';
import { P as VASCA } from './fisica-palla/parametri.js';
import { ownGoalX } from './stato.js';
import { PANCHINA } from './taratura.js';

// Il bordo lontano è a -12,5 m, la corda a -10,2 m. Ogni squadra usa
// la propria metà, anche quando si invertono le porte.
export const lineaCambio=-HW-.2;
export const corsiaZ=lineaCambio-1;
export const puntoIngresso = t => ({x:ownGoalX(t)+t.dir*PANCHINA.ingresso,z:-VASCA.vascaZ-.15});
export const zonaCambi = t => ({x:ownGoalX(t)+t.dir*PANCHINA.distZona,z:lineaCambio-.38});
export const attesaCorsia=t=>({x:zonaCambi(t).x-t.dir*.25,z:corsiaZ});
export const imbocco=t=>({x:zonaCambi(t).x-t.dir*.85,z:-HW+.45});

export const fuoriPerCambio=p=>p.uscendo&&p.z<lineaCambio;

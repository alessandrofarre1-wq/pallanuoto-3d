// Sezione trasversale in metri. La distanza cresce dal pelo dell’acqua verso il piano vasca.
export const SEMILARGHEZZA_VASCA=12.5;
export const CIMASA=Object.freeze([[0,.23],[0,.33],[.035,.365],[.40,.365]]);
export const GRIGLIA=Object.freeze({ centro:.52, larghezza:.20, quota:.370 });
export const QUOTA_PIANO_VASCA=.300;
const inizioGriglia=GRIGLIA.centro-GRIGLIA.larghezza/2, fineGriglia=GRIGLIA.centro+GRIGLIA.larghezza/2;

export function quotaBordo(distanza){
  if(distanza<0)return -Infinity;
  if(distanza<CIMASA[2][0])return CIMASA[1][1]+distanza*(CIMASA[2][1]-CIMASA[1][1])/CIMASA[2][0];
  if(distanza<=CIMASA[3][0])return CIMASA[3][1];
  if(distanza>=inizioGriglia && distanza<=fineGriglia)return GRIGLIA.quota;
  return QUOTA_PIANO_VASCA;
}

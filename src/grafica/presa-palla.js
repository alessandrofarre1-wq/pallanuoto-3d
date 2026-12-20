// La mano usa una presa ossea del modello. Nel nuoto e prima della raccolta
// il centro della palla è libero di stare in acqua davanti al giocatore.
import { Vector3 } from 'three';
import { raggioVistaPalla } from './dimensioni-palla.js';

const centroPresa=new Vector3();
export function presaDellaPalla(portatore,centro){
  if(!portatore||portatore.davantiPalla>.05||portatore.acquaRigore)return null;
  const presa=portatore.mesh?.corpo?.prese?.[portatore.mano==='S'?'S':'D'];
  if(!presa)return null;
  presa.getWorldPosition(centroPresa);
  return centro.distanceToSquared(centroPresa)<=Math.pow(1.25*raggioVistaPalla,2)?presa:null;
}

import fs from 'node:fs';
import { registerHooks } from 'node:module';

// Dipendenze visive e periferiche isolate per le prove Node sul motore reale.
const base=new URL('../src/',import.meta.url).href;
const stub=new Map([
  ['grafica/modello.js','export const makePlayerMesh=()=>({g:{visible:true}}),coloraGiocatore=()=>{};'],
  ['grafica/costumi.js','export const profiloCostume=()=>({});'],
  ['grafica/scena.js','export const camera=null,spawnFoam=()=>{};'],
  ['cronaca.js','export const annuncia=()=>{};'],
  ['input.js','export const inp={x:0,z:0},prev={},inputEpoch=0,pressed=()=>false,released=()=>false,rumble=()=>{},pollInput=()=>{};'],
  ['menu.js','export const endMatch=()=>{},apriMenuTempi=()=>false;'],
]);
export function avviaMotoreNode(sorgenti={}){
  registerHooks({load(url,context,next){
    if(url.startsWith(base)){
      const name=url.slice(base.length);
      if(sorgenti[name])return {format:'module',shortCircuit:true,source:fs.readFileSync(sorgenti[name],'utf8')};
      if(stub.has(name))return {format:'module',shortCircuit:true,source:stub.get(name)};
      if(name.endsWith('.json'))return {format:'module',shortCircuit:true,source:'export default '+fs.readFileSync(new URL(url),'utf8')};
    }
    return next(url,context);
  }});
}

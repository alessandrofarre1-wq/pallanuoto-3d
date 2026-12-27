import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const tracked=new Set(execFileSync('git',['ls-files','-z','--','public/audio/telecronaca'],{maxBuffer:12*1024*1024}).toString().split('\0'));
const path='src/telecronaca/dati';
let checked=0;
for(const file of readdirSync(path).filter(f=>f.endsWith('.json'))) {
  const {clips=[]}=JSON.parse(readFileSync(join(path,file),'utf8'));
  for(const clip of clips){
    if(!clip.url?.startsWith('./audio/telecronaca/'))continue;
    const mp3=join('public',clip.url);
    if(!tracked.has(mp3))throw Error(file+' richiede un MP3 assente dall’indice Git: '+mp3);
    checked++;
  }
}
if(!checked)throw Error('Nessuna registrazione controllata');
console.log(checked+' voci di catalogo con MP3 presente nell’indice del commit.');

// LA v2.84 DA CONFRONTARE SUL TELEFONO (v2.93, misura degli fps; Ale, 1/1: «Prepara due versioni che posso provare sul telefono: v2.84 e quella attuale,
// stessa partita e stesso seme»). Prende i sorgenti della v2.84 (il commit c606bed5, scaricato dalla CI accanto a questi), ci mette sopra solo il contatore
// diviso e la partita fissa (strumenti/misura/v284.patch: gli stessi di src/misura.js, senza toccare altro), la costruisce e ne aggiunge il codice a quello
// del gioco di oggi: la pagina è misura-v284.html, accanto a index.html, e usa gli stessi file (modelli, audio, film), che dalla v2.84 sono solo aumentati.
// I file del codice hanno nel nome l'impronta del contenuto: quelli uguali non si copiano due volte, e uno con lo stesso nome e contenuto diverso ferma tutto.
// Si toglie (questo file, la patch e il passo in pages.yml) quando gli fps sono a posto.
// Uso: node strumenti/misura-v284.mjs <cartella dei sorgenti v2.84> [--dist=dist]
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const radice=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sorgenti=path.resolve(process.argv[2]||'misura-v284-src');
const dist=path.resolve((process.argv.find(a=>a.startsWith('--dist='))||'--dist=dist').slice(7));
const patch=path.join(radice,'strumenti/misura/v284.patch');
const git=(...a)=>execFileSync('git',['-C',sorgenti,...a],{stdio:['ignore','pipe','pipe']}).toString();
if(!existsSync(path.join(sorgenti,'src/main.js'))) throw new Error(`in ${sorgenti} non ci sono i sorgenti della v2.84`);
if(!existsSync(path.join(dist,'index.html'))) throw new Error(`in ${dist} non c'è il gioco costruito: prima npm run build`);
// 1. il contatore e la partita fissa sopra la v2.84 (una volta sola)
let giaMessa=true; try{ git('apply','--reverse','--check',patch); }catch{ giaMessa=false; }
if(!giaMessa) git('apply',patch);
// 2. le stesse librerie di oggi: dalla v2.84 package-lock.json non è cambiato
if(!existsSync(path.join(sorgenti,'node_modules'))) symlinkSync(path.join(radice,'node_modules'),path.join(sorgenti,'node_modules'),'dir');
// 3. si costruisce con la sua configurazione
execFileSync(process.execPath,[path.join(radice,'node_modules/vite/bin/vite.js'),'build'],{cwd:sorgenti,stdio:['ignore','ignore','inherit']});
// 4. il suo codice accanto a quello di oggi
const da=path.join(sorgenti,'dist/assets'), a=path.join(dist,'assets'); let nuovi=0, uguali=0, peso=0;
for(const nome of readdirSync(da)){
  const origine=path.join(da,nome), arrivo=path.join(a,nome);
  if(existsSync(arrivo)){ if(!readFileSync(origine).equals(readFileSync(arrivo))) throw new Error(`assets/${nome}: stesso nome, contenuto diverso`); uguali++; continue; }
  copyFileSync(origine,arrivo); nuovi++; peso+=statSync(origine).size;
}
copyFileSync(path.join(sorgenti,'dist/index.html'),path.join(dist,'misura-v284.html'));
console.log(`misura-v284.html pronta: ${nuovi} file di codice aggiunti (${(peso/1048576).toFixed(1)} MB), ${uguali} uguali a quelli di oggi`);

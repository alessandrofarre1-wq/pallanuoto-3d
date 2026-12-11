// Pagina d'ascolto riproducibile dagli stessi asset locali della partita.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root=new URL('../',import.meta.url);
const read=async f=>JSON.parse(await readFile(new URL(f,root),'utf8'));
const [general,names]=await Promise.all([read('src/telecronaca/dati/audio-v122.json'),read('src/telecronaca/dati/nomi-audio-v121.json')]);
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
function article(id,title,description,clips,initial,search=false){
  const rows=clips.map(c=>({id:c.id,text:c.text,label:c.label||c.text,url:c.url,duration:c.duration}));
  const selected=rows.find(c=>c.id===initial)||rows[0];
  if(!selected)throw Error('Campione vuoto '+id);
  const data=JSON.stringify(rows).replaceAll('<','\\u003c');
  return `<article><h2>${title}</h2><p>${description}</p>${search?'<label>Cerca un cognome<input type="search" placeholder="Scrivi un cognome" autocomplete="off"></label>':''}<label for="${id}">Scegli una registrazione</label><select id="${id}">${rows.map(c=>`<option value="${escape(c.id)}"${c.id===selected.id?' selected':''}>${escape(c.label)}</option>`).join('')}</select><p class="phrase"></p><audio controls preload="none" src="${escape(selected.url)}"></audio><small class="duration"></small><script type="application/json">${data}</script></article>`;
}
const html=`<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WATERPOLO7 · Algieba e Orus</title>
<style>body{margin:0;background:#071c28;color:#e8f4f7;font:17px/1.5 system-ui,sans-serif}main{max-width:780px;padding:24px;margin:auto}h1{font-size:30px;line-height:1.15}h2{font-size:22px;margin-bottom:0}article{padding:18px;border:1px solid #ffffff25;border-radius:14px;margin:20px 0;background:#102d3a}audio,select,input{width:100%;margin:12px 0;box-sizing:border-box}select,input{font:inherit;min-height:44px;background:#071c28;color:inherit;border:1px solid #69e4db;border-radius:8px;padding:8px}a{color:#69e4db}small{color:#b4cad3}p{max-width:68ch}.phrase{min-height:48px}</style></head>
<body><main><a href="./">‹ Torna al gioco</a><p><small>WATERPOLO7 · TELECRONACA ITALIANA</small></p><h1>Le voci della partita.</h1>
<p>Algieba racconta l’azione e chiama i giocatori. Orus analizza il tiro durante i replay.</p><p>Qui puoi ascoltare le registrazioni singolarmente. In partita vengono scelte secondo l’azione, il contesto e ciò che è già stato detto.</p>
${article('play_by_play','Algieba','Azioni e momenti decisivi.',general.clips.filter(c=>c.speaker==='play_by_play'),'w7v121_shot_beduina')}
${article('analyst','Orus','Il commento tecnico.',general.clips.filter(c=>c.speaker==='analyst'),'w7v121_replay_beduina')}
${article('names','I giocatori','Le chiamate di Algieba durante l’azione.',names.clips,'w7v121_name_df0f3593d9c7',true)}
<p><small>Registrazioni locali: durante la partita non viene generato audio.</small></p>
</main><script>
const players=document.querySelectorAll('audio');
for(const article of document.querySelectorAll('article')){
 const clips=JSON.parse(article.querySelector('script').textContent),select=article.querySelector('select'),player=article.querySelector('audio');
 const update=()=>{const clip=clips.find(c=>c.id===select.value);player.pause();player.hidden=!clip;select.disabled=!clip;article.querySelector('.phrase').textContent=clip?clip.text:'Nessun cognome trovato.';article.querySelector('.duration').textContent=clip?clip.duration.toFixed(2)+' secondi':'';if(clip)player.src=clip.url;else player.removeAttribute('src');};
 const search=article.querySelector('input');
 if(search)search.addEventListener('input',()=>{const query=search.value.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();const found=clips.filter(c=>(c.label+' '+c.text).normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().includes(query));select.replaceChildren(...found.map(c=>new Option(c.label,c.id)));update();});
 select.addEventListener('change',update);update();
 player.addEventListener('play',()=>players.forEach(other=>{if(other!==player)other.pause();}));
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)players.forEach(player=>player.pause());});
</script></body></html>
`;
const target=new URL('public/telecronaca-demo.html',root);
if(process.argv.includes('--check')){
  if(await readFile(target,'utf8')!==html)throw Error('Pagina audio non aggiornata: node strumenti/prepara-demo-telecronaca.mjs');
}else await writeFile(target,html);
console.log(`PASS demo locale ${general.clips.length}frasi + ${names.clips.length}nomi: ${fileURLToPath(target)}`);

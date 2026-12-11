#!/usr/bin/env node
// Importazione locale di frasi intere: nessuna generazione vocale o credenziale.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {access, lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile} from 'node:fs/promises';
import {basename, dirname, extname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const VOICES={play_by_play:'Algieba',analyst:'Orus'};
const MODEL='google/gemini-3.8-flash-tts';
const TARGET={integratedLufs:-18,truePeakDbtp:-1.5,loudnessRange:11};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const requireThat=(value,message)=>{if(!value)throw new Error(message);};
const inside=(parent,child)=>{const r=relative(parent,child);return r===''||(!r.startsWith(`..${sep}`)&&r!=='..'&&!isAbsolute(r));};
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
async function exists(path){try{await access(path);return true;}catch(error){if(error.code==='ENOENT')return false;throw error;}}
// Risolve anche l'antenato esistente dei percorsi di output ancora da creare.
async function canonicalLocation(path){
  let info;
  try{info=await lstat(path);}catch(error){if(error.code!=='ENOENT')throw error;}
  if(info)return realpath(path);
  return join(await canonicalLocation(dirname(path)),basename(path));
}

export function validatePlan(plan){
  requireThat(isObject(plan)&&Array.isArray(plan.clips)&&plan.clips.length>0,'Il piano deve contenere clips non vuoto');
  requireThat(plan.model===MODEL,`Il piano deve dichiarare model: ${MODEL}`);
  const ids=new Set(),phrases=new Set(),texts=new Set();
  for(const clip of plan.clips){
    requireThat(isObject(clip),'Clip non valida');
    for(const field of ['id','phraseId','event'])requireThat(typeof clip[field]==='string'&&/^[a-z][a-z0-9_]*$/.test(clip[field]),`${clip.id||'clip'}: ${field} non valido`);
    requireThat(!ids.has(clip.id),`ID duplicato: ${clip.id}`);ids.add(clip.id);
    requireThat(!phrases.has(clip.phraseId),`phraseId duplicato: ${clip.phraseId}`);phrases.add(clip.phraseId);
    requireThat(Object.hasOwn(VOICES,clip.speaker),`${clip.id}: speaker non valido`);
    requireThat(clip.voice===VOICES[clip.speaker],`${clip.id}: voce diversa da ${VOICES[clip.speaker]}`);
    requireThat(typeof clip.text==='string'&&clip.text.trim().length>0&&clip.text===clip.text.trim(),`${clip.id}: testo vuoto o con spazi esterni`);
    requireThat(!/[{}]/.test(clip.text),`${clip.id}: una clip intera non può contenere placeholder o parentesi graffe`);
    const key=JSON.stringify([clip.speaker,clip.text]);
    requireThat(!texts.has(key),`${clip.id}: coppia speaker+text duplicata`);texts.add(key);
    if(clip.event==='player_name'){
      const subjects=clip.subjectIds??[clip.subjectId];
      requireThat(clip.speaker==='play_by_play'&&Array.isArray(subjects)&&subjects.length>0
        &&new Set(subjects).size===subjects.length&&subjects.every(id=>typeof id==='string'&&/^[A-Z]{3}:[^\s:]+$/.test(id)),`${clip.id}: identità nominali mancanti o non valide`);
    }
    if(clip.sourceFile!==undefined)validateRelativeFile(clip.sourceFile,`${clip.id}: sourceFile`,['.wav','.mp3']);
  }
  return plan;
}
function validateRelativeFile(value,label,extensions){
  requireThat(typeof value==='string'&&value.length>0&&!isAbsolute(value)&&!/[\\\u0000-\u001f]/.test(value)&&!value.split('/').includes('..')&&!/^[a-z][a-z0-9+.-]*:/i.test(value),`${label} deve essere un percorso locale relativo senza ..`);
  requireThat(extensions.includes(extname(value).toLowerCase()),`${label}: estensione non supportata`);
}
function validateURLPrefix(value){
  requireThat(typeof value==='string'&&value.startsWith('./')&&!/[\\\s?#%]/.test(value)&&!value.split('/').includes('..')&&!value.includes(':'),'Il prefisso URL deve essere locale, per esempio ./audio/telecronaca/v102');
  return value.replace(/\/+$/,'');
}
export function parseArgs(args){
  const values={plan:join(ROOT,'docs/telecronaca/piano-audio-v102.json'),sources:join(ROOT,'dati-sorgente/telecronaca/audio-v102'),destination:join(ROOT,'public/audio/telecronaca/v102'),manifest:join(ROOT,'src/telecronaca/dati/audio-v102.json'),bitrate:96,dryRun:true};
  const names={'--piano':'plan','--sorgenti':'sources','--ricevute':'receipts','--destinazione':'destination','--manifest':'manifest','--prefisso-url':'urlPrefix','--bitrate':'bitrate','--ids':'ids'};
  let mode;
  for(let i=0;i<args.length;i++){
    const arg=args[i];
    if(arg==='--help'||arg==='-h'){values.help=true;continue;}
    if(arg==='--dry-run'||arg==='--importa'){
      requireThat(!mode||mode===arg,'Scegliere --dry-run oppure --importa');mode=arg;values.dryRun=arg==='--dry-run';continue;
    }
    requireThat(Object.hasOwn(names,arg),`Argomento sconosciuto: ${arg}`);
    requireThat(args[i+1]&&!args[i+1].startsWith('--'),`Manca il valore di ${arg}`);
    values[names[arg]]=args[++i];
  }
  values.bitrate=Number(values.bitrate);
  requireThat([64,96].includes(values.bitrate),'Bitrate ammessi: 64 o 96 kbit/s');
  if(values.ids){values.ids=values.ids.split(',');requireThat(values.ids.every(Boolean)&&new Set(values.ids).size===values.ids.length,'--ids contiene ID vuoti o ripetuti');}
  for(const field of ['plan','sources','destination','manifest','receipts'])if(values[field])values[field]=resolve(values[field]);
  if(values.urlPrefix)validateURLPrefix(values.urlPrefix);
  return values;
}

// I soli processi esterni ammessi leggono file locali; niente shell né protocolli di rete.
async function run(command,args){
  return new Promise((resolvePromise,reject)=>{
    const child=spawn(command,args,{stdio:['ignore','pipe','pipe']});
    let stdout='',stderr='';
    child.stdout.on('data',data=>{stdout+=data;});child.stderr.on('data',data=>{stderr+=data;});
    child.on('error',error=>reject(new Error(`${command} non disponibile: ${error.message}`)));
    child.on('close',code=>code===0?resolvePromise({stdout,stderr}):reject(new Error(`${command}: ${stderr.trim()||`uscita ${code}`}`)));
  });
}
export async function probeAudio(path){
  const {stdout}=await run('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-show_entries','format=duration:stream=codec_type,codec_name,sample_rate,channels','-of','json',path]);
  const result=JSON.parse(stdout),streams=result.streams||[],audio=streams.filter(s=>s.codec_type==='audio');
  requireThat(audio.length===1&&streams.length===1,`${basename(path)}: attesa una sola traccia audio`);
  const duration=Number(result.format?.duration);
  requireThat(Number.isFinite(duration)&&duration>0,`${basename(path)}: durata non misurabile`);
  return {duration,codec:audio[0].codec_name,sampleRate:Number(audio[0].sample_rate),channels:audio[0].channels};
}
async function measuredFile(path){
  const info=await stat(path);requireThat(info.isFile()&&info.size>0,`${basename(path)}: file vuoto o non regolare`);
  const bytes=await readFile(path);return {bytes:bytes.length,sha256:hash(bytes)};
}
async function localSource(root,clip){
  const names=clip.sourceFile?[clip.sourceFile]:[`${clip.id}.wav`,`${clip.id}.mp3`];
  const found=[];
  for(const name of names){const candidate=resolve(root,name);if(await exists(candidate))found.push(candidate);}
  requireThat(found.length<2,`${clip.id}: presenti WAV e MP3; dichiarare sourceFile nel piano`);
  if(!found.length)return null;
  const path=await realpath(found[0]),canonicalRoot=await realpath(root);
  requireThat(inside(canonicalRoot,path),`${clip.id}: sorgente fuori dalla cartella indicata`);
  return path;
}
async function receiptFor(directory,clip){
  if(!directory)return null;
  const path=join(directory,`${clip.id}.json`);
  if(!await exists(path))return null;
  const canonical=await realpath(path);
  requireThat(inside(await realpath(directory),canonical),`${clip.id}: ricevuta fuori dalla cartella indicata`);
  const raw=await readFile(canonical),receipt=JSON.parse(raw.toString('utf8'));
  requireThat(isObject(receipt)&&Object.keys(receipt).length>0,`${clip.id}: ricevuta JSON vuota o non valida`);
  return {name:basename(path),bytes:raw.length,sha256:hash(raw)};
}
function selectedClips(plan,ids){
  if(!ids)return plan.clips;
  requireThat(Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length,'Selezione ID vuota o ripetuta');
  const wanted=new Set(ids),clips=plan.clips.filter(c=>wanted.has(c.id));
  requireThat(clips.length===wanted.size,`ID non presenti nel piano: ${ids.filter(id=>!clips.some(c=>c.id===id)).join(', ')}`);
  return clips;
}
async function optionsFor(input){
  const options={...parseArgs([]),...input};
  requireThat([64,96].includes(options.bitrate),'Bitrate ammessi: 64 o 96 kbit/s');
  for(const field of ['plan','sources','destination','manifest','receipts'])if(options[field])options[field]=resolve(options[field]);
  requireThat(!inside(options.destination,options.sources)&&!inside(options.sources,options.destination),'Sorgenti e pacchetto devono essere cartelle separate: gli originali restano fuori dal pacchetto');
  if(options.receipts)requireThat(!inside(options.destination,options.receipts)&&!inside(options.receipts,options.destination),'Ricevute e pacchetto devono essere cartelle separate');
  const publicDir=join(ROOT,'public');
  if(!options.urlPrefix){
    requireThat(inside(publicDir,options.destination),'Per una destinazione fuori da public specificare --prefisso-url locale');
    options.urlPrefix=`./${relative(publicDir,options.destination).split(sep).join('/')}`;
  }
  options.urlPrefix=validateURLPrefix(options.urlPrefix);
  requireThat(!inside(options.destination,options.manifest),'Il manifest deve restare fuori dalla cartella dei file audio');
  requireThat(extname(options.manifest).toLowerCase()==='.json','Il manifest deve essere un file JSON');
  const [destination,sources,receipts,manifest,plan]=await Promise.all([
    canonicalLocation(options.destination),canonicalLocation(options.sources),
    options.receipts?canonicalLocation(options.receipts):null,
    canonicalLocation(options.manifest),canonicalLocation(options.plan),
  ]);
  requireThat(!inside(destination,sources)&&!inside(sources,destination),'Sorgenti e pacchetto devono essere cartelle separate anche attraverso collegamenti simbolici');
  if(receipts)requireThat(!inside(destination,receipts)&&!inside(receipts,destination),'Ricevute e pacchetto devono essere cartelle separate anche attraverso collegamenti simbolici');
  requireThat(!inside(destination,manifest),'Il manifest deve restare fuori dalla cartella dei file audio');
  requireThat(!inside(sources,manifest)&&(!receipts||!inside(receipts,manifest))&&manifest!==plan,'Il manifest non può sovrascrivere piano, originali o ricevute');
  return options;
}

export async function prepareImport(input={}){
  const options=await optionsFor(input),planBytes=await readFile(options.plan),plan=validatePlan(JSON.parse(planBytes));
  const clips=selectedClips(plan,options.ids),items=[];
  for(const clip of clips){
    const sourcePath=await localSource(options.sources,clip);
    const source=sourcePath?{...await measuredFile(sourcePath),...await probeAudio(sourcePath)}:null;
    const receipt=await receiptFor(options.receipts,clip);
    const characters=Array.from(clip.text).length;
    const estimatedDuration=source?source.duration:Math.max(1,characters/15+0.3);
    items.push({clip,sourcePath,source,receipt,characters,estimatedDuration});
  }
  return {options,plan,planSha256:hash(planBytes),items};
}
export function dryRunReport(prepared){
  const {options,plan,planSha256,items}=prepared;
  return {mode:'dry-run',model:plan.model,planSha256,bitrateKbps:options.bitrate,
    format:{codec:'mp3',channels:1,sampleRate:24000,targetIntegratedLufs:TARGET.integratedLufs},
    estimateAssumption:'Solo per sorgenti mancanti: max(1 s, caratteri Unicode / 15 + 0,3 s). Stima MP3 = secondi × bitrate / 8, metadati e padding esclusi. Non è una durata misurata.',
    totals:{clips:items.length,available:items.filter(i=>i.source).length,missing:items.filter(i=>!i.source).length,characters:items.reduce((n,i)=>n+i.characters,0),estimatedBytes:items.reduce((n,i)=>n+Math.ceil(i.estimatedDuration*options.bitrate*1000/8),0)},
    clips:items.map(i=>({id:i.clip.id,phraseId:i.clip.phraseId,speaker:i.clip.speaker,voice:i.clip.voice,characters:i.characters,status:i.source?'available':'missing',durationBasis:i.source?'ffprobe':'declared-text-assumption',...(i.source?{measuredDuration:i.source.duration,sourceBytes:i.source.bytes}:{}),estimatedDuration:i.estimatedDuration,estimatedBytes:Math.ceil(i.estimatedDuration*options.bitrate*1000/8),receipt:i.receipt?'present':'absent'}))};
}
function loudnessJSON(stderr){
  const reports=[...stderr.matchAll(/\{[^{}]*\}/g)].map(m=>{try{return JSON.parse(m[0]);}catch{return null;}}).filter(v=>v&&Object.hasOwn(v,'input_i'));
  requireThat(reports.length>0,'ffmpeg non ha restituito le misure loudnorm');
  const report=reports.at(-1);
  for(const field of ['input_i','input_tp','input_lra','input_thresh','target_offset'])requireThat(Number.isFinite(Number(report[field])),`Audio non normalizzabile: loudnorm ${field}=${report[field]}`);
  return report;
}
async function convert(sourcePath,destination,bitrate,sourceDuration){
  const base=['-hide_banner','-nostdin','-protocol_whitelist','file,pipe','-i',sourcePath,'-map','0:a:0','-vn','-sn','-dn'];
  const format='aformat=sample_rates=24000:channel_layouts=mono';
  // EBU R128 non misura un enunciato sotto i 400 ms: si estende soltanto
  // la finestra di misura, poi si elimina il silenzio aggiunto prima dell'encode.
  const padded=sourceDuration<0.5;
  const analysis=padded?`${format},apad=whole_dur=0.5`:format;
  const trim=padded?`,atrim=duration=${sourceDuration}`:'';
  const filter=`loudnorm=I=${TARGET.integratedLufs}:TP=${TARGET.truePeakDbtp}:LRA=${TARGET.loudnessRange}`;
  const first=await run('ffmpeg',[...base,'-af',`${analysis},${filter}:print_format=json`,'-f','null','-']);
  const measured=loudnessJSON(first.stderr);
  const second=await run('ffmpeg',[...base,'-af',`${analysis},${filter}:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true:print_format=json${trim}`,'-ac','1','-ar','24000','-codec:a','libmp3lame','-b:a',`${bitrate}k`,'-map_metadata','-1','-y',destination]);
  const normalized=loudnessJSON(second.stderr),output=await probeAudio(destination);
  requireThat(output.codec==='mp3'&&output.channels===1&&output.sampleRate===24000,`${basename(destination)}: formato MP3 mono 24 kHz non rispettato`);
  const outputIntegratedLufs=Number(normalized.output_i);
  requireThat(Number.isFinite(outputIntegratedLufs),`${basename(destination)}: loudness finale non misurata`);
  const scope=padded?{measurementScope:'zero-padded-analysis-window',analysisWindowSeconds:0.5,
    sourceDurationSeconds:sourceDuration,trimmedToSourceDuration:true,
    analysisInputIntegratedLufs:Number(measured.input_i),analysisOutputIntegratedLufs:outputIntegratedLufs,
    inputIntegratedLufs:null,outputIntegratedLufs:null,assetIntegratedLufs:null,assetLoudnessMeaningful:false}
    :{measurementScope:'entire-asset',inputIntegratedLufs:Number(measured.input_i),outputIntegratedLufs};
  return {...output,...await measuredFile(destination),normalization:{method:'ffmpeg loudnorm two-pass',...TARGET,...scope}};
}

export async function importAudio(input={}){
  const prepared=await prepareImport(input),{options,plan,planSha256,items}=prepared;
  if(options.dryRun)return dryRunReport(prepared);
  const missing=items.filter(i=>!i.source).map(i=>i.clip.id);
  requireThat(!missing.length,`Sorgenti mancanti; nessun manifest scritto: ${missing.join(', ')}`);
  // Tutte le verifiche di input precedono la creazione dello staging.
  await mkdir(dirname(options.destination),{recursive:true});
  const staging=await mkdtemp(join(dirname(options.destination),`.${basename(options.destination)}.staging-`));
  let manifestTempDir;
  try{
    await mkdir(join(staging,'clips'));
    const clips=[];
    for(const item of items){
      const measurements=await convert(item.sourcePath,join(staging,'clips',`${item.clip.id}.mp3`),options.bitrate,item.source.duration);
      requireThat(Math.abs(measurements.duration-item.source.duration)<=Math.max(0.25,item.source.duration*0.02),`${item.clip.id}: durata convertita diversa dalla clip intera`);
      const sourceAfter=await measuredFile(item.sourcePath);
      requireThat(sourceAfter.sha256===item.source.sha256&&sourceAfter.bytes===item.source.bytes,`${item.clip.id}: sorgente modificata durante la conversione`);
      const nominal=item.clip.event==='player_name'?{kind:'player_name',subjectIds:item.clip.subjectIds??[item.clip.subjectId],label:item.clip.label,spokenName:item.clip.spokenName}:{};
      clips.push({id:item.clip.id,phraseId:item.clip.phraseId,event:item.clip.event,speaker:item.clip.speaker,text:item.clip.text,voice:item.clip.voice,...nominal,...measurements,source:{name:basename(item.sourcePath),...item.source},...(item.receipt?{receipt:item.receipt}:{})});
    }
    const lot=hash(JSON.stringify({model:plan.model,bitrate:options.bitrate,clips})).slice(0,20);
    const target=join(options.destination,'lotti',lot);
    await mkdir(dirname(target),{recursive:true});
    if(await exists(target)){
      // Un lotto esistente è riutilizzato solo se ogni asset coincide davvero.
      for(const clip of clips){const current=await measuredFile(join(target,'clips',`${clip.id}.mp3`));requireThat(current.sha256===clip.sha256&&current.bytes===clip.bytes,`Lotto esistente corrotto: ${clip.id}`);}
      await rm(staging,{recursive:true});
    }else await rename(staging,target);
    const manifest={version:2,status:'local-import-awaiting-listening-review',model:plan.model,language:plan.language||'it',planSha256,
      format:{codec:'mp3',sampleRate:24000,channels:1,bitrateKbps:options.bitrate},
      notes:['Frasi intere preregistrate importate localmente. Nessuna generazione in partita.','Originali e ricevute restano nella cartella sorgente esterna al pacchetto. Durate misurate con ffprobe.'],
      clips:clips.map(clip=>({...clip,url:`${options.urlPrefix}/lotti/${lot}/clips/${clip.id}.mp3`}))};
    await mkdir(dirname(options.manifest),{recursive:true});
    // rename è atomico: un errore precedente lascia intatto l'ultimo manifest valido.
    manifestTempDir=await mkdtemp(join(dirname(options.manifest),`.${basename(options.manifest)}.staging-`));
    const manifestTemp=join(manifestTempDir,'manifest.json');
    await writeFile(manifestTemp,`${JSON.stringify(manifest,null,2)}\n`,{flag:'wx'});
    await rename(manifestTemp,options.manifest);
    return {mode:'imported',manifest:options.manifest,lot,clips:clips.length,bytes:clips.reduce((n,c)=>n+c.bytes,0),duration:clips.reduce((n,c)=>n+c.duration,0),receipts:clips.filter(c=>c.receipt).length};
  }finally{
    await rm(staging,{recursive:true,force:true});
    if(manifestTempDir)await rm(manifestTempDir,{recursive:true,force:true});
  }
}

const HELP=`Uso: node strumenti/importa-audio-telecronaca.mjs [--dry-run | --importa]
  --piano <JSON>         Piano editoriale (default docs/telecronaca/piano-audio-v102.json)
  --sorgenti <cartella>  WAV/MP3 locali già generati: <id>.wav oppure <id>.mp3
  --ricevute <cartella>  Ricevute provider originali opzionali: <id>.json, non copiate nel pacchetto
  --ids <id,id,...>      Lotto esplicito; senza questo argomento importa tutto il piano
  --destinazione <dir>  Pacchetto (default public/audio/telecronaca/v102)
  --manifest <JSON>     Manifest atomico (default src/telecronaca/dati/audio-v102.json)
  --bitrate <64|96>     MP3 mono 24 kHz, loudnorm in due passaggi a -18 LUFS (default 96)
  --prefisso-url <./…>  Prefisso locale richiesto solo per destinazioni fuori public
Senza --importa esegue soltanto il dry-run e stampa JSON. Richiede ffprobe; import richiede ffmpeg.
Il piano dichiara model e clips [{id,phraseId,event,speaker,text,voice,sourceFile?}].
I file originali e le ricevute restano intatti fuori dal pacchetto. Nessuna rete o API.`;
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const options=parseArgs(process.argv.slice(2));
    if(options.help)console.log(HELP);
    else console.log(JSON.stringify(await importAudio(options),null,2));
  }catch(error){console.error(`Importazione non eseguita: ${error.message}`);process.exitCode=1;}
}

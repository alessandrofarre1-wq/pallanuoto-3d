// Pipeline locale: fixture audio sintetiche, nessun servizio vocale o browser.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {access, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {dryRunReport, importAudio, parseArgs, prepareImport, probeAudio, validatePlan} from '../strumenti/importa-audio-telecronaca.mjs';

const exec=promisify(execFile),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const root=await mkdtemp(join(tmpdir(),'w7-importa-audio-'));
let cases=0;
async function test(name,fn){try{await fn();cases++;console.log(`PASS ${name}`);}catch(error){error.message=`${name}: ${error.message}`;throw error;}}
const first={id:'goal_test_a',phraseId:'goal_test_a',event:'goal',speaker:'play_by_play',voice:'Algieba',text:'Pallone in fondo alla rete!'};
const second={id:'replay_test_b',phraseId:'replay_test_b',event:'replay',speaker:'analyst',voice:'Orus',text:'Riguardiamo lo sviluppo dell’azione.'};
const plan=(...clips)=>({schemaVersion:1,model:'google/gemini-3.8-flash-tts',language:'it',clips});
async function fixture(name,clips=[first,second]){
  const dir=join(root,name),sources=join(dir,'originali'),receipts=join(dir,'ricevute'),destination=join(dir,'pubblico'),manifest=join(dir,'audio-v102.json'),planFile=join(dir,'piano.json');
  await mkdir(sources,{recursive:true});await mkdir(receipts);
  await writeFile(planFile,JSON.stringify(plan(...clips)));
  return {dir,plan:planFile,sources,receipts,destination,manifest,urlPrefix:'./audio/prova',bitrate:96};
}
async function tone(file,frequency=440,duration=1.2,channels=2){
  await exec('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-f','lavfi','-i',`sine=frequency=${frequency}:duration=${duration}:sample_rate=48000`,'-ac',String(channels),'-c:a','pcm_s16le','-y',file]);
}
async function absent(file){await assert.rejects(access(file),{code:'ENOENT'});}
async function json(file){return JSON.parse(await readFile(file,'utf8'));}

try{
  await test('configurazione locale, dry-run predefinito e limiti di formato',()=>{
    assert.equal(parseArgs([]).dryRun,true);
    assert.equal(parseArgs(['--importa','--bitrate','64']).dryRun,false);
    assert.deepEqual(parseArgs(['--ids','goal_test_a,replay_test_b']).ids,['goal_test_a','replay_test_b']);
    for(const args of [['--bitrate','128'],['--bitrate'],['--importa','--dry-run'],['--ids','a,a'],['--prefisso-url','https://server/audio'],['--api-key','segreto']])assert.throws(()=>parseArgs(args));
  });
  await test('ID, frase, voce e testo intero hanno un contratto univoco',()=>{
    assert.equal(validatePlan(plan(first,second)).clips.length,2);
    const invalid=[
      plan(first,{...second,id:first.id}),plan(first,{...second,phraseId:first.phraseId}),
      plan(first,{...first,id:'altro',phraseId:'altro'}),plan({...first,text:'Gol di {player}!'}),
      plan({...first,text:'{}'}),plan({...first,voice:'Orus'}),plan({...first,text:'  Gol!'}),
      plan({...first,sourceFile:'https://example.test/clip.mp3'}),plan({...first,sourceFile:'../clip.wav'}),
      {...plan(first),model:'altro-modello'}
    ];
    for(const value of invalid)assert.throws(()=>validatePlan(value));
    assert.equal(validatePlan(plan(first,{...second,text:first.text})).clips.length,2,'lo stesso testo può appartenere a due speaker distinti');
  });
  await test('dry-run senza sorgenti espone mancanti, caratteri e ipotesi senza scrivere asset',async()=>{
    const options=await fixture('mancanti');
    const report=await importAudio(options);
    assert.equal(report.mode,'dry-run');assert.equal(report.totals.missing,2);assert.equal(report.totals.available,0);
    assert.equal(report.totals.characters,Array.from(first.text+second.text).length);
    assert.ok(report.totals.estimatedBytes>0);assert.match(report.estimateAssumption,/Non è una durata misurata/);
    assert.ok(report.clips.every(c=>c.status==='missing'&&c.durationBasis==='declared-text-assumption'&&!Object.hasOwn(c,'measuredDuration')));
    await absent(options.destination);await absent(options.manifest);
  });
  await test('una chiamata nominale conserva identità esplicite attraverso WAV e manifest locale',async()=>{
    const name={...first,id:'nome_test',phraseId:'nome_test',event:'player_name',text:'Di Fulvio.',label:'Di Fulvio',spokenName:'Di Fulvio',subjectIds:['ITA:uno','USA:omonimo']};
    for(const subjectIds of [[],['ITA:uno','ITA:uno'],['Di Fulvio'],['ITA:']])assert.throws(()=>validatePlan(plan({...name,subjectIds})));
    const options=await fixture('nome-intero',[name]);await tone(join(options.sources,'nome_test.wav'),550,.9,1);
    await importAudio({...options,dryRun:false});const m=await json(options.manifest);
    assert.deepEqual(m.clips[0].subjectIds,name.subjectIds);assert.equal(m.clips[0].text,name.text);assert.equal(m.clips[0].label,name.label);assert.equal(m.clips[0].kind,'player_name');
  });
  await test('nome di 0,28 s: misura estesa senza silenzio finale, tagli o rallentamento della voce',async()=>{
    const name={...first,id:'nome_breve',phraseId:'nome_breve',event:'player_name',text:'Hu.',label:'Hu',spokenName:'Hu',subjectIds:['ITA:breve']};
    const options=await fixture('nome-breve',[name]),input=join(options.sources,'nome_breve.wav');
    await tone(input,550,.28,1);
    const original=await readFile(input),source=await probeAudio(input);
    const unpadded=await exec('ffmpeg',['-hide_banner','-nostdin','-i',input,'-af','aformat=sample_rates=24000:channel_layouts=mono,loudnorm=I=-18:TP=-1.5:LRA=11:print_format=json','-f','null','-']);
    assert.match(unpadded.stderr,/"input_i"\s*:\s*"-inf"/,'regressione reale: EBU R128 non misura la clip corta da sola');
    const result=await importAudio({...options,dryRun:false}),m=await json(options.manifest),clip=m.clips[0];
    const output=join(options.destination,'lotti',result.lot,'clips','nome_breve.mp3'),probe=await probeAudio(output);
    assert.equal(probe.codec,'mp3');assert.equal(probe.channels,1);assert.equal(probe.sampleRate,24000);
    assert.ok(Math.abs(probe.duration-source.duration)<.25,'tolleranza MP3 precedente conservata');
    assert.equal(sha(await readFile(input)),sha(original));assert.equal(clip.source.sha256,sha(original));
    assert.deepEqual(clip.subjectIds,name.subjectIds);assert.equal(clip.text,name.text);
    const n=clip.normalization;
    assert.equal(n.measurementScope,'zero-padded-analysis-window');assert.equal(n.analysisWindowSeconds,.5);
    assert.equal(n.sourceDurationSeconds,.28);assert.equal(n.trimmedToSourceDuration,true);
    assert.ok(Number.isFinite(n.analysisInputIntegratedLufs));assert.ok(Math.abs(n.analysisOutputIntegratedLufs+18)<.5);
    assert.equal(n.inputIntegratedLufs,null);assert.equal(n.outputIntegratedLufs,null);
    assert.equal(n.assetIntegratedLufs,null);assert.equal(n.assetLoudnessMeaningful,false);
    const decoded=await exec('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-i',output,'-ac','1','-ar','24000','-f','f32le','pipe:1'],{encoding:'buffer'});
    const samples=Array.from({length:decoded.stdout.length/4},(_,i)=>decoded.stdout.readFloatLE(i*4));
    assert.ok(Math.abs(samples.length/24000-.28)<.002,'il PCM conserva la durata originale, non quella di analisi');
    const section=samples.slice(Math.floor(samples.length*.1),Math.floor(samples.length*.9));
    const crossings=section.slice(1).filter((value,i)=>value>=0&&section[i]<0).length;
    assert.ok(Math.abs(crossings-550*section.length/24000)<2,'contenuto a 550 Hz, senza variazione di velocità');
    assert.ok(Math.max(...samples.map(Math.abs))>.01,'contenuto sonoro presente');
    assert.ok(samples.slice(-Math.floor(samples.length/4)).some(value=>Math.abs(value)>.01),'coda sonora conservata');
  });
  await test('import incompleto conserva il manifest precedente e non crea asset falsi',async()=>{
    const options=await fixture('atomico-mancanti');
    const before='{"version":1,"clips":[]}\n';await writeFile(options.manifest,before);
    await assert.rejects(importAudio({...options,dryRun:false}),/Sorgenti mancanti/);
    assert.equal(await readFile(options.manifest,'utf8'),before);await absent(options.destination);
  });
  await test('selezione del lotto respinge ID assenti dal piano',async()=>{
    const options=await fixture('selezione');
    await assert.rejects(prepareImport({...options,ids:['inesistente']}),/ID non presenti/);
    const selected=dryRunReport(await prepareImport({...options,ids:[first.id]}));
    assert.equal(selected.totals.clips,1);assert.equal(selected.clips[0].id,first.id);
  });
  await test('gli originali e le ricevute devono restare fuori dal pacchetto',async()=>{
    const options=await fixture('separazione');
    await assert.rejects(prepareImport({...options,destination:options.sources}),/cartelle separate/);
    await assert.rejects(prepareImport({...options,receipts:join(options.destination,'ricevute')}),/cartelle separate/);
    for(const manifest of [options.plan,join(options.sources,'originale.json'),join(options.receipts,'ricevuta.json')]){
      await assert.rejects(prepareImport({...options,manifest}),/non può sovrascrivere/);
    }
    const alias=join(options.dir,'alias-pacchetto');await symlink(options.sources,alias);
    await assert.rejects(prepareImport({...options,destination:alias}),/collegamenti simbolici/);
    assert.equal((await json(options.plan)).clips.length,2,'il piano non viene sovrascritto');
  });

  // Conversioni reali, piccole e deterministiche. Mancanza di ffmpeg è un errore chiaro della CI.
  await exec('ffmpeg',['-version']);await exec('ffprobe',['-version']);
  const options=await fixture('reale');
  const originalA=join(options.sources,`${first.id}.wav`),originalB=join(options.sources,`${second.id}.wav`);
  await tone(originalA,440,1.2,2);await tone(originalB,660,0.8,1);
  const sourceBefore=[sha(await readFile(originalA)),sha(await readFile(originalB))];
  const receiptPath=join(options.receipts,`${first.id}.json`);
  const receiptBytes=JSON.stringify({fixture:'ricevuta di prova, non provider',request_id:'fixture-local-only',output:{file:`${first.id}.wav`}});
  await writeFile(receiptPath,receiptBytes);
  await test('dry-run usa ffprobe quando il file esiste, senza fidarsi di durate nel piano',async()=>{
    await writeFile(options.plan,JSON.stringify(plan({...first,duration:999},{...second,duration:0.01})));
    const report=await importAudio(options),duration=(await probeAudio(originalA)).duration;
    assert.equal(report.totals.missing,0);assert.equal(report.clips[0].durationBasis,'ffprobe');
    assert.equal(report.clips[0].measuredDuration,duration);
    assert.equal(report.clips[0].estimatedBytes,Math.ceil(duration*96000/8));
    assert.equal(report.clips[0].receipt,'present');assert.equal(report.clips[1].receipt,'absent');
    await absent(options.manifest);await absent(options.destination);
  });
  let imported,manifest;
  await test('import vero offline: clip intere MP3 mono 24 kHz, misure reali e ricevute intatte',async()=>{
    const previousFetch=globalThis.fetch;globalThis.fetch=()=>{throw new Error('La pipeline non deve richiedere rete');};
    try{imported=await importAudio({...options,dryRun:false});}finally{globalThis.fetch=previousFetch;}
    assert.equal(imported.mode,'imported');assert.equal(imported.clips,2);assert.equal(imported.receipts,1);
    manifest=await json(options.manifest);assert.equal(manifest.clips.length,2);assert.equal(manifest.model,'google/gemini-3.8-flash-tts');
    for(let i=0;i<manifest.clips.length;i++){
      const clip=manifest.clips[i],asset=join(options.destination,'lotti',imported.lot,'clips',`${clip.id}.mp3`),data=await readFile(asset),probe=await probeAudio(asset);
      assert.equal(clip.text,[first,second][i].text);assert.ok(clip.url.startsWith('./audio/prova/lotti/'));
      assert.equal(clip.bytes,data.length);assert.equal(clip.sha256,sha(data));assert.equal(clip.duration,probe.duration);
      assert.equal(probe.codec,'mp3');assert.equal(probe.channels,1);assert.equal(probe.sampleRate,24000);
      assert.ok(Math.abs(clip.duration-[1.2,0.8][i])<0.25,'nessun taglio della clip');
      assert.equal(clip.normalization.integratedLufs,-18);assert.ok(Math.abs(clip.normalization.outputIntegratedLufs+18)<0.5);
      assert.equal(clip.source.sha256,sourceBefore[i]);
    }
    assert.equal(manifest.clips[0].receipt.sha256,sha(Buffer.from(receiptBytes)));
    assert.equal(await readFile(receiptPath,'utf8'),receiptBytes);
    assert.deepEqual([sha(await readFile(originalA)),sha(await readFile(originalB))],sourceBefore);
    assert.deepEqual(await readdir(join(options.destination,'lotti',imported.lot)),['clips'],'nessun originale o ricevuta nel pacchetto');
  });
  await test('lo stesso lotto viene riusato con verifica e manifest deterministico',async()=>{
    const before=await readFile(options.manifest,'utf8'),again=await importAudio({...options,dryRun:false});
    assert.equal(again.lot,imported.lot);assert.equal(await readFile(options.manifest,'utf8'),before);
    assert.equal((await readdir(join(options.destination,'lotti'))).length,1);
  });
  await test('sorgente MP3 con sourceFile esplicito e conversione reale a 64 kbit/s',async()=>{
    const options64=await fixture('mp3-64',[{...first,sourceFile:'grezzi/chiamata.mp3'}]);
    await mkdir(join(options64.sources,'grezzi'));
    const input=join(options64.sources,'grezzi/chiamata.mp3');
    await exec('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-i',originalA,'-codec:a','libmp3lame','-b:a','128k','-y',input]);
    const before=sha(await readFile(input)),result=await importAudio({...options64,bitrate:64,dryRun:false});
    const manifest64=await json(options64.manifest),clip=manifest64.clips[0];
    assert.equal(manifest64.format.bitrateKbps,64);assert.equal(clip.source.codec,'mp3');
    const output=join(options64.destination,'lotti',result.lot,'clips',`${first.id}.mp3`);
    const {stdout}=await exec('ffprobe',['-v','error','-show_entries','stream=bit_rate','-of','json',output]);
    assert.equal(Number(JSON.parse(stdout).streams[0].bit_rate),64000);
    assert.equal(sha(await readFile(input)),before);
  });
  await test('ricevuta invalida e file audio guasto lasciano intatto il manifest valido',async()=>{
    const before=await readFile(options.manifest,'utf8');
    await writeFile(receiptPath,'{}');await assert.rejects(importAudio({...options,dryRun:false}),/ricevuta JSON vuota/);
    assert.equal(await readFile(options.manifest,'utf8'),before);
    await writeFile(receiptPath,receiptBytes);await writeFile(originalB,'non è audio');
    await assert.rejects(importAudio({...options,dryRun:false}),/ffprobe/);
    assert.equal(await readFile(options.manifest,'utf8'),before);
  });
  await test('errore di normalizzazione non pubblica un manifest o un lotto parziale',async()=>{
    const broken=await fixture('silenzio');
    await tone(join(broken.sources,`${first.id}.wav`));
    await exec('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-t','0.5','-y',join(broken.sources,`${second.id}.wav`)]);
    await assert.rejects(importAudio({...broken,dryRun:false}),/Audio non normalizzabile/);
    await absent(broken.manifest);await absent(broken.destination);
    assert.ok(!(await readdir(broken.dir)).some(name=>name.includes('.staging-')),'staging rimosso dopo errore');
  });
  await test('riferimenti ambigui e collegamenti fuori sorgenti sono rifiutati',async()=>{
    const ambiguous=await fixture('ambigui',[first]);
    await tone(join(ambiguous.sources,`${first.id}.wav`));await writeFile(join(ambiguous.sources,`${first.id}.mp3`),'qualunque');
    await assert.rejects(prepareImport(ambiguous),/presenti WAV e MP3/);
    await rm(join(ambiguous.sources,`${first.id}.mp3`));await rm(join(ambiguous.sources,`${first.id}.wav`));
    await symlink(originalA,join(ambiguous.sources,`${first.id}.wav`));
    await assert.rejects(prepareImport(ambiguous),/fuori dalla cartella/);
  });
  console.log(`Telecronaca importa v1.02: ${cases} gruppi PASS.`);
}finally{await rm(root,{recursive:true,force:true});}

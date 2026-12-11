// Prepara soltanto testi, copertura e piano: nessuna rete, voce o asset runtime.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { validatePlan } from './importa-audio-telecronaca.mjs';

const root = new URL('../', import.meta.url);
const json = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const sourcePath = 'docs/telecronaca/repertorio-v122.json';
const voices = { play_by_play: 'Algieba', analyst: 'Orus' };
const style = {
  play_by_play: 'Cronista sportivo italiano. Ritmo pronto, circa 190 parole al minuto; dizione naturale. Energia moderata, senza urlare. Leggi solo il testo, senza preambolo, musica o silenzio iniziale.',
  analyst: 'Commentatore tecnico italiano. Tono competente e conversazionale; ritmo pronto, circa 185 parole al minuto. Leggi solo il testo, senza preambolo, musica o silenzio iniziale.',
};
const count = text => Array.from(text).length;
const words = text => text.match(/[\p{L}\p{N}]+(?:[’'][\p{L}\p{N}]+)*/gu)?.length || 0;
const sum = values => values.reduce((a, b) => a + b, 0);
const group = (rows, key) => Map.groupBy(rows, key);
const goalTypes = new Set(['goal', 'equalizer', 'lead_change', 'deficit_reduced', 'maximum_lead', 'scoring_run', 'penalty_goal']);
const emotionalGoal = p => p.speaker === 'play_by_play' && (goalTypes.has(p.event) || p.event === 'shootout_goal');
function direction(p) {
  if (p.speaker === 'analyst') return style.analyst;
  const tone = emotionalGoal(p) ? ' Gol: emozione presente ma controllata.'
    : p.event === 'pass' ? ' Azione ordinaria: tono calmo e scorrevole.'
      : ' Chiamata chiara, senza enfasi artificiale.';
  return style.play_by_play + tone + (p.requiredFacts.includes('late_game') ? ' Finale in bilico: tensione nel ritmo, senza urla.' : '');
}

export async function prepareRepertoire() {
  const [source, base, audit] = await Promise.all([
    json(sourcePath), json('src/telecronaca/dati/frasi-audio-v121.json'), json('docs/telecronaca/copertura-v122-base.json'),
  ]);
  const sourceBytes = await readFile(new URL(sourcePath, root));
  const baseBytes = await readFile(new URL(source.sourceCatalog, root));
  assert.equal(createHash('sha256').update(baseBytes).digest('hex'), source.sourceSha256);
  assert.equal(source.phrases.length, 300);
  const approvalPath = 'docs/telecronaca/approvazione-v122.json';
  const approval = await json(approvalPath).catch(e => { if (e.code === 'ENOENT') return null; throw e; });
  const authorized = !!approval;
  assert.equal(source.newPaidAudioApproved, authorized);
  if (approval) {
    assert.equal(approval.maximumClips, 300);
    assert.equal(approval.phrasesSha256, createHash('sha256').update(JSON.stringify(source.phrases)).digest('hex'));
    assert.deepEqual(approval.voices, voices);
    assert.equal(approval.unlimitedOrFutureProductionApproved, false);
  }
  const baseFamily = (event, speaker) => base.phrases.find(p => p.event === event && p.speaker === speaker)?.family;
  const clips = source.phrases.map(p => ({
    ...p, phraseId: p.id, voice: voices[p.speaker], intensity: emotionalGoal(p) ? 'high' : p.speaker === 'analyst' || p.event === 'pass' ? 'low' : 'medium',
    family: goalTypes.has(p.event) ? baseFamily('goal', p.speaker) || 'v122:goal'
      : baseFamily(p.event, p.speaker) || `v122:${p.event}`,
    cooldownMs: p.speaker === 'analyst' ? 90000 : 45000,
    mode: 'guarded', variables: [], bindings: {},
    generationInput: { prompt: p.text, style_instructions: direction(p), voice: voices[p.speaker] },
  }));
  const spoken = sum(clips.map(c => count(c.text)));
  const prepared = sum(clips.map(c => count(c.generationInput.prompt) + count(c.generationInput.style_instructions)));
  const plan = {
    schemaVersion: 1, version: 'v122', status: authorized ? 'authorized-audio-plan' : 'awaiting-new-audio-approval',
    purpose: '300 nuove frasi intere; conservare i 90 testi registrati e i 477 nomi. Non è un manifest runtime.',
    model: 'google/gemini-3.8-flash-tts', language: 'it', source: sourcePath,
    sourceSha256: createHash('sha256').update(sourceBytes).digest('hex'),
    generation: { approvedForGeneration: authorized, approvalFile: authorized ? approvalPath : null, providerRequestsByThisTool: 0,
      previous509ApprovalApplies: false, speakers: voices,
      measureAfterGeneration: ['duration', 'bytes', 'sha256', 'spoken-text-correspondence', 'listening'],
      activationBlockedUntil: [...(authorized ? [] : ['Nuova approvazione del lotto']), 'Asset reali importati e controllati', 'Cache entro 24 MiB con l’intero repertorio', 'Integrazione e CI sull’ultimo commit'],
    },
    metrics: { clips: clips.length, spokenCharacters: spoken, promptAndStyleCharacters: prepared,
      publicListPrice: { checked: '2026-12-11', usdPer1000Characters: 0.045 },
      arithmeticSpokenOnlyUsd: Number((spoken * 0.045 / 1000).toFixed(4)),
      arithmeticPromptAndStyleUsd: Number((prepared * 0.045 / 1000).toFixed(4)),
      providerEstimate: { status: 'unavailable', reason: 'Endpoint non coperto dai preventivi automatici; verificato il 2026-12-11 senza generare audio.', totalUsd: null },
      limitation: 'Semplice calcolo del listino sui caratteri Unicode: non preventivo automatico, fattura o limite garantito. Nessuna richiesta a pagamento effettuata.',
    }, clips,
  };
  validatePlan(plan);
  const all = [...base.phrases, ...clips];
  const coverage = audit.events.map(event => ({
    event: event.event, recorded: event.audioExact,
    proposed: clips.filter(p => p.event === event.event).length,
    afterImport: all.filter(p => p.event === event.event).length,
    note: event.note || null,
  }));
  assert.ok(coverage.every(e => e.afterImport > 0));
  const groups = [...group(source.phrases, p => p.semanticGroup)].map(([name, phrases]) => ({
    group: name, event: phrases[0].event, speaker: phrases[0].speaker, variants: phrases.length,
    guardSets: new Set(phrases.map(p => JSON.stringify([...p.requiredFacts].sort()))).size,
    requiredFacts: phrases[0].requiredFacts, intent: phrases[0].intent,
  }));
  assert.ok(groups.every(g => g.guardSets === 1), 'Le varianti intercambiabili devono avere le stesse guardie');
  const estimatedNewSeconds = sum(clips.map(p => Math.max(0.7, words(p.text) / (p.speaker === 'analyst' ? 185 : 190) * 60)));
  const importedAudio = await json('src/telecronaca/dati/audio-v122.json').catch(e => { if (e.code === 'ENOENT') return null; throw e; });
  const audioIntegrated = importedAudio?.clips?.length === 390;
  const report = {
    schemaVersion: 1, baseCommit: source.baseCommit, status: audioIntegrated ? 'recorded-audio-integrated' : 'proposal-not-audio',
    before: { recordedPhrases: 90, nameClips: 477, exactEvents: 21 },
    afterAudioApprovalAndIntegration: { phrases: all.length, newPhrases: clips.length, nameClips: 477, exactEvents: coverage.length },
    groups, events: coverage,
    capacity: { decodedLimitBytes: 24 * 1024 * 1024, measuredCurrentMatchBytes: 15030720,
      estimatedAdditionalDecodedBytes: Math.ceil(estimatedNewSeconds * 24000 * 4),
      estimateMethod: 'Conteggio parole a 190/185 parole al minuto, minimo 0,7 s; PCM mono 24 kHz. Non sono durate o memoria misurate delle nuove voci.',
      preloadAllAllowed: false,
      nextImplementation: 'Conservare i file compressi offline dopo prepare; decodifica e ricambio anticipati fuori dal ciclo del gioco, cache limitata a 24 MiB e almeno una variante pronta per i casi prioritari. play non scarica. Verificare su asset reali prima di attivare il repertorio.',
    },
  };
  const md = `# Repertorio — 300 nuove frasi${audioIntegrated ? ' registrate' : ' proposte'}\n\nBase: main e5b0adb, PR #104 unita. ${audioIntegrated ? '**Le 300 nuove registrazioni sono state importate; il repertorio comprende 390 frasi e riutilizza le 477 chiamate nominali.** Esiti della produzione in [generazione](generazione-v122.json); integrazione e limiti nelle [verifiche](../verifiche/v122/README.md).' : '**Sono testi pronti per la registrazione, non nuove voci già presenti nel gioco.** La versione attiva conserva 90 frasi e 477 chiamate nominali.'}\n\nIl lotto propone 300 enunciati: ${clips.filter(p => p.speaker === 'play_by_play').length} Algieba e ${clips.filter(p => p.speaker === 'analyst').length} Orus. ${audioIntegrated ? 'Il repertorio registrato comprende **390 frasi e 477 nomi**' : 'Dopo registrazione e integrazione si arriverebbe a **390 frasi e 477 nomi**'}, con copertura diretta dei 33 tipi oggi emessi. Non equivale a coprire i 174 temi dell’archivio: tattica, competizioni e altre situazioni richiedono ancora osservazioni verificate.\n\n[Testi completi](repertorio-v122.json) · [Piano registrazione](piano-audio-v122.json) · [Copertura proposta](copertura-v122-proposta.json) · [Audit del motore](copertura-v122-base.json).\n\n## Varianti intercambiabili\n\nOgni gruppo sotto ha lo stesso evento, voce e insieme di condizioni; le altre situazioni non vengono contate come varianti della stessa chiamata. La regia mantiene scelta fra le varianti meno usate, pause, scadenze e precedenza al gol. Non si aggiungono passaggi al gioco per far parlare il cronista.\n\n| Gruppo | Voce | Nuove alternative | Evento |\n| --- | --- | ---: | --- |\n${groups.map(g => `| ${g.group} | ${voices[g.speaker]} | ${g.variants} | ${g.event} |`).join('\n')}\n\n## Copertura degli eventi\n\n| Evento reale | Frasi registrate | Proposte nuove | Totale dopo importazione |\n| --- | ---: | ---: | ---: |\n${coverage.map(e => `| ${e.event} | ${e.recorded} | ${e.proposed} | ${e.afterImport} |`).join('\n')}\n\n## Vincoli prima dell’attivazione\n\nIl consenso precedente riguardava 509 clip già completate. ${authorized ? 'Ale ha autorizzato questo lotto di 300 clip: [consenso specifico](approvazione-v122.json). Il consenso non si estende a produzioni future; lo strumento prepara soltanto file e non chiama TTS.' : 'Questo lotto non è ancora autorizzato: nessuna nuova TTS o modifica al catalogo attivo.'} Nessuna modifica ai controlli o al gameplay. I cognomi già registrati si riutilizzano interi.\n\nIl listino verificato è 0,045 USD per 1.000 caratteri. Il lotto contiene ${spoken.toLocaleString('it-IT')} caratteri parlati e ${prepared.toLocaleString('it-IT')} includendo le istruzioni: calcolo aritmetico ${plan.metrics.arithmeticSpokenOnlyUsd.toFixed(2)} / ${plan.metrics.arithmeticPromptAndStyleUsd.toFixed(2)} USD. Non è un preventivo automatico o una cifra finale garantita.\n\nLa cache misurata nella precedente v1.21 occupava 15.030.720 byte su 24 MiB: precaricare e decodificare tutte le nuove frasi insieme non è consentito. L’attivazione usa una cache con ricambio entro lo stesso tetto, conservando i compressi entro 12 MiB: riscaldamento fuori dal ciclo del gioco, nessuna rete da play e precedenza alle chiamate urgenti. Il piano TTS resta congelato alla preparazione; durate e memoria reali sono separate dalle stime e riportate in produzione e verifiche. La naturalezza estesa resta da ascoltare.\n`;
  return new Map([
    ['docs/telecronaca/piano-audio-v122.json', JSON.stringify(plan, null, 2) + '\n'],
    ['docs/telecronaca/copertura-v122-proposta.json', JSON.stringify(report, null, 2) + '\n'],
    ['docs/telecronaca/repertorio-v122.md', md],
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outputs = await prepareRepertoire();
  const write = process.argv.includes('--scrivi');
  for (const [path, content] of outputs) {
    const url = new URL(path, root);
    if (write) await writeFile(url, content);
    else assert.equal(await readFile(url, 'utf8'), content, `Piano non aggiornato: ${path}`);
  }
  console.log(`PASS piano editoriale: ${outputs.size} file, 300 nuove frasi; nessuna generazione audio`);
}

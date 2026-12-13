// Piano editoriale e di registrazione: nessuna chiamata a servizi e nessun asset inventato.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { validatePlan } from './importa-audio-telecronaca.mjs';
import { topicForPhrase } from '../src/telecronaca/argomenti.js';

const ROOT = new URL('../', import.meta.url);
const BASE = 'src/telecronaca/dati/frasi-audio-v122.json';
const APPROVAL = 'docs/telecronaca/approvazione-v123.json';
const SOURCES = ['azione', 'contesto', 'tecnica'].map(part => `docs/telecronaca/repertorio-v123-${part}.json`);
const EXPECTED = [640, 670, 600];
const VOICES = { play_by_play: 'Algieba', analyst: 'Orus' };
const GOALS = new Set(['goal', 'equalizer', 'lead_change', 'deficit_reduced', 'maximum_lead', 'scoring_run', 'penalty_goal']);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
export const normalizedText = text => text.normalize('NFKC').toLocaleLowerCase('it-IT').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const count = text => Array.from(text).length;
function directions(p) {
  if (p.speaker === 'analyst') return 'Commento tecnico italiano, voce naturale e competente, ritmo pronto di 185 parole al minuto. Leggi solo il testo, senza preambolo né musica.';
  const tone = GOALS.has(p.event) || p.event === 'shootout_goal' ? 'Emozione sportiva controllata, senza urlare.' : 'Tono sportivo naturale, senza enfasi artificiale.';
  return `Telecronaca italiana, ritmo pronto di 190 parole al minuto. ${tone} Leggi solo il testo, senza preambolo né musica.`;
}

export function validateRepertoireApprovalV123(approval, { sources, clips, baseCatalogSha256, arithmeticPromptAndStyleUsd }) {
  assert.equal(approval.maximumClips, 1910, 'Consenso limitato alle 1.910 nuove clip');
  assert.deepEqual(approval.scope, { newPhrases: clips.length,
    play_by_play: clips.filter(p => p.speaker === 'play_by_play').length,
    analyst: clips.filter(p => p.speaker === 'analyst').length, newNames: 0 }, 'Ambito del consenso diverso dal lotto');
  assert.equal(approval.model, 'google/gemini-3.8-flash-tts');
  assert.deepEqual(approval.voices, VOICES);
  assert.equal(approval.unlimitedOrFutureProductionApproved, false);
  assert.equal(approval.previous509And300ApprovalsApply, false);
  assert.deepEqual(approval.sources, sources, 'Le sorgenti sono cambiate dopo il consenso');
  assert.equal(approval.baseCatalogSha256, baseCatalogSha256, 'Il catalogo preservato è cambiato');
  assert.equal(approval.phrasesSha256, hash(JSON.stringify(clips)), 'Le clip o i relativi metadati sono cambiati dopo il consenso');
  assert.equal(approval.arithmeticPromptAndStyleUsdAtApproval, arithmeticPromptAndStyleUsd);
  assert.ok(Number.isFinite(approval.approximateBudgetUsd) && approval.approximateBudgetUsd > 0);
  assert.ok(arithmeticPromptAndStyleUsd <= approval.approximateBudgetUsd, 'Il calcolo supera il budget autorizzato');
  assert.ok(typeof approval.question === 'string' && approval.question.trim());
  assert.ok(typeof approval.answer === 'string' && approval.answer.trim());
  return approval;
}

export async function prepareRepertoireV123() {
  const baseBytes = await readFile(new URL(BASE, ROOT)), base = JSON.parse(baseBytes);
  assert.equal(base.phrases.length, 390);
  const adapter = await readFile(new URL('src/telecronaca/adapter.js', ROOT), 'utf8');
  const facts = new Set(base.phrases.flatMap(p => p.requiredFacts));
  for (const gesture of ['shot', 'polso', 'torsione', 'beduina', 'sciarpa', 'colonnello', 'schizzo', 'rovesciata']) facts.add(`shot.gesture.${gesture}`);
  const ids = new Set(), texts = new Set(base.phrases.map(p => `${p.speaker}:${normalizedText(p.text)}`));
  const sources = [], groups = [], clips = [];
  for (const [sourceIndex, path] of SOURCES.entries()) {
    const bytes = await readFile(new URL(path, ROOT)), source = JSON.parse(bytes);
    assert.ok(Object.hasOwn(VOICES, source.speaker), path);
    let sourceCount = 0;
    for (const group of source.groups) {
      assert.ok(typeof group.id === 'string' && group.id.length && !ids.has(group.id), `${path}: gruppo unico`); ids.add(group.id);
      assert.match(group.event, /^[a-z][a-z0-9_]*$/);
      assert.ok(Array.isArray(group.requiredFacts) && group.requiredFacts.length, `${group.id}: guardie obbligatorie`);
      assert.equal(new Set(group.requiredFacts).size, group.requiredFacts.length);
      for (const fact of group.requiredFacts) assert.ok(facts.has(fact) || adapter.includes(`'${fact}'`), `${group.id}: fatto non osservato ${fact}`);
      assert.ok(typeof group.intent === 'string' && group.intent.trim());
      assert.ok(Array.isArray(group.variants) && group.variants.length >= 5, `${group.id}: varianti effettive`);
      assert.ok(!(group.requiredFacts.includes('save.heldConfirmed') && group.requiredFacts.includes('save.actualReboundNotHeld')), group.id);
      assert.ok(!(group.requiredFacts.includes('shot.leftHandedAtRelease') && group.requiredFacts.includes('shot.rightHandedAtRelease')), group.id);
      const groupId = group.id.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').toLowerCase();
      const familyEvent = GOALS.has(group.event) ? 'goal' : group.event;
      const family = base.phrases.find(p => p.event === familyEvent && p.speaker === source.speaker)?.family || `v123:${familyEvent}`;
      for (const [index, text] of group.variants.entries()) {
        assert.ok(typeof text === 'string' && text.trim() === text && text.length > 2 && !/[{}]/.test(text), `${group.id}: testo intero`);
        const key = `${source.speaker}:${normalizedText(text)}`;
        assert.ok(!texts.has(key), `${group.id}: duplicato normalizzato: ${text}`); texts.add(key);
        const id = `w7v123_${groupId}_${String(index + 1).padStart(2, '0')}`;
        const p = { id, phraseId: id, event: group.event, speaker: source.speaker, voice: VOICES[source.speaker], text,
          intensity: source.speaker === 'analyst' ? 'low' : GOALS.has(group.event) || group.event === 'shootout_goal' ? 'high' : 'medium',
          family, requiredFacts: [...group.requiredFacts], variables: [], bindings: {}, mode: 'guarded',
          cooldownMs: source.speaker === 'analyst' ? 90000 : 45000, intent: group.intent, editorialGroup: group.id };
        p.semanticGroup = topicForPhrase(p);
        if (p.event === 'replay' && p.speaker === 'analyst') p.relevance = p.requiredFacts.some(f => !['replay.confirmedGoalAction', 'goal.confirmed'].includes(f)) ? 2 : 0;
        p.generationInput = { prompt: text, style_instructions: directions(p), voice: p.voice };
        clips.push(p); sourceCount++;
      }
      groups.push({ id: group.id, event: group.event, speaker: source.speaker, requiredFacts: group.requiredFacts,
        intent: group.intent, variants: group.variants.length });
    }
    assert.equal(sourceCount, EXPECTED[sourceIndex], `${path}: numero di frasi`);
    sources.push({ path, sha256: hash(bytes), phrases: sourceCount });
  }
  assert.equal(clips.length, 1910);
  const spoken = clips.reduce((n, p) => n + count(p.text), 0);
  const input = clips.reduce((n, p) => n + count(p.text) + count(p.generationInput.style_instructions), 0);
  const approvalBytes = await readFile(new URL(APPROVAL, ROOT));
  const approval = validateRepertoireApprovalV123(JSON.parse(approvalBytes), { sources, clips,
    baseCatalogSha256: hash(baseBytes), arithmeticPromptAndStyleUsd: Number((input * 0.045 / 1000).toFixed(4)) });
  const plan = { schemaVersion: 1, version: 'v123', status: 'authorized',
    purpose: '1.910 nuove frasi intere da registrare: obiettivo 2.300 frasi più i 477 cognomi già disponibili. Questo piano non è audio.',
    model: 'google/gemini-3.8-flash-tts', language: 'it', sources, baseCatalog: BASE, baseCatalogSha256: hash(baseBytes),
    generation: { approvedForGeneration: true, approvalFile: APPROVAL, approvalSha256: hash(approvalBytes),
      phrasesSha256: approval.phrasesSha256, approximateBudgetUsd: approval.approximateBudgetUsd, providerRequestsByThisTool: 0,
      previous509And300ApprovalsAlreadyCompleted: true, unlimitedProductionApproved: false, speakers: VOICES,
      activationBlockedUntil: ['Clip reali importate e verificate',
        'Prova offline dell’intero archivio entro i limiti RAM', 'Verifiche di regia, ascolto e CI sull’ultimo commit'] },
    metrics: { clips: clips.length, spokenCharacters: spoken, promptAndStyleCharacters: input,
      publicListPrice: { checked: '2026-12-12', usdPer1000Characters: 0.045 },
      arithmeticSpokenOnlyUsd: Number((spoken * 0.045 / 1000).toFixed(4)),
      arithmeticPromptAndStyleUsd: Number((input * 0.045 / 1000).toFixed(4)),
      providerEstimate: { status: 'unavailable', totalUsd: null },
      limitation: 'Calcolo aritmetico del listino, non preventivo totale garantito né fattura. Nessuna nuova clip prodotta da questo strumento.' }, clips };
  validatePlan(plan);
  const all = [...base.phrases, ...clips];
  const events = [...new Set(all.map(p => p.event))].sort().map(event => ({ event,
    existing: base.phrases.filter(p => p.event === event).length,
    newPlayByPlay: clips.filter(p => p.event === event && p.speaker === 'play_by_play').length,
    newAnalyst: clips.filter(p => p.event === event && p.speaker === 'analyst').length }));
  const report = { schemaVersion: 1, status: 'authorized-recording-plan-only', recordedNow: 390, namesRecorded: 477,
    plannedNew: 1910, targetPhrases: 2300, speakersAfterRecording: Object.fromEntries(Object.keys(VOICES).map(s => [s, all.filter(p => p.speaker === s).length])),
    approval: { path: APPROVAL, sha256: hash(approvalBytes), maximumClips: approval.maximumClips, approximateBudgetUsd: approval.approximateBudgetUsd },
    sources, groups, events, metrics: plan.metrics,
    limitations: ['Le 1.910 frasi nuove non sono ancora registrazioni.', 'I 174 temi storici non sono tutti implementati dal motore.',
      'Guardie e unicità sono controllate automaticamente; naturalezza, ridondanze semantiche e pronuncia richiedono revisione editoriale e ascolto.'] };
  const md = `# Espansione della telecronaca a 2.300 frasi\n\n**Budget autorizzato: circa ${approval.approximateBudgetUsd} USD. Le nuove registrazioni sono ancora da produrre.** La base del piano comprende 390 frasi e 477 nomi preservati. La nuova produzione contiene **1.910 frasi**, in ${groups.length} gruppi contestuali e ${new Set(clips.map(p => p.event)).size} tipi di evento. Dopo registrazione: ${report.speakersAfterRecording.play_by_play} frasi Algieba e ${report.speakersAfterRecording.analyst} Orus. Non equivale a coprire tutti i 174 temi storici.\n\n[Testi e piano](piano-audio-v123.json) · [Guardie e copertura](copertura-v123.json)\n\nOgni gruppo ha varianti con lo stesso insieme di fatti richiesti; non si generano nomi o numeri componendo frammenti. Il selettore alterna frasi e argomenti, conserva pause e priorità e non cambia la partita per far parlare le voci. I gruppi nuovi comprendono anche recuperi, contatti del muro, rimesse, cambi e rientri realmente annunciati dal motore. Un muro non viene confuso con un tiro definitivamente respinto.\n\nIl lotto usa ${spoken.toLocaleString('it-IT')} caratteri parlati e ${input.toLocaleString('it-IT')} contando le istruzioni. Al listino verificato: **${plan.metrics.arithmeticSpokenOnlyUsd.toFixed(2)} / ${plan.metrics.arithmeticPromptAndStyleUsd.toFixed(2)} USD**, semplice calcolo dei caratteri, senza preventivo finale garantito. Ale ha autorizzato circa ${approval.approximateBudgetUsd} USD per questo lotto di ${approval.maximumClips.toLocaleString('it-IT')} nuove clip. [Consenso specifico](approvazione-v123.json). I consensi precedenti coprivano lotti già completati e non autorizzano produzioni future; la fattura di questo lotto non è ancora nota.\n\nL’archivio compresso viene preparato localmente: obiettivo massimo 128 MiB persistenti, 12 MiB di compressi RAM e 24 MiB PCM. Nessuna chiamata AI in partita, nessun download dalla riproduzione o dal riscaldamento delle clip. L’attivazione richiede la prova dell’intero lotto reale: gli esiti si trovano nelle verifiche della versione.\n\n| Evento | Registrate nella base v1.22 | Nuove Algieba | Nuove Orus |\n| --- | ---: | ---: | ---: |\n${events.map(e => `| ${e.event} | ${e.existing} | ${e.newPlayByPlay} | ${e.newAnalyst} |`).join('\n')}\n`;
  return new Map([['docs/telecronaca/piano-audio-v123.json', json(plan)], ['docs/telecronaca/copertura-v123.json', json(report)],
    ['docs/telecronaca/copertura-v123.md', md]]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outputs = await prepareRepertoireV123();
  for (const [path, content] of outputs) {
    if (process.argv.includes('--scrivi')) await writeFile(new URL(path, ROOT), content);
    else assert.equal(await readFile(new URL(path, ROOT), 'utf8'), content, `${path}: piano non aggiornato`);
  }
  console.log('PASS piano v123: 1.910 testi nuovi, obiettivo 2.300 frasi; nessuna generazione audio');
}

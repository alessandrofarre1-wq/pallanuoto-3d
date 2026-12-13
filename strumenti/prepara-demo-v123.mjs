#!/usr/bin/env node
// Compone una scena d'ascolto da clip v123 importate. Non genera o modifica audio.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyPublicClips } from './assembla-telecronaca-v123.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const PATHS = Object.freeze({
  plan: 'docs/telecronaca/piano-audio-v123.json',
  manifest: 'src/telecronaca/dati/audio-v123.json',
  names: 'src/telecronaca/dati/nomi-audio-v121.json',
  page: 'public/telecronaca-demo-v123.html',
  cues: 'public/telecronaca-demo-v123.json',
});
const VOICES = Object.freeze({ play_by_play: 'Algieba', analyst: 'Orus' });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = async path => {
  const bytes = await readFile(resolve(ROOT, path));
  return { bytes, value: JSON.parse(bytes.toString('utf8')) };
};
const textEscape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const jsonEscape = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const rounded = value => Math.round(value * 1000) / 1000;
const P = ['pass.receptionConfirmed', 'pass.sameSequenceIdentity'];
const R = ['replay.actualPlaybackActive', 'replay.confirmedGoalAction', 'goal.confirmed'];
const E = ['period.endConfirmedAfterPendingShotOrPenalty', 'period.actualBreakFollows', 'match.notFinallyEnded'];
const T = ['timeout.officiallyStarted', 'timeout.requestingTeamVerified'];
const live = Object.freeze({ phase: 'live' });
const quietPass = Object.freeze({ phase: 'live', quietAnalysisAllowed: true });
const pause = Object.freeze({ phase: 'pause' });
const cue = (clipId, expectedText, fixtureFacts, context) => ({ clipId, expectedText, fixtureFacts, context });

// Questi fatti sono POSATI dalla sceneggiatura, non osservazioni di una partita.
// Ogni scena ha una catena distinta; B risponde ad A della medesima azione.
export const SCRIPTED_SCENES = Object.freeze([
  { id: 'lancio-centro', title: 'Un lancio lungo trova il centro', cues: [
    cue('w7v123_v123_azione_pass_lungo_centro_01', 'Il lancio lungo trova ricezione sotto porta.',
      [...P, 'pass.longConfirmed', 'pass.centerReception'], quietPass),
    cue('w7v123_v123_tecnica_passaggio_lungo_centro_01', 'Il lancio lungo arriva davanti alla porta, con una ricezione nella zona centrale.',
      [...P, 'pass.longConfirmed', 'pass.centerReception'], quietPass),
  ] },
  { id: 'scarico', title: 'La palla torna fuori', cues: [
    cue('w7v123_v123_azione_pass_ritorno_esterno_02', 'Si torna fuori, il compagno riceve.',
      [...P, 'pass.returnedOutside', 'pass.perimeterReception'], quietPass),
    cue('w7v123_v123_tecnica_passaggio_scarico_01', 'La palla torna fuori: chi riceve deve farsi trovare con il braccio libero.',
      [...P, 'pass.returnedOutside', 'pass.perimeterReception'], quietPass),
  ] },
  { id: 'colonnello', title: 'Tiro, gol e replay del colonnello', cues: [
    cue('w7v123_v123_azione_shot_colonnello_01', 'Prova il tiro in colonnello.',
      ['shot.actualRelease', 'shot.shooterSnapshot', 'shot.gesture.colonnello'], live),
    cue('w7v123_v123_azione_goal_confermato_01', 'Il pallone è entrato, gol.', ['goal.confirmed'], pause),
    cue('w7v123_v123_tecnica_colonnello_01', 'Nel colonnello, il tiro deve trovare spazio nella posizione di nuotata.',
      [...R, 'shot.gesture.colonnello'], { phase: 'replay', replayId: 'demo-colonnello' }),
  ] },
  { id: 'sciarpa', title: 'Tiro, gol e replay della sciarpa', cues: [
    cue('w7v123_v123_azione_shot_sciarpa_01', 'Prova una sciarpa verso la porta.',
      ['shot.actualRelease', 'shot.shooterSnapshot', 'shot.gesture.sciarpa'], live),
    cue('w7v123_v123_azione_goal_confermato_02', 'La palla finisce dentro la porta.', ['goal.confirmed'], pause),
    cue('w7v123_v123_tecnica_sciarpa_01', 'Nella sciarpa, il pallone segue il movimento del braccio intorno al corpo.',
      [...R, 'shot.gesture.sciarpa'], { phase: 'replay', replayId: 'demo-sciarpa' }),
  ] },
  { id: 'beduina', title: 'Tiro, gol e replay della beduina', cues: [
    cue('w7v123_v123_azione_shot_beduina_01', 'Parte una beduina verso la porta.',
      ['shot.actualRelease', 'shot.shooterSnapshot', 'shot.gesture.beduina'], live),
    cue('w7v123_v123_azione_goal_confermato_03', "C'è il gol su questa conclusione.", ['goal.confirmed'], pause),
    cue('w7v123_v123_tecnica_beduina_01', 'Nella beduina, la porta va localizzata prima di completare il gesto.',
      [...R, 'shot.gesture.beduina'], { phase: 'replay', replayId: 'demo-beduina' }),
  ] },
  { id: 'parata-timeout', title: 'Una parata, poi la pausa della panchina', cues: [
    { ...cue('w7v123_v123_azione_save_presa_01', 'La parata termina col pallone trattenuto.',
      ['shot.goalkeeperContactConfirmed', 'contact.playerIsGoalkeeper', 'shot.finalOutcomeResolved',
        'shot.finalOutcomeNoGoal', 'save.heldConfirmed'], live), chainId: 'demo-parata' },
    { ...cue('w7v123_v123_contesto_timeout_01', 'Timeout, si ferma il gioco.', T, pause), chainId: 'demo-timeout' },
    { ...cue('w7v123_v123_tecnica_timeout_consegne_01', 'Nel timeout, poche parole precise aiutano più di tante indicazioni tutte insieme.', T, pause), chainId: 'demo-timeout' },
  ] },
  { id: 'tripletta', title: 'Un terzo gol personale nella scena scritta', fixturePlayerGoals: 3, cues: [
    cue('w7v123_v123_azione_goal_confermato_04', 'Segna, il tiro è in rete.', ['goal.confirmed'], pause),
    cue('w7v123_v123_tecnica_tre_gol_01', 'Con questa conclusione arriva la tripletta: tre reti personali nella partita.',
      [...R, 'player_hat_trick'], { phase: 'replay', replayId: 'demo-tripletta' }),
  ] },
  { id: 'polso', title: 'Tiro, gol e replay del polso', cues: [
    cue('w7v123_v123_azione_shot_polso_01', 'Il tiro viene via di polso.',
      ['shot.actualRelease', 'shot.shooterSnapshot', 'shot.gesture.polso'], live),
    cue('w7v123_v123_azione_goal_confermato_05', 'È gol, il pallone è passato.', ['goal.confirmed'], pause),
    cue('w7v123_v123_tecnica_polso_01', 'Nel colpo di polso, il controllo delle dita completa la spinta.',
      [...R, 'shot.gesture.polso'], { phase: 'replay', replayId: 'demo-polso' }),
  ] },
  { id: 'intervallo', title: 'La pausa fra i periodi', cues: [
    cue('w7v123_v123_contesto_fine_periodo_01', "Fine del periodo, si va all'intervallo.", E, pause),
    cue('w7v123_v123_tecnica_intervallo_12', 'La pausa dà modo di riprendere fiato prima che torni il pallone.', E, pause),
  ] },
]);

/** Verifica la sceneggiatura contro il piano congelato, senza inventare file o durate. */
export function selectScriptedPhrases(plan) {
  assert.equal(plan.version, 'v123');
  assert.equal(plan.clips.length, 1910, 'Piano completo del lotto v123');
  const phrases = new Map(plan.clips.map(p => [p.id, p]));
  assert.equal(phrases.size, plan.clips.length, 'ID del piano distinti');
  const selected = [];
  for (const scene of SCRIPTED_SCENES) {
    const heard = new Map();
    for (const definition of scene.cues) {
      const p = phrases.get(definition.clipId);
      assert.ok(p, `${definition.clipId}: frase assente dal piano`);
      assert.equal(p.id, p.phraseId, `${p.id}: ID originale`);
      assert.equal(p.text, definition.expectedText, `${p.id}: testo esatto della selezione`);
      assert.equal(p.voice, VOICES[p.speaker], `${p.id}: voce del piano`);
      assert.deepEqual(p.variables, [], `${p.id}: enunciato intero senza variabili`);
      const facts = new Set(definition.fixtureFacts);
      for (const f of p.requiredFacts) assert.ok(facts.has(f), `${p.id}: fatto non posato dalla scena: ${f}`);
      const chainId = definition.chainId || `demo-${scene.id}`;
      if (p.speaker === 'analyst') {
        const before = heard.get(chainId);
        assert.ok(before, `${p.id}: manca la chiamata A della stessa catena`);
        assert.ok(['pause', 'replay'].includes(definition.context.phase)
          || p.event === 'pass' && definition.context.quietAnalysisAllowed === true, `${p.id}: finestra B`);
        if (p.event === 'replay') assert.ok(before.some(a => a.requiredFacts.includes('goal.confirmed')), `${p.id}: gol A della catena`);
        else assert.ok(before.some(a => a.event === p.event), `${p.id}: stesso evento della risposta`);
      } else {
        heard.set(chainId, [...(heard.get(chainId) || []), p]);
      }
      if (facts.has('player_hat_trick')) assert.equal(scene.fixturePlayerGoals, 3, 'Tripletta solo nella fixture dichiarata');
      selected.push({ sceneId: scene.id, sceneTitle: scene.title, chainId,
        clipId: p.id, event: p.event, speaker: p.speaker, voice: p.voice, text: p.text,
        context: definition.context, requiredFacts: p.requiredFacts, fixtureFacts: definition.fixtureFacts });
    }
  }
  assert.equal(new Set(selected.map(c => c.clipId)).size, selected.length, 'Nessuna registrazione ripetuta nella demo');
  return selected;
}

/** La durata del parlato arriva esclusivamente dalle registrazioni importate. */
export function placeCues(clips) {
  assert.ok(Array.isArray(clips) && clips.length > 1, 'Almeno due clip nella scena');
  for (const clip of clips) assert.ok(Number.isFinite(clip.duration) && clip.duration > 0, `${clip.clipId}: durata reale positiva`);
  const gaps = clips.map((c, i) => i === clips.length - 1 ? 0
    : c.sceneId !== clips[i + 1].sceneId ? 1.2 : clips[i + 1].speaker === 'analyst' ? 1.6 : .5);
  const spoken = clips.reduce((n, c) => n + c.duration, 0);
  const minimum = spoken + gaps.reduce((n, gap) => n + gap, 0);
  const duration = Math.max(75, minimum);
  assert.ok(duration <= 90, `Scena troppo lunga (${duration.toFixed(2)} s): scegliere clip più brevi senza alterarle`);
  const extra = (duration - minimum) / (clips.length - 1);
  let cursor = 0;
  const cues = clips.map((clip, i) => {
    const gapAfter = gaps[i] + (i < clips.length - 1 ? extra : 0);
    const result = { ...clip, start: rounded(cursor), end: rounded(cursor + clip.duration), gapAfter: rounded(gapAfter) };
    cursor += clip.duration + gapAfter;
    return result;
  });
  assert.ok(cursor >= 60 && cursor <= 90, 'Durata della scena fra 60 e 90 secondi');
  return { duration: rounded(cursor), spokenDuration: rounded(spoken), cues };
}

function libraryArticle(id, title, description, clips, search = false) {
  assert.ok(clips.length, `${id}: raccolta vuota`);
  const rows = clips.map(c => ({ id: c.id, label: c.label || c.text, text: c.text, url: c.url, duration: c.duration }));
  return `<article class="library"><h2>${title}</h2><p>${description}</p>
${search ? '<label>Cerca un cognome<input type="search" placeholder="Scrivi un cognome" autocomplete="off"></label>' : ''}
<label for="${id}">Scegli una registrazione</label><select id="${id}">${rows.map(c => `<option value="${textEscape(c.id)}">${textEscape(c.label)}</option>`).join('')}</select>
<p class="phrase"></p><audio controls preload="none"></audio><small class="duration"></small>
<script type="application/json">${jsonEscape(rows)}</script></article>`;
}

export function renderPage(demo, manifest, names) {
  const seconds = Math.round(demo.duration);
  const scenes = SCRIPTED_SCENES.map(scene => {
    const cues = demo.cues.filter(c => c.sceneId === scene.id);
    return `<li><strong>${textEscape(scene.title)}</strong><ul>${cues.map(c => `<li data-cue="${textEscape(c.clipId)}"><span>${c.voice}</span> ${textEscape(c.text)}</li>`).join('')}</ul></li>`;
  }).join('');
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WATERPOLO7 · Ascolta Algieba e Orus</title>
<style>body{margin:0;background:#071c28;color:#e8f4f7;font:17px/1.5 system-ui,sans-serif}main{max-width:820px;padding:24px;margin:auto}h1{font-size:30px;line-height:1.15}h2{font-size:22px;margin-bottom:0}article,section{padding:18px;border:1px solid #ffffff25;border-radius:14px;margin:20px 0;background:#102d3a}audio,select,input,progress{width:100%;margin:12px 0;box-sizing:border-box}select,input,button{font:inherit;min-height:44px;background:#071c28;color:inherit;border:1px solid #69e4db;border-radius:8px;padding:8px}button{margin:8px 8px 8px 0;cursor:pointer}button:disabled{opacity:.5;cursor:default}a{color:#69e4db}small{color:#b4cad3}p{max-width:68ch}.phrase{min-height:48px}ol{padding-left:24px}li{margin:8px 0}li ul{list-style:none;padding-left:8px}li ul li{padding:7px;border-radius:7px}li span{color:#69e4db;font-weight:600}.active{background:#ffffff18;outline:1px solid #69e4db}progress{accent-color:#69e4db}</style></head>
<body><main><a href="./">‹ Torna al gioco</a><p><small>WATERPOLO7 · TELECRONACA ITALIANA</small></p><h1>Algieba racconta. Orus spiega.</h1>
<p>Ascolta le due voci, poi scegli le singole registrazioni e i cognomi dei giocatori.</p>
<section aria-labelledby="demo-title"><h2 id="demo-title">Una scena d'ascolto · circa ${seconds} secondi</h2>
<p><strong>È una scena dimostrativa scritta, non la registrazione di una partita.</strong> I passaggi, i gol, i replay, la parata e le pause sono accostati per ascoltare come dialogano le due voci. Anche la tripletta appartiene alla scena scritta.</p>
<p>Le registrazioni sono complete: le pause separano le chiamate e le risposte tecniche.</p>
<button id="demo-start" type="button">Ascolta la scena</button><button id="demo-stop" type="button" disabled>Ferma</button>
<p id="demo-status" role="status" aria-live="polite">Algieba descrive l'azione; Orus interviene nei replay e nelle pause.</p>
<progress id="demo-progress" value="0" max="${demo.duration}" aria-label="Avanzamento della scena"></progress><audio id="demo-audio" preload="none"></audio>
<details><summary>Leggi la scena</summary><ol>${scenes}</ol></details>
<script id="demo-data" type="application/json">${jsonEscape(demo)}</script></section>
${libraryArticle('play_by_play', 'Algieba', 'Le azioni e i momenti della partita.', manifest.clips.filter(c => c.speaker === 'play_by_play'))}
${libraryArticle('analyst', 'Orus', 'Il commento tecnico su gesti e scelte.', manifest.clips.filter(c => c.speaker === 'analyst'))}
${libraryArticle('names', 'I giocatori', 'Le chiamate nominali già registrate con Algieba.', names.clips, true)}
<p><small>Audio locale preregistrato. Durante il gioco non viene generata alcuna voce.</small></p>
</main><script>
const allAudio = [...document.querySelectorAll('audio')];
const sequence = document.querySelector('#demo-audio'), data = JSON.parse(document.querySelector('#demo-data').textContent);
const start = document.querySelector('#demo-start'), stop = document.querySelector('#demo-stop'), status = document.querySelector('#demo-status'), progress = document.querySelector('#demo-progress');
let running = false, position = -1, timer = null, turn = 0;
function clearActive() { document.querySelectorAll('[data-cue].active').forEach(row => row.classList.remove('active')); }
function halt(message) {
  running = false; turn++; clearTimeout(timer); timer = null; sequence.pause(); clearActive();
  start.disabled = false; stop.disabled = true; if (message) status.textContent = message;
}
async function playCue(index, token) {
  if (!running || token !== turn) return;
  if (index >= data.cues.length) { progress.value = data.duration; halt('Scena terminata. Puoi riascoltarla o scegliere una registrazione.'); return; }
  position = index; const cue = data.cues[index]; clearActive();
  document.querySelector('[data-cue="' + cue.clipId + '"]').classList.add('active');
  status.textContent = cue.voice + ' · ' + cue.text; progress.value = cue.start; sequence.src = cue.url;
  try { await sequence.play(); } catch { if (token === turn) halt('Riproduzione non disponibile. Prova di nuovo o scegli una registrazione.'); }
}
start.addEventListener('click', () => {
  halt(); allAudio.forEach(player => player.pause()); progress.value = 0; running = true; start.disabled = true; stop.disabled = false;
  playCue(0, turn);
});
stop.addEventListener('click', () => halt('Scena fermata. Premi Ascolta per ricominciare.'));
sequence.addEventListener('ended', () => {
  if (!running) return; const token = turn, cue = data.cues[position]; progress.value = cue.end;
  timer = setTimeout(() => playCue(position + 1, token), cue.gapAfter * 1000);
});
sequence.addEventListener('timeupdate', () => { if (running && position >= 0) progress.value = data.cues[position].start + sequence.currentTime; });
sequence.addEventListener('error', () => { if (running) halt('Questa registrazione non è disponibile. Puoi riprovare dalla raccolta.'); });
for (const article of document.querySelectorAll('article.library')) {
  const clips = JSON.parse(article.querySelector('script').textContent), select = article.querySelector('select'), player = article.querySelector('audio');
  const update = () => {
    const clip = clips.find(c => c.id === select.value); player.pause(); player.hidden = !clip;
    article.querySelector('.phrase').textContent = clip ? clip.text : 'Nessun cognome trovato.';
    article.querySelector('.duration').textContent = clip ? clip.duration.toFixed(2) + ' secondi' : '';
    if (clip) player.src = clip.url; else player.removeAttribute('src');
  };
  const search = article.querySelector('input');
  if (search) search.addEventListener('input', () => {
    const normalize = value => value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
    const found = clips.filter(c => normalize(c.label + ' ' + c.text).includes(normalize(search.value)));
    select.replaceChildren(...found.map(c => new Option(c.label, c.id))); update();
  });
  select.addEventListener('change', update); update();
  player.addEventListener('play', () => { halt('La scena è ferma mentre ascolti una registrazione.'); allAudio.forEach(other => { if (other !== player) other.pause(); }); });
}
sequence.addEventListener('play', () => allAudio.forEach(player => { if (player !== sequence) player.pause(); }));
document.addEventListener('visibilitychange', () => { if (document.hidden) { halt('Riproduzione fermata. Premi Ascolta per ricominciare.'); allAudio.forEach(player => player.pause()); } });
</script></body></html>
`;
}

export async function prepareDemo() {
  const [planInput, manifestInput, namesInput] = await Promise.all([load(PATHS.plan), load(PATHS.manifest), load(PATHS.names)]);
  const { value: plan } = planInput, { value: manifest } = manifestInput, { value: names } = namesInput;
  const selected = selectScriptedPhrases(plan);
  for (const source of plan.sources) assert.equal(hash((await load(source.path)).bytes), source.sha256, `${source.path}: fonte congelata`);
  assert.equal(manifest.edition, 'v123');
  assert.equal(manifest.planSha256, hash(planInput.bytes), 'Manifest del piano esatto');
  assert.equal(manifest.clips.length, 2300, 'Manifest completo: 2.300 clip reali');
  assert.equal(manifest.preservedClips, 390);
  assert.equal(manifest.newClips, 1910);
  assert.equal(names.clips.length, 477, 'Chiamate nominali esistenti');
  assert.equal(hash(namesInput.bytes), '93163c4a1de780cc6752723125a597c2fdaf64e8c02b61881828a33896c0d357', 'Manifest nominale immutato');
  const byId = new Map(manifest.clips.map(c => [c.id, c]));
  assert.equal(byId.size, 2300, 'ID del manifest distinti');
  for (const phrase of plan.clips) {
    const clip = byId.get(phrase.id); assert.ok(clip, `${phrase.id}: nuova clip mancante`);
    for (const key of ['phraseId', 'text', 'speaker', 'voice', 'event']) assert.equal(clip[key], phrase[key], `${phrase.id}: ${key}`);
    assert.match(clip.url, /^\.\/audio\/telecronaca\/v123\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/);
  }
  // Il manifest completo non deve pubblicizzare file assenti, neppure nella raccolta singola.
  for (const clip of [...manifest.clips, ...names.clips]) {
    assert.match(clip.url, /^\.\/audio\/telecronaca\/[a-z0-9-]+\/lotti\/[a-f0-9]{20}\/clips\/[a-z][a-z0-9_]*\.mp3$/);
    assert.ok((await stat(resolve(ROOT, 'public', clip.url.slice(2)))).isFile(), `${clip.id}: file reale`);
    assert.ok(Number.isFinite(clip.duration) && clip.duration > 0, `${clip.id}: durata importata`);
  }
  const actual = selected.map(c => {
    const clip = byId.get(c.clipId);
    assert.match(clip.url, /\/v123\//, `${c.clipId}: solo registrazioni nuove nella scena`);
    return { ...c, url: clip.url, duration: clip.duration, bytes: clip.bytes, sha256: clip.sha256 };
  });
  await verifyPublicClips(actual.map(c => byId.get(c.clipId)), { publicRoot: resolve(ROOT, 'public') });
  const timeline = placeCues(actual);
  const demo = { schemaVersion: 1, edition: 'v123', kind: 'scripted-listening-demo', recordedMatch: false,
    description: 'Scena dimostrativa scritta. Fatti e conteggi sono fixture esplicite; non è il resoconto di una partita.',
    plan: PATHS.plan, planSha256: hash(planInput.bytes), manifest: PATHS.manifest,
    manifestSha256: hash(manifestInput.bytes), audioModifiedByThisScript: false, ...timeline };
  return new Map([[PATHS.page, renderPage(demo, manifest, names)], [PATHS.cues, JSON.stringify(demo, null, 2) + '\n']]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(args.every(a => ['--check', '--check-selection'].includes(a)), 'Uso: [--check | --check-selection]');
  assert.ok(new Set(args).size === args.length && args.length <= 1, 'Un solo modo di verifica');
  if (args.includes('--check-selection')) {
    const { value: plan } = await load(PATHS.plan);
    const selected = selectScriptedPhrases(plan);
    console.log(`PASS scaletta scritta: ${selected.length} frasi, ${SCRIPTED_SCENES.length} scene, guardie/catene; nessun audio verificato o pagina scritta`);
  } else {
    const outputs = await prepareDemo();
    for (const [path, content] of outputs) {
      if (args.includes('--check')) assert.equal(await readFile(resolve(ROOT, path), 'utf8'), content, path);
      else await writeFile(resolve(ROOT, path), content);
    }
    console.log('PASS demo v123: clip reali, scena scritta 60–90 s, due voci, nessun audio modificato o generato');
  }
}

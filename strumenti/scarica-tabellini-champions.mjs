// Copia dati pubblicati nel calendario e nelle schede partita di European Aquatics.
// Uso: node strumenti/scarica-tabellini-champions.mjs <directory-cache> [archivio.json] [--riprendi]
import {chromium} from 'playwright';
import {mkdir, readFile, writeFile, rename, access} from 'node:fs/promises';
import {join} from 'node:path';

const destinazione = process.argv[2];
if (!destinazione) throw new Error('Indicare la directory per i tabellini del portale.');
await mkdir(destinazione, {recursive:true});
const percorsoArchivio = process.argv[3] === '--riprendi' ? undefined : process.argv[3];
const archivio = JSON.parse(await readFile(percorsoArchivio ||
  new URL('../src/telecronaca/dati/precedenti-documentati.json', import.meta.url), 'utf8'));
const daCopiare = archivio.filter(g => g.competizione === 'champions' && g.stagione === '2026–27');
const portale = 'https://championsleague.europeanaquatics.org/men/results/';
const ufficiali = {PRO:'REC', JAD:'JHN', SPL:'JSP', NOV:'NBG', PAN:'PAO'};
const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {});
try {
  const pagina = await browser.newPage();
  const leggi = async (tipo, percorso='') => {
    const risposta = await pagina.waitForResponse(r => {
      const url = new URL(r.url());
      const base = '/api/wp/EACLUB27/get/' + tipo + '/';
      return r.ok() && url.hostname === 'ea.microplustimingservices.com' &&
        (percorso ? url.pathname === base + percorso : url.pathname.startsWith(base));
    }, {timeout:45000});
    return risposta.json();
  };
  const [calendario] = await Promise.all([leggi('schedule'), pagina.goto(portale + '#/calendar', {waitUntil:'domcontentloaded'})]);
  for (const gara of daCopiare) {
    const file = join(destinazione,gara.id+'-portale.json');
    if (process.argv.includes('--riprendi') && await access(file).then(()=>true,()=>false)) continue;
    const data = gara.data.split('-').reverse().join('/');
    const corrispondenti = calendario.Schedule.filter(g => g.OraCatCode === 'ASM' && String(g.OraGaraCode) === '1' &&
      g.OraMatchDate === data && g.OraTeamCodeA === (ufficiali[gara.casa] || gara.casa) &&
      g.OraTeamCodeB === (ufficiali[gara.ospite] || gara.ospite) && Number(g.OraOfficial) === 1);
    if (corrispondenti.length !== 1) throw new Error('Partita conclusa non identificabile per ' + gara.id);
    const incontro = corrispondenti[0];
    const percorso = [incontro.OraCatCode,incontro.OraGaraCode,incontro.OraTurCode,incontro.OraGruCode,
      incontro.OraTeamCodeA,incontro.OraTeamCodeB].join('/');
    const url = portale + '#/match-details/matchstats/' + percorso + '/' + incontro.OraCodPub;
    const [stat, esito, rosa] = await Promise.all([
      leggi('fullstatistics',percorso+'/*/*'), leggi('results',percorso), leggi('startlist',percorso+'/*'),
      pagina.goto(url,{waitUntil:'domcontentloaded'})
    ]);
    if (!Array.isArray(stat.FullStatistics) || !esito.Results?.length || !rosa.Startlist?.length)
      throw new Error('Tabellino incompleto per '+gara.id);
    await writeFile(file+'.tmp',JSON.stringify({url,incontro,stat,esito,rosa}));
    await rename(file+'.tmp',file);
    console.log(gara.id, stat.FullStatistics.length + ' righe');
  }
} finally {
  await browser.close();
}

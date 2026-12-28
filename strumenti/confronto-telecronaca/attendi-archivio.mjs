// Il trasferimento completo comprende migliaia di richieste reali. Lo stesso
// limite di stallo vale dal primo all’ultimo file, anche sui runner più lenti.
export async function attendiArchivio(page, rosterKey = null) {
  let precedente = { roster: null, disponibili: -1 };
  try {
    for (;;) {
      const avanzamento = await page.waitForFunction(({ chiave, precedente }) => {
        const { rosterKey, audio, punteggiInAttesa } = window.__pallanuoto.telecronaca.getDebug();
        if (!audio || chiave && rosterKey !== chiave) return false;
        const pronto = audio.complete && !audio.preparing && !punteggiInAttesa;
        if (pronto || rosterKey !== precedente.roster || audio.availableClips !== precedente.disponibili) {
          return { pronto, roster: rosterKey, disponibili: audio.availableClips };
        }
        return false;
      }, { chiave: rosterKey, precedente }, { timeout: 150000, polling: 1000 });
      precedente = await avanzamento.jsonValue();
      await avanzamento.dispose();
      if (precedente.pronto) return;
    }
  } catch (error) {
    const { audio, errors, punteggiInAttesa, rosterKey: ultimaRosa } = await page.evaluate(() => window.__pallanuoto.telecronaca.getDebug());
    throw new Error(`Preparazione archivio: ${JSON.stringify({ roster: ultimaRosa, punteggiInAttesa, audio, errors })}`, { cause: error });
  }
}

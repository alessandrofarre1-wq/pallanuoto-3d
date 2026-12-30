import { defineConfig, mergeConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
// versione del prototipo: una sola, quella di package.json; si alza a ogni pull request e il gioco la mostra in home e in pausa
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
// v1.00: sempre due cifre dopo il punto, come nei titoli delle pull request: 0.99.0 → 0.99, 1.0.0 → 1.00, 1.1.0 → 1.01 (il numero
// non può cominciare con zero, quindi la v1.01 è 1.1.0). Prima si toglieva solo lo .0 finale: la 1.0.0 sarebbe comparsa come 1.0.
const [maggiore, minore, correzione] = version.split('.');
const etichetta = `${maggiore}.${minore.padStart(2, '0')}${correzione && correzione !== '0' ? '.' + correzione : ''}`;
// Stessa chiave per la cache del film su Pages e per il montaggio visto nella scheda.
const improntaFilm = createHash('sha256');
for (const nome of ['apertura-waterpolo7.mp4','apertura-waterpolo7-30.mp4']) {
  improntaFilm.update(readFileSync(new URL(`./public/film/${nome}`, import.meta.url)));
}
const edizioneFilm = improntaFilm.digest('hex').slice(0, 16);
// Il template è inerte: solo il lettore decide quando la rete è libera per la Home.
function risorseHome() {
  const principale = fileURLToPath(new URL('./src/main.js', import.meta.url));
  return {
    name: 'risorse-home',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { path, bundle }) {
        if (path !== '/index.html') return html;
        const main = Object.values(bundle).find(file => file.type === 'chunk' && file.facadeModuleId === principale);
        if (!main) throw new Error('Modulo di avvio del gioco assente dalla build');
        const moduli = new Set();
        const risorse = new Set();
        function raccogli(chunk) {
          if (moduli.has(chunk.fileName)) return;
          moduli.add(chunk.fileName);
          for (const nome of chunk.imports) {
            if (bundle[nome]?.type === 'chunk') raccogli(bundle[nome]);
          }
          risorse.add(chunk.fileName);
          for (const css of chunk.viteMetadata.importedCss) risorse.add(css);
        }
        raccogli(main);
        return [{
          tag: 'template', attrs: { id: 'risorseHome' }, injectTo: 'body',
          children: [...risorse].map(nome => ({
            tag: 'link',
            attrs: {
              rel: 'prefetch', as: nome.endsWith('.css') ? 'style' : 'script',
              href: './' + nome, crossorigin: 'anonymous', fetchpriority: 'low',
            },
          })),
        }];
      },
    },
  };
}

// base relativa: il gioco funziona sia su GitHub Pages (sottocartella) sia aperto da qualunque altro indirizzo
const configurazione = defineConfig({
  base: './',
  plugins: [{
    name: 'cataloghi-voce-per-la-partita',
    enforce: 'pre',
    // La redazione conserva referti e ricevute fal.ai nei JSON sorgente. Al
    // telefono servono solo i dati della regia, gli URL e le impronte dei file.
    transform: {
      filter: { id: /\/telecronaca\/dati\/(?:audio-pregara|audio-storico|schede-storiche)\.json$/ },
      handler(testo, id) {
        const dati = JSON.parse(testo);
        if (id.endsWith('/schede-storiche.json')) {
          for (const scheda of dati.schede) {
            if (scheda.riscontro?.campo || scheda.riscontroTiri
                || (scheda.riscontroIndividuale && scheda.riscontroIndividuale.tipo !== 'rigore')) scheda.soloTabellino = true;
            for (const campo of ['titoliFonti','intervista','riscontro','riscontroTiri','riscontroIndividuale']) delete scheda[campo];
          }
        } else {
          if (id.endsWith('/audio-pregara.json')) {
            // Le vecchie domande separate restano nell'archivio di redazione.
            dati.clips = dati.clips.filter(c => c.phase !== 'domandaArchivio' && (c.phase !== 'dossier' || c.variant === 'benvenuto'));
          }
          for (const clip of dati.clips) {
            delete clip.source;
            if (clip.phase === 'servizio') {
              delete clip.turni;
              delete clip.riscontro;
              delete clip.titoliFonti;
            }
          }
        }
        return {code:JSON.stringify(dati),map:null};
      },
    },
  }],
  define: {
    __VERSIONE__: JSON.stringify(etichetta),
    'import.meta.env.VITE_EDIZIONE_FILM': JSON.stringify(edizioneFilm),
  },
  build: { outDir: 'dist', rollupOptions: { input: { index: 'index.html', tv: 'tv.html' } }, chunkSizeWarningLimit: 6000 },
});

export default mergeConfig(configurazione, { plugins: [risorseHome()] });

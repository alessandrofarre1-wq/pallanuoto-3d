import { defineConfig, mergeConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { versioneProgetto } from './strumenti/versione.mjs';
// versione del prototipo: una sola, e il gioco la mostra in Informazioni e in pausa sempre con due cifre dopo il punto. Dalla
// v2.84 è il numero del rapporto più alto in docs/versioni (v284-….md → 2.84): ogni PR aggiunge il suo file e nessuna tocca più
// la stessa riga di package.json, che vale solo se è più alta (strumenti/versione.mjs).
const { etichetta } = versioneProgetto(new URL('./', import.meta.url));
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

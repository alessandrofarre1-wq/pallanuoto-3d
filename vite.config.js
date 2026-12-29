import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
// versione del prototipo: una sola, quella di package.json; si alza a ogni pull request e il gioco la mostra in home e in pausa
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
// v1.00: sempre due cifre dopo il punto, come nei titoli delle pull request: 0.99.0 → 0.99, 1.0.0 → 1.00, 1.1.0 → 1.01 (il numero
// non può cominciare con zero, quindi la v1.01 è 1.1.0). Prima si toglieva solo lo .0 finale: la 1.0.0 sarebbe comparsa come 1.0.
const [maggiore, minore, correzione] = version.split('.');
const etichetta = `${maggiore}.${minore.padStart(2, '0')}${correzione && correzione !== '0' ? '.' + correzione : ''}`;
// Stessa chiave per la cache del film su Pages e per il montaggio visto nella scheda.
const fileFilm = new URL('./public/film/apertura-waterpolo7.mp4', import.meta.url);
const edizioneFilm = createHash('sha256').update(readFileSync(fileFilm)).digest('hex').slice(0, 16);
// base relativa: il gioco funziona sia su GitHub Pages (sottocartella) sia aperto da qualunque altro indirizzo
export default defineConfig({
  base: './',
  define: {
    __VERSIONE__: JSON.stringify(etichetta),
    'import.meta.env.VITE_EDIZIONE_FILM': JSON.stringify(edizioneFilm),
  },
  build: { outDir: 'dist', rollupOptions: { input: { index: 'index.html', tv: 'tv.html' } }, chunkSizeWarningLimit: 6000 },
});

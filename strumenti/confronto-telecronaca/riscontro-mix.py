"""Trova le singole voci nel mix catturato da sonda-regia-telecronaca.mjs. Richiede NumPy e ffmpeg."""
import argparse
import json
import math
import subprocess
from pathlib import Path

import numpy as np


RADICE = Path(__file__).resolve().parents[2]
HZ = 8000


def campioni(path, mix=False):
    comando = ['ffmpeg', '-nostdin', '-v', 'error', '-i', str(path)]
    if mix:
        comando += ['-af', 'aresample=async=1:first_pts=0']
    comando += ['-ac', '1', '-ar', str(HZ), '-f', 'f32le', 'pipe:1']
    return np.frombuffer(subprocess.check_output(comando), dtype='<f4').astype(np.float64)


def misura(master, incisione, secondo, finestra):
    # La prima sillaba può contenere il respiro d’attacco. Conserviamo il corpo
    # della frase anche quando la riproduzione è terminata prima della coda.
    taglio = round(.1 * HZ)
    riferimento = incisione[taglio:min(round(1.35 * HZ), len(incisione) - taglio)]
    if len(riferimento) < .15 * HZ or not np.any(riferimento):
        return None
    da = max(0, round((secondo - finestra) * HZ))
    a = min(len(master), round((secondo + finestra) * HZ) + len(riferimento))
    tratto = master[da:a]
    m, n = len(riferimento), len(tratto)
    if n < m:
        return None
    lunghezza = 1 << (n + m - 2).bit_length()
    prodotto = np.fft.rfft(tratto, lunghezza) * np.fft.rfft(riferimento[::-1], lunghezza)
    correlazione = np.fft.irfft(prodotto, lunghezza)[m-1:n]
    energia_tratto = np.concatenate(([0.], np.cumsum(tratto ** 2)))
    energia_voce = np.sum(riferimento ** 2)
    norma = np.sqrt(np.maximum(energia_tratto[m:] - energia_tratto[:-m], 1e-12) * energia_voce)
    coefficienti = correlazione / norma
    idx = int(np.argmax(coefficienti))
    guadagno = max(1e-12, correlazione[idx] / energia_voce)
    livello = guadagno * math.sqrt(energia_voce / m)
    return {
        'inizioNelMix': round((da + idx - taglio) / HZ, 3),
        'correlazione': round(float(coefficienti[idx]), 3),
        'voceStimataDbFS': round(20 * math.log10(livello), 1),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('registro', type=Path)
    parser.add_argument('id', nargs='*', help='ID delle incisioni da cercare. Senza ID esamina tutte le voci avviate.')
    parser.add_argument('--finestra', type=float, default=7, help='Secondi da esaminare intorno all’avvio osservato.')
    args = parser.parse_args()
    if args.finestra <= 0:
        parser.error('La finestra deve essere positiva.')
    dati = json.loads(args.registro.read_text())
    registrazione = args.registro.with_name(args.registro.stem + '-mix-1.webm')
    # Nelle catture nuove il clock è quello dei campioni riprodotti. MediaRecorder
    # può consegnare un pacchetto in ritardo sotto carico: il PCM resta contiguo.
    origine_audio = dati['audioFiles'][0].get('audioStartedAt')
    master = campioni(registrazione, mix=origine_audio is None)
    urls = {}
    for path in (RADICE / 'src/telecronaca/dati').glob('*.json'):
        manifesto = json.loads(path.read_text())
        if not isinstance(manifesto, dict):
            continue
        for clip in manifesto.get('clips', []):
            if 'url' in clip:
                urls[clip['id']] = clip['url']
    selezionate = set(args.id)
    for clip in dati['clips']:
        identita = clip['clipId']
        if selezionate and identita not in selezionate:
            continue
        file_voce = RADICE / 'public' / urls[identita].lstrip('./')
        if origine_audio is not None:
            avvio = clip['audioStartedAt'] - origine_audio
        else:
            avvio = (clip['startedAt'] - dati['audioFiles'][0]['startedAt']) / 1000
        esito = misura(master, campioni(file_voce), avvio, args.finestra)
        print(json.dumps({'testo': clip['text'], 'file': identita, 's': round(avvio, 3),
                          'completa': clip['completed'], **(esito or {})}, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    main()

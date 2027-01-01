"""Rigenera il film da un master a 60 Hz. Richiede FFmpeg, NumPy e OpenCV contrib."""

import argparse
from pathlib import Path
import subprocess as sp

import cv2 as cv
import numpy as np

from materiali import Ripresa

LARGHEZZA, ALTEZZA = 1280, 720
INIZIO_TITOLO = 491
STACCHI = {0, 77, 188, 319, 367}
FFMPEG = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-threads", "1", "-filter_threads", "1"]


def codifica(portata, buffer, preset="veryfast", qualita="17"):
    return [
        "-c:v",
        "libx264",
        "-preset",
        preset,
        "-crf",
        qualita,
        "-profile:v",
        "high",
        "-level",
        "3.2",
        "-pix_fmt",
        "yuv420p",
        "-colorspace",
        "bt709",
        "-color_range",
        "tv",
        "-g",
        "60",
        "-maxrate",
        portata,
        "-bufsize",
        buffer,
        "-threads",
        "2",
        "-video_track_timescale",
        "15360",
        "-c:a",
        "copy",
        "-movflags",
        "+faststart",
    ]


def render(master, uscita):
    cv.setNumThreads(1)
    dimensione = LARGHEZZA * ALTEZZA * 3
    lettura = FFMPEG + [
        "-i",
        str(master),
        "-an",
        "-frames:v",
        str(INIZIO_TITOLO),
        "-pix_fmt",
        "bgr24",
        "-f",
        "rawvideo",
        "-threads",
        "1",
        "pipe:1",
    ]
    # Il titolo entra sul primo fotogramma della vasca scura. Per tutta la
    # durata del film l'unica traccia audio è l'AAC del master.
    filtro = (
        "[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[a];"
        f"[1:v]trim=start_frame={INIZIO_TITOLO},setpts=PTS-STARTPTS[t];"
        "[a][t]concat=n=2:v=1:a=0[v]"
    )
    scrittura = (
        FFMPEG
        + [
            "-f",
            "rawvideo",
            "-pix_fmt",
            "bgr24",
            "-s",
            f"{LARGHEZZA}x{ALTEZZA}",
            "-r",
            "60",
            "-i",
            "pipe:0",
            "-i",
            str(master),
            "-filter_complex_threads",
            "1",
            "-filter_complex",
            filtro,
            "-map",
            "[v]",
            "-map",
            "1:a:0",
            "-r",
            "60",
        ]
        + codifica("7500k", "12000k")
        + [str(uscita)]
    )
    trattamento = Ripresa()
    with sp.Popen(lettura, stdout=sp.PIPE) as lettore, sp.Popen(
        scrittura, stdin=sp.PIPE
    ) as scrittore:
        for numero in range(INIZIO_TITOLO):
            dati = lettore.stdout.read(dimensione)
            if len(dati) != dimensione:
                raise RuntimeError(f"Manca il fotogramma {numero} del master")
            fotogramma = np.frombuffer(dati, np.uint8).reshape(ALTEZZA, LARGHEZZA, 3)
            scrittore.stdin.write(trattamento.colora(fotogramma, numero in STACCHI).tobytes())
            if numero % 60 == 0:
                print(f"{numero + 1}/{INIZIO_TITOLO}", flush=True)
        scrittore.stdin.close()
        if lettore.wait() or scrittore.wait():
            raise RuntimeError("Codifica non riuscita")


def copia_mobile(master, uscita):
    # L'ultimo campione dura 1/60 s anche nella copia a 30 Hz. Conserviamo
    # i tempi originali per arrivare all'ultimo accento della musica.
    comando = (
        FFMPEG
        + [
            "-i",
            str(master),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-vf",
            "select='not(mod(n,2))'",
            "-fps_mode",
            "vfr",
            "-enc_time_base",
            "1:60",
        ]
        + codifica("3900k", "2000k", preset="medium", qualita="20")
        + [str(uscita)]
    )
    sp.run(comando, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("master", type=Path)
    parser.add_argument("uscita", type=Path)
    parser.add_argument("--mobile", type=Path, help="Crea anche il film a 30 Hz")
    opt = parser.parse_args()
    percorsi = [p.resolve() for p in (opt.master, opt.uscita, opt.mobile) if p]
    if len(set(percorsi)) != len(percorsi):
        parser.error("Scegli percorsi distinti per il master e per le copie di uscita")
    render(opt.master, opt.uscita)
    if opt.mobile:
        copia_mobile(opt.uscita, opt.mobile)

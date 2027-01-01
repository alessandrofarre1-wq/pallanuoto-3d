"""Trattamento cromatico del master della v2.54 in coordinate immagine.

Il colore del fotogramma corrente determina sempre contorni, volume del
pallone e posizione delle mani. La memoria temporale riguarda solo la
correzione delle campiture e riparte a ogni stacco.
"""

import cv2 as cv
import numpy as np


def rampa(x, a, b):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def curva(x, punti):
    return np.interp(x, *zip(*punti)).astype(np.float32)


def campiture(bgr):
    piccolo = cv.resize(bgr, None, fx=0.5, fy=0.5, interpolation=cv.INTER_AREA)
    # Prima le forme che restano leggibili da lontano, poi i margini di
    # maschere, occhi, calotte e dita recuperati dalla luminanza originale.
    carta = cv.bilateralFilter(piccolo, 11, 40, 7)
    carta = cv.ximgproc.dtFilter(carta, carta, 32, 32, numIters=2)
    carta = cv.resize(carta, (bgr.shape[1], bgr.shape[0]), interpolation=cv.INTER_LINEAR)
    grigio = cv.cvtColor(bgr, cv.COLOR_BGR2GRAY)
    return cv.ximgproc.guidedFilter(grigio, carta, radius=5, eps=85), grigio


def materiali(bgr):
    base, grigio = campiture(bgr)
    hsv = cv.cvtColor(base, cv.COLOR_BGR2HSV).astype(np.float32)
    h, s, v = cv.split(hsv)
    acqua = rampa(h, 70, 83) * (1 - rampa(h, 101, 110)) * rampa(s, 36, 103) * rampa(v, 48, 90)
    pelle = (
        rampa(h, 2, 7)
        * (1 - rampa(h, 19, 29))
        * rampa(s, 33, 66)
        * (1 - rampa(s, 167, 210))
        * rampa(v, 37, 77)
    )
    giallo = rampa(h, 18, 23) * (1 - rampa(h, 35, 41)) * rampa(s, 116, 181)
    viola = rampa(h, 117, 127) * (1 - rampa(h, 168, 174)) * rampa(s, 85, 155)
    zona = rampa(np.arange(bgr.shape[0], dtype=np.float32)[:, None] / bgr.shape[0], 0.10, 0.22)
    pelle *= zona
    bianco = (1 - rampa(s, 17, 46)) * rampa(v, 125, 191) * zona
    # Ombre diffuse e illuminazione stabile. Le pendenze dolci evitano che
    # un atleta cambi colore passando da una soglia di luce alla successiva.
    luce = curva(
        v,
        [
            (0, 10),
            (25, 29),
            (53, 53),
            (78, 78),
            (105, 106),
            (137, 144),
            (170, 181),
            (205, 212),
            (232, 238),
            (255, 251),
        ],
    )
    h += acqua * (98.3 + 0.31 * (h - 95) - h)
    s += acqua * (curva(s, [(0, 52), (75, 126), (135, 181), (195, 207), (255, 231)]) - s)
    acqua_luce = curva(
        v,
        [
            (0, 23),
            (44, 66),
            (78, 112),
            (107, 148),
            (139, 177),
            (168, 197),
            (193, 215),
            (226, 238),
            (255, 249),
        ],
    )
    luce += acqua * (acqua_luce - luce)
    h += pelle * (12 + 0.55 * (h - 12) - h)
    s += pelle * (curva(s, [(0, 0), (50, 58), (90, 90), (143, 123), (200, 152), (255, 169)]) - s)
    pelle_luce = curva(
        v,
        [
            (0, 12),
            (45, 63),
            (79, 101),
            (105, 125),
            (130, 145),
            (160, 177),
            (193, 201),
            (217, 219),
            (255, 248),
        ],
    )
    luce += pelle * (pelle_luce - luce)
    s += bianco * (12 - 0.67 * s)
    h += bianco * (98 - h)
    v = luce
    v += 0.66 * (v - (cv.blur(v, (3, 3))))  # contrasto locale sul colore già semplificato
    # Due bande morbide di luce nei materiali, senza soglie a scatto.
    v += (1.7 + 1.9 * pelle + 0.5 * acqua) * np.sin((v - 8) * np.float32(2 * np.pi / 33))
    tavola = np.uint8(np.dstack((h.clip(0, 179), s.clip(0, 255), v.clip(0, 255))))
    tinta = cv.cvtColor(tavola, cv.COLOR_HSV2BGR).astype(np.float32)
    # Occlusione dal lato in ombra dei contatti. L’acqua conserva riflessi e
    # scia: un bordo nero su ogni increspatura cambierebbe da frame a frame.
    y = cv.cvtColor(base, cv.COLOR_BGR2GRAY).astype(np.float32)
    sfumata = cv.GaussianBlur(y, (0, 0), 2.1)
    bordo = np.maximum(sfumata - y - 5, 0) * (0.63 - 0.42 * acqua)
    # Un bordo piccolo e saturo del pallone o una cifra sulla calotta devono
    # restare riconoscibili; il dettaglio viene soltanto dall'immagine corrente.
    dettaglio = (grigio.astype(np.float32) - y).clip(-33, 33)
    fine = np.maximum(viola, giallo) * 0.54 + bianco * 0.34 + 0.08
    # Sul pelo dell’acqua recuperiamo le onde larghe, le pieghe dei riflessi
    # e il volume di uno spruzzo. Sul corpo conserviamo deltoide, costole e
    # luci bagnate ampie. I pori e il rumore fine restano semplificati.
    costa_acqua = cv.blur(acqua, (19, 19)) * (1 - pelle)
    caustiche = cv.GaussianBlur(grigio, (0, 0), 1.25).astype(np.float32) - y
    volume = cv.GaussianBlur(grigio, (0, 0), 2.6).astype(np.float32) - y
    rilievo = 0.76 * costa_acqua * np.clip(caustiche, -39, 52) + 0.43 * pelle * np.clip(
        volume, -28, 36
    )
    return (tinta + (fine * dettaglio + rilievo - bordo)[:, :, None]).clip(0, 255).astype(np.uint8)


class Ripresa:
    def __init__(self):
        self.precedente = self.correzione = self.griglia = None

    def colora(self, frame, stacco=False):
        colore = materiali(frame)
        forma = (max(1, frame.shape[1] // 4), max(1, frame.shape[0] // 4))
        piccolo = cv.resize(
            cv.cvtColor(frame, cv.COLOR_BGR2GRAY), forma, interpolation=cv.INTER_AREA
        )
        delta = cv.resize(
            colore.astype(np.int16) - frame.astype(np.int16), forma, interpolation=cv.INTER_AREA
        ).astype(np.float32)
        if self.precedente is not None and not stacco:
            if self.griglia is None:
                self.griglia = np.stack(
                    np.meshgrid(np.arange(forma[0]), np.arange(forma[1])), axis=-1
                ).astype(np.float32)
            moto = cv.calcOpticalFlowFarneback(
                piccolo, self.precedente, None, 0.5, 2, 13, 2, 5, 1.1, 0
            )
            mappa = self.griglia + moto
            vecchia = cv.remap(
                self.correzione, mappa, None, cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE
            )
            riferimento = cv.remap(
                self.precedente, mappa, None, cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE
            )
            affidabile = 1 - rampa(np.abs(riferimento.astype(np.float32) - piccolo), 2, 11)
            aggiunta = (vecchia - delta).clip(-8, 8) * (0.44 * affidabile[:, :, None])
            delta += aggiunta
            offset = cv.resize(
                aggiunta, (frame.shape[1], frame.shape[0]), interpolation=cv.INTER_LINEAR
            )
            colore = (colore.astype(np.float32) + offset).clip(0, 255).astype(np.uint8)
        self.precedente = piccolo
        self.correzione = delta
        return colore

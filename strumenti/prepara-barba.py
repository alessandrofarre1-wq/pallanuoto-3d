"""Ricostruisce le fibre del mento, della mascella e del labbro sul modello HD."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter


# Sviluppo della superficie attorno al mento. Le coordinate corrispondono
# alla proiezione cilindrica del materiale in posa di riposo (metri).
LARGHEZZA, ALTEZZA, SUB = 384, 192, 3
X_MIN, X_MAX = -.160, .160
Y_MIN, Y_MAX = 1.480, 1.622


def gradino(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def fibra(stile, seme):
    rng = np.random.default_rng(seme)
    n = 46000
    x = rng.uniform(X_MIN, X_MAX, n)
    y = rng.uniform(Y_MIN, Y_MAX, n)
    a = abs(x)
    # La linea sulle guance sale verso le basette. L'attaccatura sfuma sul
    # collo e si abbassa al centro del mento. Le due metà non sono speculari.
    onde = .0013 * np.sin(x * 96 + .8) + .0009 * np.sin(185 * x + 120 * y)
    alto = 1.538 + .054 * gradino(.025, .134, a) + onde
    basso = 1.497 + .027 * gradino(.019, .123, a) + .0013 * np.sin(95 * x)
    sfuma = [.007, .010, .015][stile]
    guancia = (1 - gradino(alto - sfuma, alto + sfuma * .60, y)) * gradino(basso - .004, basso + .004, y)
    guancia *= 1 - gradino(.119, .151, a)
    # Il pelo sale ai lati delle commissure, lasciando entrambe le labbra
    # scoperte. Il piccolo ciuffo sottolabiale è staccato dalla bocca.
    raccordo = np.exp(-((a - .041) / .008) ** 2) * gradino(1.532, 1.541, y) * (1 - gradino(1.557, 1.565, y))
    ciuffo = np.exp(-(a / .010) ** 2) * gradino(1.536, 1.539, y) * (1 - gradino(1.546, 1.550, y))
    sopra = 1.576 - .013 * np.minimum(1, (a / .041) ** 1.6)
    sotto = 1.561 + .003 * np.exp(-((a - .012) / .007) ** 2) - .005 * (a / .041) ** 2
    baffo = gradino(sotto - .0005, sotto + .0015, y) * (1 - gradino(sopra - .001, sopra + .0015, y))
    baffo *= (1 - gradino(.036, .043, a)) * (.63 + .37 * gradino(.001, .006, a))
    # La guancia è meno fitta dei baffi e del mento. La densità varia su una
    # scala più ampia del singolo pelo, visibile anche nei mipmap lontani.
    chiazza = .84 + .12 * np.sin(x * 158 + y * 84) * np.sin(y * 198 - x * 68) + .04 * np.sin(x * 380 - y * 225)
    copertura = np.maximum.reduce([guancia * (.95 - .29 * gradino(.03, .070, a)), .62 * raccordo, .95 * baffo, .70 * ciuffo])
    presi = rng.random(n) < copertura * chiazza * [.50, .76, .93][stile]
    x, y, a, baffo = x[presi], y[presi], a[presi], baffo[presi]
    n = len(x)
    # Baffi rivolti dal filtro verso le commissure, guance verso il mento.
    # Diverse inclinazioni e lunghezze evitano un disegno a pettine.
    segno = np.sign(x)
    angolo = segno * (-.60 * gradino(.024, .077, a) + 1.82 * baffo) + .21 * np.sin(y * 208 + x * 153)
    angolo += rng.normal(0, [.34, .25, .27][stile], n)
    lungo = rng.uniform(.52, 1.43, n) * [.00090, .0027, .0045][stile] * (1 + .21 * baffo)
    largo = rng.uniform(.00018, .00043, n) * [1.00, 1.24, 1.42][stile]
    punta_x, punta_y = np.sin(angolo) * lungo, -np.cos(angolo) * lungo
    # Un pelo leggermente arcuato si assottiglia dalla radice alla punta.
    curvatura = rng.uniform(-.13, .13, n) * lungo
    nx, ny = np.cos(angolo), np.sin(angolo)
    gx, gy = nx * largo, ny * largo
    mx, my = x + .53 * punta_x + nx * curvatura, y + .53 * punta_y + ny * curvatura
    estremi = np.stack([(x - .35 * gx, y - .35 * gy), (mx - .5 * gx, my - .5 * gy),
                        (x + punta_x, y + punta_y), (mx + .5 * gx, my + .5 * gy),
                        (x + .35 * gx, y + .35 * gy)], axis=2).transpose(1, 2, 0)
    estremi[:, :, 0] = (estremi[:, :, 0] - X_MIN) * LARGHEZZA * SUB / (X_MAX - X_MIN)
    estremi[:, :, 1] = (Y_MAX - estremi[:, :, 1]) * ALTEZZA * SUB / (Y_MAX - Y_MIN)
    figura = Image.new('L', (LARGHEZZA * SUB, ALTEZZA * SUB))
    pennello = ImageDraw.Draw(figura)
    for poligono, intensita in zip(estremi.tolist(), rng.integers(130, 256, n)):
        pennello.polygon([tuple(p) for p in poligono], fill=int(intensita))
    dettaglio = np.asarray(figura.resize((LARGHEZZA, ALTEZZA), Image.Resampling.LANCZOS), dtype=float) / 255
    # Sottopelo e ciuffi emergono dalle stesse fibre, senza una decal uniforme.
    radici = gaussian_filter(dettaglio, .86)
    densita = 1 - (1 - .86 * dettaglio) * np.exp(-[1.1, 2.45, 3.64][stile] * radici)
    return Image.fromarray(np.uint8(np.clip(densita, 0, 1) * 255))


def trama_corpo():
    # Piastrella periodica da 13 × 6,5 cm. Peli singoli e coppie che escono
    # dallo stesso follicolo, con inclinazioni diverse ed estremità sottili.
    rng = np.random.default_rng(5392)
    w, h = LARGHEZZA * SUB, ALTEZZA * SUB
    figura = Image.new('L', (w, h))
    pennello = ImageDraw.Draw(figura)
    for _ in range(2240):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        folto = .71 + .29 * np.sin(2*np.pi*x/w) * np.sin(2*np.pi*y/h)
        if rng.random() > folto:
            continue
        inclinazione = .37*np.sin(4*np.pi*x/w+2*np.pi*y/h) + rng.normal(0, .35)
        for filo in range(1 + int(rng.random() < .21)):
            angolo = inclinazione + filo*rng.uniform(-.48, .46)
            lungo = rng.uniform(.0028, .0092)*w/.13
            largo = rng.uniform(.00018, .00048)*w/.13
            direzione = np.array([np.sin(angolo), np.cos(angolo)])
            normale = np.array([direzione[1], -direzione[0]])
            radice = np.array([x, y]); punta = radice + lungo*direzione
            mezzo = radice + .57*lungo*direzione + rng.uniform(-.22,.22)*lungo*normale
            contorno = np.stack([radice-.22*largo*normale, mezzo-.50*largo*normale,
                                 punta, mezzo+.50*largo*normale, radice+.22*largo*normale])
            pigmento = int(rng.integers(122, 240))
            # Le copie al di là del bordo eliminano le cuciture fra le tessere.
            min_xy=contorno.min(0); max_xy=contorno.max(0)
            dx = [0] + ([w] if min_xy[0]<0 else []) + ([-w] if max_xy[0]>=w else [])
            dy = [0] + ([h] if min_xy[1]<0 else []) + ([-h] if max_xy[1]>=h else [])
            for i in dx:
                for j in dy:
                    pennello.polygon([tuple(pt) for pt in contorno + [i,j]], fill=pigmento)
    trama = np.asarray(figura.resize((LARGHEZZA,ALTEZZA), Image.Resampling.LANCZOS), dtype=float)/255
    # Alfa alto anche nei peli: preserva la precisione dei tre canali barba
    # nelle decodifiche PNG con passaggio attraverso il colore premoltiplicato.
    return Image.fromarray(np.uint8(np.rint(255 - 135*trama)))


if __name__ == '__main__':
    atlas = Image.merge('RGBA', [fibra(i, 611 + i) for i in range(3)] + [trama_corpo()])
    atlas.save(Path(__file__).resolve().parents[1] / 'src/grafica/modelli/barba.png', optimize=True)

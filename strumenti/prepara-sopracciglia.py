"""Rigenera src/grafica/modelli/sopracciglia.png usando NumPy, Pillow e SciPy."""
import io
import json
from pathlib import Path
import struct

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage


MODELLI = Path(__file__).resolve().parents[1] / 'src/grafica/modelli'
METRI_PIXEL = 5000  # pixel per metro sul piano frontale della testa HD
X_MIN, Y_MAX = -.094, 1.719
LANCZOS = Image.Resampling.LANCZOS


def fronte_modello():
    glb = (MODELLI / 'pallanuotista.glb').read_bytes()
    lunghezza, = struct.unpack_from('<I', glb, 12)
    gltf = json.loads(glb[20:20 + lunghezza])
    dati = memoryview(glb)[28 + lunghezza:]

    def attributo(indice):
        a = gltf['accessors'][indice]
        b = gltf['bufferViews'][a['bufferView']]
        tipo = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        size = np.dtype(tipo).itemsize
        return np.ndarray((a['count'], n), dtype=tipo, buffer=dati,
                          offset=b.get('byteOffset', 0) + a.get('byteOffset', 0),
                          strides=(b.get('byteStride', size * n), size))

    mesh = gltf['meshes'][0]['primitives'][0]
    pos = attributo(mesh['attributes']['POSITION'])
    uv = attributo(mesh['attributes']['TEXCOORD_0'])
    materiale = gltf['materials'][mesh['material']]['pbrMetallicRoughness']
    tex = gltf['textures'][materiale['baseColorTexture']['index']]
    imm = gltf['bufferViews'][gltf['images'][tex['source']]['bufferView']]
    start = imm.get('byteOffset', 0)
    albedo = np.asarray(Image.open(io.BytesIO(dati[start:start + imm['byteLength']])).convert('RGB'))
    larghezza, altezza = int(METRI_PIXEL * .18), int(METRI_PIXEL * .088)
    colore = np.full((altezza, larghezza, 3), 255, dtype=np.uint8)
    profondita = np.full((altezza, larghezza), -1.)
    for triangolo in attributo(mesh['indices']).reshape(-1, 3):
        punti = pos[triangolo]
        if punti[:, 1].max() < Y_MAX - .088 or punti[:, 1].min() > Y_MAX or punti[:, 2].max() < .021:
            continue
        pixel = (punti[:, :2] - [X_MIN, Y_MAX]) * [METRI_PIXEL, -METRI_PIXEL]
        minimo = np.maximum([0, 0], np.floor(pixel.min(0)).astype(int))
        massimo = np.minimum([larghezza - 1, altezza - 1], np.ceil(pixel.max(0)).astype(int))
        if (massimo < minimo).any():
            continue
        x, y = np.meshgrid(np.arange(minimo[0], massimo[0] + 1), np.arange(minimo[1], massimo[1] + 1))
        ab, ac = pixel[1] - pixel[0], pixel[2] - pixel[0]
        det = ab[0] * ac[1] - ab[1] * ac[0]
        if abs(det) < .001:
            continue
        u = ((x + .5 - pixel[0, 0]) * ac[1] - (y + .5 - pixel[0, 1]) * ac[0]) / det
        v = (-(x + .5 - pixel[0, 0]) * ab[1] + (y + .5 - pixel[0, 1]) * ab[0]) / det
        pesi = np.stack([1 - u - v, u, v], -1)
        z = pesi @ punti[:, 2]
        visibili = (pesi.min(-1) >= 0) & (z >= profondita[y, x])
        s, t = (pesi[visibili] @ uv[triangolo]).T
        x, y = x[visibili], y[visibili]
        profondita[y, x] = z[visibili]
        colore[y, x] = albedo[(t * albedo.shape[0]).astype(int), (s * albedo.shape[1]).astype(int)]
    return colore / 255.


def pelle_sotto_le_arcate(colore):
    altezza, larghezza = colore.shape[:2]
    quota = Y_MAX - np.arange(altezza)[:, None] / METRI_PIXEL
    bruno = ((colore[:, :, 0] < .49) & (colore[:, :, 0] > colore[:, :, 2] * 1.3)
             & (quota > 1.654) & (quota < 1.693))
    componenti, _ = ndimage.label(bruno)
    arcate = [componenti[int((Y_MAX - 1.674) * METRI_PIXEL),
                         int((lato * .041 - .004 - X_MIN) * METRI_PIXEL)] for lato in [-1, 1]]
    if 0 in arcate or arcate[0] == arcate[1]:
        raise ValueError('Le due arcate del modello non sono identificabili')
    maschera = np.isin(componenti, arcate)
    su, giu = np.zeros(larghezza, int), np.zeros(larghezza, int)
    for i in range(larghezza):
        righe = np.flatnonzero(maschera[:, i])
        if righe.size:
            su[i], giu[i] = righe[0], righe[-1]
    su, giu = ndimage.median_filter(su, 5), ndimage.median_filter(giu, 5)
    colonne = np.flatnonzero(su)
    x = np.arange(larghezza)
    su, giu = np.interp(x, colonne, su[colonne]).astype(int), np.interp(x, colonne, giu[colonne]).astype(int)
    # Campiona la pelle sana sui due lati senza trascinare le palpebre.
    sopra = np.median([colore[np.maximum(0, su - d), x] for d in range(13, 27)], axis=0)
    sotto = np.median([colore[np.minimum(altezza - 1, giu + d), x] for d in range(10, 18)], axis=0)
    sopra, sotto = ndimage.gaussian_filter1d(sopra, 9, axis=0), ndimage.gaussian_filter1d(sotto, 7, axis=0)
    g = np.clip((np.arange(altezza)[:, None] - su + 13) / (giu - su + 27), 0, 1)
    g = (g * g * (3 - 2 * g))[:, :, None]
    pelle = (sopra[None] * (1 - g) + sotto[None] * g + .055) / 1.055
    alfa = 1 - np.clip((ndimage.distance_transform_edt(~maschera) - 4.5) / 13, 0, 1)
    rgba = np.dstack((pelle ** 2.4, alfa ** 2 * (3 - 2 * alfa)))
    img = Image.fromarray((np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8))
    return img.crop((0, round((Y_MAX - 1.701) * METRI_PIXEL), larghezza,
                     round((Y_MAX - 1.651) * METRI_PIXEL))).resize((512, 128), LANCZOS)


def trama_peli(seme):
    rng = np.random.default_rng(seme)
    w, h = 1024, 512
    densita = np.zeros((h, w))
    for _ in range(610):
        u = .014 + .95 * rng.beta(1.05, 1.3)
        profilo = .24 + .72 * np.sin(np.pi * u) ** .65
        v = rng.uniform(-.91, .73) * profilo
        dx = rng.uniform(.022, .086) * (1 - .35 * u)
        dy = (.67 - .86 * u + rng.uniform(-.26, .20)) * profilo
        raggio = rng.uniform(.0009, .0025)
        pigmento = rng.uniform(.35, .91)
        segno = 1 if rng.uniform() > .38 else -1
        t = np.linspace(0, 1, 7)
        punti = np.stack([u + dx * t, v + dy * t + rng.uniform(.02, .095) * np.sin(np.pi * t) * segno], axis=1)
        punti[:, 0] *= w
        punti[:, 1] = (1 - punti[:, 1]) * h / 2
        spessore = raggio * w * np.sin(np.pi * (.05 + .9 * t)) ** .45
        spessore[0] *= .69
        spessore[-1] *= .18
        verso = np.gradient(punti, axis=0)
        normali = np.stack([-verso[:, 1], verso[:, 0]], axis=1) / np.linalg.norm(verso, axis=1)[:, None]
        lato = normali * spessore[:, None]
        poligono = np.concatenate((punti + lato, (punti - lato)[::-1]))
        x, y = np.maximum(0, np.floor(poligono.min(0)).astype(int))
        xx, yy = np.minimum([w, h], np.ceil(poligono.max(0)).astype(int) + 1)
        if xx <= x or yy <= y:
            continue
        impronta = Image.new('L', (xx - x, yy - y))
        ImageDraw.Draw(impronta).polygon([tuple(p - [x, y]) for p in poligono], fill=255)
        zona = densita[y:yy, x:xx]
        zona += pigmento * np.asarray(impronta) / 255 * (1 - zona)
    sfumatura = ndimage.gaussian_filter(densita, (10, 6))
    copertura = 1 - (1 - .74 * densita) * np.exp(-5.4 * sfumatura)
    # Il rosso misura la copertura del ciuffo. Il verde conserva la fibra
    # individuale per dare una radice più scura ai peli visti in primo piano.
    rgb = np.stack((copertura, densita, copertura), axis=-1)
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((256, 128), LANCZOS).convert('RGBA')


if __name__ == '__main__':
    atlante = Image.new('RGBA', (512, 256))
    atlante.paste(pelle_sotto_le_arcate(fronte_modello()), (0, 128))
    for lato in range(2):
        atlante.paste(trama_peli(216 + lato), (256 * lato, 0))
    atlante.resize((320, 160), LANCZOS).save(MODELLI / 'sopracciglia.png', optimize=True)

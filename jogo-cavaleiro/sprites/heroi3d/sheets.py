"""
Renders das camadas -> folhas do jogo (21 quadros de 320 x 256, pés em y = 244, altura 196).
A MESMA escala e o MESMO deslocamento (medidos no corpo base, quadro idle0) valem para todas
as camadas e quadros, então as peças continuam encaixadas. Contorno #16101c de 2 px por camada.
"""
import sys, os
import numpy as np
from PIL import Image

SRC, DEST = sys.argv[1], sys.argv[2]
FRAMES = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'hurt', 'die0', 'die1',
          'corte0', 'corte1', 'corte2', 'estocada0', 'estocada1', 'estocada2', 'arco0', 'arco1', 'arco2', 'magia0', 'magia1', 'magia2']
CW, CH, FEET, HEIGHT, CX = 320, 256, 244, 196, 156
OUTLINE = (0x16, 0x10, 0x1c)

base = np.array(Image.open(os.path.join(SRC, 'base', 'idle0.png')).convert('RGBA'))
hair = np.array(Image.open(os.path.join(SRC, 'cabelo', 'idle0.png')).convert('RGBA'))
al = (base[..., 3] > 40) | (hair[..., 3] > 40)
ys, xs = np.where(al)
top, bottom = ys.min(), ys.max()
cx = (xs.min() + xs.max()) / 2
s = HEIGHT / (bottom - top)
print('escala', round(s, 3), 'topo', top, 'pés', bottom)

def place(img):
    w, h = img.size
    im = img.resize((round(w * s), round(h * s)), Image.LANCZOS)
    out = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    out.alpha_composite(im, (round(CX - cx * s), round(FEET - bottom * s)), ) if False else None
    ox, oy = round(CX - cx * s), round(FEET - bottom * s)
    # recorta o que sair do quadro
    out.paste(im, (ox, oy), im)
    return out

def outline(img, px=2):
    a = np.array(img)
    solid = a[..., 3] > 90
    grow = solid.copy()
    for dy in range(-px, px + 1):
        for dx in range(-px, px + 1):
            if dx * dx + dy * dy <= px * px + 1:
                grow |= np.roll(np.roll(solid, dy, 0), dx, 1)
    edge = grow & ~solid
    a[edge, :3] = OUTLINE
    a[edge, 3] = 255
    a[solid, 3] = 255
    a[~(solid | edge), 3] = 0
    return Image.fromarray(a)

os.makedirs(DEST, exist_ok=True)
for lay in sorted(os.listdir(SRC)):
    d = os.path.join(SRC, lay)
    if not os.path.isdir(d):
        continue
    sheet = Image.new('RGBA', (CW * len(FRAMES), CH), (0, 0, 0, 0))
    for i, fr in enumerate(FRAMES):
        p = os.path.join(d, fr + '.png')
        if os.path.exists(p):
            sheet.alpha_composite(outline(place(Image.open(p).convert('RGBA'))), (i * CW, 0))
    key = 'heroi' if lay == 'base' else f'heroi-{lay}'
    sheet.save(os.path.join(DEST, key + '.webp'), lossless=True, quality=100, method=6)
    print('folha', key)

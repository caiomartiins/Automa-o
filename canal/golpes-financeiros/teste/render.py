import math, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = "/tmp/claude-0/s/808325014865/scratchpad"
W, H, FPS, DUR = 1280, 720, 30, 10.0
N = int(FPS * DUR)
NAVY = (11, 15, 26)
GOLD = (242, 183, 5)
WHITE = (255, 255, 255)
B = [0.0, 2.52, 4.90, 7.92, 10.0]  # scene boundaries (s)

anton = lambda s: ImageFont.truetype(f"{S}/fonts/Anton.ttf", s)
small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)

random.seed(7)
stars = [(random.randint(0, W), random.randint(0, int(H * .6)), random.random()) for _ in range(140)]

# fixed coin layout for the pyramid: rows from bottom
def pyramid_coins(cx, base_y, rows=9, r=22):
    coins = []
    for row in range(rows):
        n = rows - row
        y = base_y - row * r * 1.55
        for k in range(n):
            x = cx + (k - (n - 1) / 2) * r * 2.05
            coins.append((x, y, row))
    return coins
COINS = pyramid_coins(900, 560)
FALL = {i: (random.uniform(-3, 3), random.uniform(0, .6)) for i in range(len(COINS))}

def ease(x): x = max(0, min(1, x)); return 1 - (1 - x) ** 3

def background(t):
    img = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(img)
    for y in range(H):  # vertical gradient
        k = y / H
        d.line([(0, y), (W, y)], fill=(int(11 + 14 * k), int(15 + 18 * k), int(26 + 30 * k)))
    for x, y, p in stars:
        a = int(120 + 110 * math.sin(t * 2 + p * 9))
        d.point((x, y), fill=(a, a, a))
    # sea / coast
    d.rectangle([0, 600, W, H], fill=(8, 11, 20))
    for i in range(0, W, 6):
        d.line([(i, 600 + 4 * math.sin(i / 40 + t * 2)), (i + 6, 600 + 4 * math.sin((i + 6) / 40 + t * 2))], fill=(30, 40, 70), width=2)
    return img, d

def coin(d, x, y, r, alpha=1.0):
    c = tuple(int(v * alpha + n * (1 - alpha)) for v, n in zip(GOLD, NAVY))
    d.ellipse([x - r, y - r, x + r, y + r], fill=c, outline=(150, 105, 0), width=3)
    f = anton(int(r * 1.3))
    d.text((x, y + 1), "₿" if False else "B", font=f, fill=(150, 105, 0), anchor="mm")

def draw_pyramid(d, grow=1.0, fall=0.0, glow_img=None):
    visible = int(len(COINS) * grow)
    for i, (x, y, row) in enumerate(COINS[:visible]):
        dx, delay = FALL[i]
        f = max(0, fall - delay * (row / 8))
        yy = y + 900 * f * f
        xx = x + dx * 60 * f
        if yy < H + 40:
            coin(d, xx, yy, 22, alpha=max(.25, 1 - f * .8))

def cyclist(d, x, y, t):
    # silhouette of a man on a bicycle (simple shapes)
    blk = (0, 0, 0)
    wr = 34
    ang = t * 8
    for cx in (x - 45, x + 45):
        d.ellipse([cx - wr, y - wr, cx + wr, y + wr], outline=blk, width=6)
        for a in (0, math.pi / 2):
            d.line([(cx + wr * math.cos(ang + a), y + wr * math.sin(ang + a)), (cx - wr * math.cos(ang + a), y - wr * math.sin(ang + a))], fill=blk, width=2)
    d.line([(x - 45, y), (x, y - 5), (x + 45, y)], fill=blk, width=6)
    d.line([(x, y - 5), (x - 10, y - 55), (x + 35, y - 55), (x + 45, y)], fill=blk, width=6)
    d.line([(x - 10, y - 55), (x - 5, y - 115)], fill=blk, width=16)          # torso
    d.ellipse([x - 22, y - 160, x + 12, y - 122], fill=blk)                   # head
    d.line([(x - 5, y - 105), (x + 35, y - 70)], fill=blk, width=9)          # arm
    px = 18 * math.cos(ang); py = 18 * math.sin(ang)
    d.line([(x - 8, y - 60), (x + px, y - 5 + py)], fill=blk, width=11)       # leg

def caption(d, text, y, color, size, a):
    if a <= 0: return
    f = anton(size)
    c = tuple(int(v * a + n * (1 - a)) for v, n in zip(color, NAVY))
    d.text((70, y), text, font=f, fill=c)

def frame(fi):
    t = fi / FPS
    img, d = background(t)
    if t < B[1]:                                     # scene 1: garçom -> faraó
        k = (t - B[0]) / (B[1] - B[0])
        draw_pyramid(d, grow=ease(k * 1.4))
        cyclist(d, 120 + 420 * k, 560, t)
        caption(d, "DE GARÇOM", 60, WHITE, 120, ease(k * 3))
        caption(d, "A FARAÓ", 235, GOLD, 120, ease(k * 3 - 1.2))
    elif t < B[2]:                                   # scene 2: 10% ao mês
        k = (t - B[1]) / (B[2] - B[1])
        draw_pyramid(d)
        caption(d, "10% AO MÊS", 90, GOLD, 150, ease(k * 4))
        val = 1000 * (1.1 ** (12 * ease(k * 1.3)))
        caption(d, f"R$ 1.000  →  R$ {val:,.0f}".replace(",", "."), 300, WHITE, 64, ease(k * 3 - .5))
        caption(d, "em 1 ano, com juros compostos", 390, (170, 180, 200), 36, ease(k * 3 - 1))
    elif t < B[3]:                                   # scene 3: 38 bilhões
        k = (t - B[2]) / (B[3] - B[2])
        draw_pyramid(d)
        n = 38 * ease(k * 1.6)
        caption(d, f"R$ {n:0.0f} BILHÕES", 110, GOLD, 140, ease(k * 4))
        caption(d, "movimentados, segundo a denúncia", 300, WHITE, 44, ease(k * 3 - .6))
    else:                                            # scene 4: a conta não fecha
        k = (t - B[3]) / (B[4] - B[3])
        draw_pyramid(d, fall=ease(k * 1.3))
        caption(d, "A CONTA", 90, WHITE, 140, ease(k * 4))
        caption(d, "NÃO FECHA.", 270, GOLD, 140, ease(k * 4 - 1))
    d.text((W - 30, 30), "ROMBO", font=anton(34), fill=GOLD, anchor="ra")
    if t > B[4] - .35:                               # fade out
        a = (t - (B[4] - .35)) / .35
        img = Image.blend(img, Image.new("RGB", (W, H), (0, 0, 0)), min(1, a))
    return img

out = sys.argv[1]
p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", out], stdin=subprocess.PIPE)
for fi in range(N):
    p.stdin.write(frame(fi).tobytes())
p.stdin.close(); p.wait()
print("ok", out)

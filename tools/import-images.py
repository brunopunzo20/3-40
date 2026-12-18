#!/usr/bin/env python3
"""Converte le immagini originali (art/originali) in game/img/<nome>.webp 1600x900.

Le 6 immagini che mancano vengono ricavate dalle pareti:
lavandino, materasso, brandina, baule_chiuso e baule_aperto da un ritaglio,
bacheca_senza togliendo il foglio dalla bacheca.
Uso: python3 tools/import-images.py
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art', 'originali')
OUT = os.path.join(ROOT, 'game', 'img')
SIZE = (1600, 900)
Q = 70


def load(name):
    for ext in ('webp', 'jpg', 'png'):
        p = os.path.join(SRC, name + '.' + ext)
        if os.path.exists(p):
            return Image.open(p).convert('RGB')
    return None


def save(img, name):
    img.resize(SIZE, Image.LANCZOS).save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=Q, method=6)


def vignette(img, strength=0.55):
    w, h = img.size
    mask = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse((-w * 0.15, -h * 0.25, w * 1.15, h * 1.25), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(w * 0.12))
    dark = ImageEnhance.Brightness(img).enhance(1 - strength)
    return Image.composite(img, dark, mask)


def grain(img, amount=10):
    noise = Image.effect_noise(img.size, amount).convert('RGB')
    return Image.blend(img, Image.composite(noise, img, Image.new('L', img.size, 40)), 0.5)


def crop16x9(img, cx, cy, w):
    h = w * 9 / 16
    return img.crop((round(cx - w / 2), round(cy - h / 2), round(cx + w / 2), round(cy + h / 2)))


def derived_closeup(img, cx, cy, w):
    c = crop16x9(img, cx, cy, w).resize(SIZE, Image.LANCZOS)
    c = c.filter(ImageFilter.UnsharpMask(radius=3, percent=60, threshold=2))
    return grain(vignette(c))


def open_chest(sud):
    """Baule aperto, disegnato sull'originale: coperchio alzato, interno buio, lucchetto tolto."""
    im = sud.copy()
    d = ImageDraw.Draw(im, 'RGBA')
    lid = sud.crop((817, 480, 1066, 506))
    # il lucchetto non c'è più: copre con il legno accanto
    im.paste(sud.crop((880, 512, 928, 560)), (936, 512))
    # interno buio dove c'era il coperchio
    d.polygon([(819, 470), (1064, 470), (1068, 508), (815, 508)], fill=(10, 7, 5, 255))
    for i in range(8):
        d.line([(820, 497 + i), (1063, 497 + i)], fill=(10 + i * 3, 7 + i * 2, 5 + i, 255))
    d.line([(815, 508), (1068, 508)], fill=(66, 47, 30, 255), width=2)
    d.line([(821, 470), (1062, 470)], fill=(60, 42, 26, 255), width=2)
    # coperchio ribaltato all'indietro: se ne vede il lato interno, più scuro
    under = ImageEnhance.Brightness(lid.transpose(Image.FLIP_TOP_BOTTOM)).enhance(0.3)
    under = under.resize((241, 30), Image.LANCZOS)
    m = Image.new('L', under.size, 0)
    ImageDraw.Draw(m).polygon([(6, 0), (235, 0), (241, 30), (0, 30)], fill=255)
    im.paste(under, (821, 440), m.filter(ImageFilter.GaussianBlur(1.5)))
    return im


def remove_note(board):
    """Bacheca senza il foglio: copre il foglio con sughero e lascia la puntina."""
    b = board.copy()
    patch = b.crop((1040, 585, 1132, 681))
    mask = Image.new('L', patch.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((4, 4, patch.size[0] - 4, patch.size[1] - 4), 14, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(4))
    b.paste(patch, (998, 418), mask)
    pin = board.crop((1034, 418, 1062, 442))
    pm = Image.new('L', pin.size, 0)
    ImageDraw.Draw(pm).ellipse((3, 2, 25, 21), fill=255)
    b.paste(pin, (1034, 418), pm.filter(ImageFilter.GaussianBlur(1)))
    return b


def main():
    os.makedirs(OUT, exist_ok=True)
    names = [
        'parete_nord', 'parete_est', 'parete_sud', 'parete_ovest', 'porta', 'porta_aperta',
        'grata_chiusa', 'grata_aperta', 'muro_buio', 'muro_torcia', 'tavolo_buio', 'tavolo_luce',
        'cassetto_chiuso', 'cassetto_aperto', 'lavandino', 'materasso', 'brandina', 'baule_chiuso',
        'baule_aperto', 'bacheca', 'bacheca_senza', 'orologio', 'orologio_retro', 'calendario',
        'pozza', 'jumpscare'
    ]
    made = []
    for n in names:
        img = load(n)
        if img is not None:
            save(img, n)
            made.append(n)
    est, sud, board = load('parete_est'), load('parete_sud'), load('bacheca')
    derived = {}
    if est and not load('lavandino'):
        derived['lavandino'] = derived_closeup(est, 925, 440, 360)
    if sud and not load('materasso'):
        derived['materasso'] = derived_closeup(sud, 390, 515, 420)
    if sud and not load('brandina'):
        derived['brandina'] = derived_closeup(sud, 390, 595, 380)
    if sud and not load('baule_chiuso'):
        derived['baule_chiuso'] = derived_closeup(sud, 940, 530, 360)
    if sud and not load('baule_aperto'):
        derived['baule_aperto'] = derived_closeup(open_chest(sud), 940, 530, 360)
    if board and not load('bacheca_senza'):
        derived['bacheca_senza'] = remove_note(board)
    for n, img in derived.items():
        save(img, n)
    print('originali:', len(made), '· ricavate:', ', '.join(derived))


if __name__ == '__main__':
    main()

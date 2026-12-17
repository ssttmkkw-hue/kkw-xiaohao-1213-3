# Convert artwork PNGs in assets/ to WebP. Put new or redrawn art in assets/ as PNG, then run from the project root: python tools/to-webp.py
# The original PNGs are not kept in the tree; they live in git history (commit 6423207).
# Alpha is stored losslessly by libwebp, so the pixel-aligned expression layers keep clean edges.
import glob, os
from PIL import Image
SPRITES = {'icons': 512, 'toys': 512}   # 2x2 sprite sheets shown at about 60 px per cell
for f in sorted(glob.glob('assets/*.png')):
    if os.path.basename(f).startswith('icon-'): continue  # PWA icons stay PNG
    name = os.path.splitext(os.path.basename(f))[0]
    im = Image.open(f)
    if name in SPRITES:
        im = im.resize((SPRITES[name],) * 2, Image.LANCZOS)
    out = f'assets/{name}.webp'
    im.save(out, 'WEBP', quality=90, method=6, alpha_quality=100, exact=True)
    print(f'{name}: {os.path.getsize(f)//1024} KB -> {os.path.getsize(out)//1024} KB')

"""Cut the card faces out of the print PDF (public/capture/card.pdf) for the 3D shot.
Finds the fold marks, then writes face-front.jpg, face-back.jpg (turned upright) and face-base.jpg.
Usage: python3 scripts/faces.py   (needs pdftoppm)"""
import subprocess, tempfile, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
CAP = os.path.join(HERE, '..', 'public', 'capture')
with tempfile.TemporaryDirectory() as d:
    subprocess.run(['pdftoppm', '-r', '300', '-png', '-singlefile', os.path.join(CAP, 'card.pdf'), os.path.join(d, 's')], check=True)
    im = Image.open(os.path.join(d, 's.png')).convert('RGB')
g = np.asarray(im.convert('L')).astype(int)
H, W = g.shape
# strip: the dark base, low on the sheet
row = int(H * 0.9)
dark = np.where(g[row] < 100)[0]
x0, x1 = int(dark.min()), int(dark.max()) + 1
# fold marks: short dashes right of the strip
ys = np.where((g[:, x1 + 60:x1 + 90] < 120).any(1))[0]
marks = []
for y in ys:
    if marks and y - marks[-1][-1] <= 3: marks[-1].append(y)
    else: marks.append([y])
folds = [int(m[0]) for m in marks if len(m) <= 4][:3]
assert len(folds) == 3, folds
top, mid, low = folds
face = lambda a, b: im.crop((x0, a, x1, b))
face(mid, low).save(os.path.join(CAP, 'face-front.jpg'), quality=94)
face(top, mid).rotate(180).save(os.path.join(CAP, 'face-back.jpg'), quality=94)
face(low, low + (low - mid) // 2).save(os.path.join(CAP, 'face-base.jpg'), quality=94)
print('strip', x0, x1, 'folds', folds)

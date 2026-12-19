# Pixel statistics of the exterior lighting shots (tests/ext-light.mjs): mean luma, share of
# near-white and near-black pixels, spread (10th to 90th percentile), saturation, per view.
# Usage: python ext-light-stats.py TAG [TAG ...]
import sys, os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
VIEWS = ['downtown', 'brick', 'brick2', 'suburb', 'japan', 'aerial', 'car', 'dusk', 'dawn', 'dawn-downtown', 'sunset', 'dusk-suburb', 'night', 'night-suburb', 'night-japan', 'night-aerial', 'lamp']
for tag in sys.argv[1:]:
    print('==', tag)
    for v in VIEWS:
        p = os.path.join(OUT, f'gfx-xl-{tag}-{v}.png')
        if not os.path.exists(p):
            continue
        a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32)[110:840, 0:1205]  # the 3D canvas, no HUD
        y = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
        mx, mn = a.max(-1), a.min(-1)
        sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
        p10, p50, p90 = np.percentile(y, [10, 50, 90])
        print(f'{v:9s} mean {y.mean():6.1f}  p10 {p10:5.0f} p50 {p50:5.0f} p90 {p90:5.0f}  >235 {100 * (y > 235).mean():5.2f}%  >215 {100 * (y > 215).mean():5.2f}%  <20 {100 * (y < 20).mean():5.2f}%  sat {sat.mean():.3f}')

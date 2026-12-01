"""Bake a notched acrylic blank and its refraction field. No external artwork."""
from pathlib import Path

import numpy as np
from PIL import Image

out = Path(__file__).resolve().parents[1] / "src/assets"
y, x = np.mgrid[:480, :880] / 2
px, py = x - 220, y - 120
qx, qy = abs(px) - 189, abs(py) - 90
d = np.hypot(qx.clip(0), qy.clip(0)) + np.minimum(np.maximum(qx, qy), 0) - 20
d = np.maximum(d, 9 - np.hypot(abs(px) - 208, py - 18))
d = np.maximum(d, 6 - np.hypot(px - 168, py + 72))
ey, ex = np.gradient(d * 2)
b = (1 - (-d / 12).clip(0, 1)) ** 2
nx, ny = ex * b, ey * b
normal = np.stack([.5 + nx * .44, .5 + ny * .44, np.full_like(x, .5)], axis=-1)

# A long strip light, a black flag and a narrow blue bounce card.
u = x / 440 + .44 * y / 240 + .71 * nx - .48 * ny
base = np.array([.72, .84, .92])
rgb = np.broadcast_to(base, (*x.shape, 3)).copy()
rgb += (.23 * np.exp(-((u - .33) / .12) ** 2) - .40 * np.exp(-((u - .79) / .12) ** 2))[..., None]
rgb += b[..., None] * np.array([-.28, -.18, -.08])
rgb += (np.exp(-((u - .80) / .045) ** 2) * b)[..., None] * np.array([.1, .36, .75])
rim = np.exp(-((d + 1.4) / 1.0) ** 2) + .47 * np.exp(-((d + 6.8) / 1.7) ** 2)
rgb += rim[..., None] * (1 - .76 * (nx - ny).clip(0, 1))[..., None]
alpha = (.32 + .64 * b + .24 * rim).clip(0, 1) * (.5 - d * 2).clip(0, 1)
for name, data in [("pass-field", normal), ("pass-optic", np.dstack([rgb, alpha]))]:
    Image.fromarray((data.clip(0, 1) * 255).round().astype("uint8")).save(out / f"{name}.png", optimize=True)

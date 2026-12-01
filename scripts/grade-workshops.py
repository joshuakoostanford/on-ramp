"""Render display prints from the four original workshop JPEGs (Pillow, NumPy)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

PHOTOS = Path(__file__).resolve().parents[1] / "src/assets/photos"
# RGB white-balance trims, midtone lift, local contrast. Preserve the room lighting.
GRADES = {
    "menlo-room": ((.994, 1.005, 1.028), .028, .12),
    "menlo-group": ((.997, 1.004, 1.018), .030, .15),
    "foothill-room": ((1.008, .997, 1.012), .015, .12),
    "foothill-group": ((1.006, .993, 1.016), .018, .13),
}


def grade(name):
    balance, lift, contrast = GRADES[name]
    original = Image.open(PHOTOS / f"{name}.jpg").convert("RGB")
    rgb = np.asarray(original, dtype=np.float32) * balance
    y = rgb @ [.2126, .7152, .0722]
    light = Image.fromarray(y.clip(0, 255).astype(np.uint8))
    wide = np.asarray(light.filter(ImageFilter.GaussianBlur(7)), dtype=np.float32)
    fine = y - np.asarray(light.filter(ImageFilter.GaussianBlur(.85)), dtype=np.float32)
    # Suppress chroma speckle; add edge contrast only on supported luminance edges.
    chroma = (rgb - y[:, :, None]) + 128
    smoothed = Image.fromarray(chroma.clip(0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    chroma = .72 * chroma + .28 * np.asarray(smoothed) - 128
    mid = np.sin(np.pi * y.clip(0, 255) / 255)
    delta = lift * 255 * mid + contrast * np.clip(y - wide, -20, 20)
    delta += .35 * fine.clip(-12, 12) * np.clip((np.abs(fine) - 1.5) / 4, 0, 1)
    return Image.fromarray(np.uint8(np.round((y + delta)[:, :, None] + chroma).clip(0, 255)))


if __name__ == "__main__":
    for name in GRADES:
        grade(name).save(PHOTOS / f"{name}-print.webp", lossless=True, method=6)

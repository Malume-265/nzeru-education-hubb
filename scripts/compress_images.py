"""One-off script: compress large raster images to WebP for web delivery."""
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES = os.path.join(ROOT, "assets", "images")

TARGETS = [
    "Hero bg.jpg",
    "Hero  bg (3).jpg",
    "Hero  bg (4).jpg",
    "Popula strip.jpg",
    "msce-classes-banner.png",
    "professional-dev-banner.png",
    "Research methodology banner.jpg",
    "why-choose-us.png",
    "IGSCE-classes banner.png",
    "subjects-banner.png",
    os.path.join("how it works images", "how it works (1).jpg"),
    os.path.join("how it works images", "how it works (2).jpg"),
    os.path.join("how it works images", "how it works (3).jpg"),
]

for rel in TARGETS:
    src = os.path.join(IMAGES, rel)
    if not os.path.exists(src):
        print(f"SKIP (missing): {rel}")
        continue

    out_rel = os.path.splitext(rel)[0] + ".webp"
    out = os.path.join(IMAGES, out_rel)

    img = Image.open(src)
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
    else:
        img = img.convert("RGB")

    max_dim = 1920
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

    img.save(out, "WEBP", quality=82, method=6)
    src_kb = os.path.getsize(src) / 1024
    out_kb = os.path.getsize(out) / 1024
    print(f"{src_kb:7.1f} KB -> {out_kb:7.1f} KB  ({100 * out_kb / src_kb:4.0f}%)  {out_rel}")

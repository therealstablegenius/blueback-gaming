"""Start Yo Diesel surfaces: 1024 px copies of our own asphalt and concrete. Run from the repo root (needs Pillow)."""
import os
from PIL import Image
SRC, OUT = "assets/photoreal/materials/", "assets/photoreal/derived/diesel"
os.makedirs(OUT, exist_ok=True)
for src, name, quality in [("i70-asphalt-worn/basecolor", "asphalt", 82), ("i70-asphalt-worn/normal", "asphalt-normal", 84), ("highway-concrete-weathered/basecolor", "concrete", 80)]:
    Image.open(f"{SRC}{src}.webp").convert("RGB").resize((1024, 1024), Image.LANCZOS).save(f"{OUT}/{name}.webp", quality=quality, method=6)

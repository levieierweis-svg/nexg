#!/usr/bin/env python3
"""Make small thumbnails (assets/t-<name>.webp) of each product's first photo.

Used where a photo is shown tiny: the homepage carousel, search results, cart and checkout.
Run after adding or changing product photos:  python3 tools/thumbs.py
"""
import glob, json, os
from PIL import Image

SIZE = 200      # t-: carousel, search, cart
CARD = 480      # m-: product cards on ordinary screens (sharp screens still get the full photo)
os.chdir(os.path.join(os.path.dirname(__file__), ".."))
made = 0
for path in sorted(glob.glob("products/*.json")):
    data = json.load(open(path, encoding="utf-8"))
    if not isinstance(data, dict) or not data.get("images"):
        continue
    src = data["images"][0][0]
    out = "assets/t-" + os.path.splitext(src)[0] + ".webp"
    full = "assets/" + src
    if not os.path.exists(full) or (os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(full)):
        continue
    im = Image.open(full).convert("RGBA")
    card = im.copy()
    card.thumbnail((CARD, CARD), Image.LANCZOS)
    card.save(out.replace("assets/t-", "assets/m-"), "WEBP", quality=82, method=6)
    im.thumbnail((SIZE, SIZE), Image.LANCZOS)
    im.save(out, "WEBP", quality=82, method=6)
    made += 1
print(f"{made} thumbnails written")

#!/usr/bin/env python3
"""Generate Cyberpunk2077 character card PNG for SillyTavern."""

import json
import struct
import zlib
import os

# Load the bundle
bundle_path = "/Users/zekrom/Documents/tavern_helper_template-main/src/Cyberpunk2077/_bundle.json"
output_path = "/Users/zekrom/Documents/tavern_helper_template-main/src/Cyberpunk2077/Cyberpunk2077_card.png"

with open(bundle_path, "r", encoding="utf-8") as f:
    bundle = json.load(f)

# Build chara_card_v3 structure: { spec, spec_version, data }
chara_data = {
    "spec": "chara_card_v3",
    "spec_version": "3.0",
    "data": bundle["data"]
}

chara_json = json.dumps(chara_data, separators=(",", ":"), ensure_ascii=False)

print(f"Chara JSON length: {len(chara_json)} bytes")

# ============================================================
# Generate 512x512 Cyberpunk cover with Pillow
# ============================================================
from PIL import Image, ImageDraw, ImageFont
import math

SIZE = 512
img = Image.new("RGBA", (SIZE, SIZE), (10, 8, 20, 255))
draw = ImageDraw.Draw(img)

# ---- Dark vignette gradient overlay ----
vignette = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
v_draw = ImageDraw.Draw(vignette)
cx, cy = SIZE // 2, SIZE // 2
max_dist = math.sqrt(cx**2 + cy**2)
for y in range(SIZE):
    for x in range(SIZE):
        dx = x - cx
        dy = y - cy
        dist = math.sqrt(dx * dx + dy * dy) / max_dist
        if dist > 0.45:
            alpha = int(min(200, (dist - 0.45) * 380))
            vignette.putpixel((x, y), (0, 0, 0, alpha))
img = Image.alpha_composite(img, vignette)

# ---- Grid lines (subtle, neon cyan) ----
grid_overlay = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
g_draw = ImageDraw.Draw(grid_overlay)
step = 32
for i in range(0, SIZE + step, step):
    alpha = 30
    g_draw.line([(i, 0), (i, SIZE)], fill=(0, 255, 230, alpha), width=1)
    g_draw.line([(0, i), (SIZE, i)], fill=(0, 255, 230, alpha), width=1)
# Perspective-ish diagonal lines
for i in range(-SIZE, SIZE * 2, 48):
    g_draw.line([(i, 0), (i + SIZE // 2, SIZE)], fill=(255, 0, 128, 18), width=1)
img = Image.alpha_composite(img, grid_overlay)

# ---- Glow / noise overlay (subtle pixelated fog) ----
import random
noise = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
for _ in range(600):
    x = random.randint(0, SIZE - 1)
    y = random.randint(0, SIZE - 1)
    c = random.choice([
        (0, 255, 230, 8),
        (255, 0, 128, 6),
        (60, 0, 255, 10),
        (252, 238, 10, 5),  # yellow
    ])
    r = random.randint(1, 3)
    noise.paste(c, [x, y, x + r, y + r])
img = Image.alpha_composite(img, noise)

# ---- Neon light bleed (horizontal streaks) ----
streak = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
s_draw = ImageDraw.Draw(streak)
for _ in range(15):
    y = random.randint(0, SIZE - 1)
    x = random.randint(0, SIZE - 80)
    length = random.randint(60, 200)
    c = random.choice([
        (255, 0, 128, 12),
        (0, 200, 255, 10),
        (200, 50, 255, 8),
    ])
    s_draw.rectangle([x, y, x + length, y + 1], fill=c)
img = Image.alpha_composite(img, streak)

# ---- Draw "2077" big text ----
try:
    font_large = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 140)
    font_small = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 22)
    font_medium = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 28)
except (IOError, OSError):
    font_large = ImageFont.load_default()
    font_small = font_large
    font_medium = font_large

# Outer glow for 2077
text_main = "2077"
# Multiple passes for glow effect
for dx, dy, alpha in [(-3, -3, 15), (-3, 3, 15), (3, -3, 15), (3, 3, 15),
                       (-5, -5, 8), (-5, 5, 8), (5, -5, 8), (5, 5, 8)]:
    draw.text((SIZE // 2 + dx, 100 + dy), text_main, fill=(255, 0, 128, alpha),
              font=font_large, anchor="mm")

# Main text - bright neon yellow/cyan blend
draw.text((SIZE // 2, 100), text_main, fill=(252, 238, 10, 255),
          font=font_large, anchor="mm")
# Slight offset cyan layer for chromatic aberration
draw.text((SIZE // 2 + 2, 102), text_main, fill=(0, 255, 230, 80),
          font=font_large, anchor="mm")
draw.text((SIZE // 2 - 2, 98), text_main, fill=(255, 0, 128, 60),
          font=font_large, anchor="mm")

# Subtitle line
draw.text((SIZE // 2, 240), "NIGHT CITY", fill=(0, 200, 255, 220),
          font=font_medium, anchor="mm")

# Decorative horizontal lines
for yy, ww, cc in [(260, 180, (0, 255, 230, 60)),
                    (268, 120, (255, 0, 128, 50))]:
    x1 = (SIZE - ww) // 2
    draw.line([(x1, yy), (x1 + ww, yy)], fill=cc, width=2)

# Bottom text: character card label
label = "CHARACTER CARD v3"
draw.text((SIZE // 2, 440), label, fill=(100, 100, 140, 180),
          font=font_small, anchor="mm")

# Subtitle: Lifepaths
subtitle = "Street Kid | Nomad | Corpo | NCPD | Agent | Netrunner"
draw.text((SIZE // 2, 468), subtitle, fill=(60, 60, 90, 140),
          font=font_small, anchor="mm")

# Small decoration hexagons / diamonds
for y_offset in [300, 330, 360]:
    for x_offset in [80, SIZE - 80]:
        pts = []
        for i in range(6):
            angle = math.radians(60 * i + 30)
            r = 10
            px = x_offset + r * math.cos(angle)
            py = y_offset + r * math.sin(angle)
            pts.append((px, py))
        draw.polygon(pts, outline=(0, 180, 255, 40), width=1)

# Small text near bottom - stats indicator
stats_text = "HP 100  |  ARMOR 0  |  STREET CRED 5"
draw.text((SIZE // 2, 490), stats_text, fill=(40, 40, 60, 120),
          font=font_small, anchor="mm")

# Embed chara data as iTXt chunk (key = "chara")
def create_itxt_chunk(keyword, text):
    """Create an iTXt PNG chunk with the given keyword and UTF-8 text."""
    # iTXt format: keyword null compression_flag null compression_method null language_tag null translated_keyword null text
    keyword_bytes = keyword.encode("latin-1")
    text_bytes = text.encode("utf-8")
    # compression_flag=0 (no compression), compression_method=0 (deflate)
    data = keyword_bytes + b"\x00\x00\x00\x00\x00" + text_bytes
    chunk_type = b"iTXt"
    length = struct.pack(">I", len(data))
    crc = struct.pack(">I", zlib.crc32(chunk_type + data) & 0xFFFFFFFF)
    return length + chunk_type + data + crc

# Save as PNG using raw chunk injection
# First save as regular PNG, then we'll inject the iTXt chunk manually
import io

# Use PIL to create base PNG
buf = io.BytesIO()
img.save(buf, format="PNG")
buf.seek(0)

png_data = buf.read()

# Find position after IEND and insert our iTXt chunk before IEND
# PNG spec: IEND is the last chunk. We want to insert before IEND.
# Actually, let's just rebuild the PNG with our chunk added.

def rebuild_png_with_itxt(original_png, keyword, text):
    """Insert an iTXt chunk into a PNG before IEND."""
    iend_marker = b"IEND"
    # Find IEND chunk: length (4) + "IEND" (4) + CRC (4)
    pos = original_png.rfind(iend_marker)
    if pos == -1:
        raise ValueError("No IEND chunk found")

    # Everything before IEND
    before_iend = original_png[:pos - 4]  # Before IEND's length field
    # The IEND chunk
    iend = original_png[pos - 4:]

    # Create our iTXt chunk
    itxt_chunk = create_itxt_chunk(keyword, text)

    return before_iend + itxt_chunk + iend

final_png = rebuild_png_with_itxt(png_data, "chara", chara_json)

with open(output_path, "wb") as f:
    f.write(final_png)

file_size = os.path.getsize(output_path)
print(f"\nPNG saved: {output_path}")
print(f"File size: {file_size} bytes ({file_size / 1024:.1f} KB)")

# Verify: extract chara chunk and parse
def read_png_chunks(filepath):
    """Read all PNG chunks and return them."""
    with open(filepath, "rb") as f:
        # Skip PNG signature
        sig = f.read(8)
        assert sig == b'\x89PNG\r\n\x1a\n', "Not a valid PNG"

        chunks = []
        while True:
            length_bytes = f.read(4)
            if len(length_bytes) < 4:
                break
            length = struct.unpack(">I", length_bytes)[0]
            chunk_type = f.read(4)
            chunk_data = f.read(length)
            crc = f.read(4)
            chunks.append((chunk_type, chunk_data))
            if chunk_type == b"IEND":
                break
    return chunks

chunks = read_png_chunks(output_path)
print(f"\nPNG chunk count: {len(chunks)}")
chunk_types = [c[0].decode("latin-1") for c in chunks]
print(f"Chunk types: {chunk_types}")

# Find chara chunk
chara_chunk_data = None
for ctype, cdata in chunks:
    if ctype == b"iTXt":
        # Parse: keyword \x00 compression_flag \x00 compression_method \x00 language \x00 translated_keyword \x00 text
        null_pos = cdata.find(b"\x00")
        kw = cdata[:null_pos].decode("latin-1")
        rest = cdata[null_pos + 1:]
        if kw == "chara":
            # Skip compression_flag (1), compression_method (1), language_tag (to next \x00), translated_keyword (to next \x00)
            parts = rest.split(b"\x00", 4)
            text_bytes = parts[4] if len(parts) > 4 else parts[-1]
            chara_chunk_data = text_bytes.decode("utf-8")
            break

if chara_chunk_data:
    parsed = json.loads(chara_chunk_data)
    print(f"\nChara chunk found! Top-level keys: {list(parsed.keys())}")
    print(f"  spec: {parsed['spec']}")
    print(f"  spec_version: {parsed['spec_version']}")
    print(f"  data.name: {parsed['data'].get('name', 'N/A')}")
    print(f"  data keys: {list(parsed['data'].keys())[:10]}...")  # first 10
    # Verify data matches original bundle
    original_keys = set(bundle["data"].keys())
    png_keys = set(parsed["data"].keys())
    missing = original_keys - png_keys
    extra = png_keys - original_keys
    if missing:
        print(f"  WARNING: Missing keys in PNG data: {missing}")
    if extra:
        print(f"  WARNING: Extra keys in PNG data: {extra}")
    if not missing and not extra:
        print(f"  Data integrity: OK - all keys match")
else:
    print("ERROR: Chara chunk not found!")

"""Pack the source page into the portable, offline Elsewhere.html."""
import base64
import re
import shutil
import subprocess
from tempfile import NamedTemporaryFile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
WEBP = shutil.which("cwebp")
MIME = {".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
        ".png": "image/png", ".mp3": "audio/mpeg"}


def embed(match):
    asset = ROOT / match[1]
    raw, mime = asset.read_bytes(), MIME[asset.suffix]
    # Encode shared plates once, before delivery. Preserve actor sheets and original files.
    if WEBP and asset.suffix == ".png" and (
        asset.parent.name in {"scenes", "brand"} or asset.name == "fjord-cushion.png"
    ):
        webp = subprocess.check_output([WEBP, "-quiet", "-q", "91", str(asset), "-o", "-"])
        if len(webp) < len(raw):
            raw, mime = webp, MIME[".webp"]
    return f'"data:{mime};base64,{base64.b64encode(raw).decode("ascii")}"'


def inline(match):
    path = SRC / match[1]
    tag = "style" if path.suffix == ".css" else "script"
    return f"<{tag}>{path.read_text(encoding='utf-8')}</{tag}>"


def build():
    # Personal OS discovers a regular icon file at the project root.
    icon = ROOT / "icon.svg"
    brand = (ROOT / "assets/images/brand/elsewhere.svg").read_bytes()
    if not icon.exists() or icon.read_bytes() != brand:
        icon.write_bytes(brand)
    html = (SRC / "index.html").read_text(encoding="utf-8")
    html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline, html)
    html = re.sub(r'"(?:\.\./)+(assets/[^"]+)"', embed, html)
    # Readers must never see a partially written inline script.
    with NamedTemporaryFile(dir=ROOT, delete=False) as output:
        output.write(html.encode("utf-8"))
    Path(output.name).replace(ROOT / "Elsewhere.html")
    print(f"Elsewhere.html {(ROOT / 'Elsewhere.html').stat().st_size / 1048576:.1f} MiB",
          "(WebP)" if WEBP else "(cwebp unavailable, using original PNGs)")


if __name__ == "__main__":
    build()

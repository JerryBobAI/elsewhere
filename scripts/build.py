"""Pack the source page into the portable, offline Elsewhere.html."""
import base64
from collections import Counter
import heapq
import hashlib
from functools import lru_cache
import json
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
WEBP = shutil.which("cwebp")
MIME = {".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
        ".png": "image/png", ".mp3": "audio/mpeg", ".m4s": "video/iso.segment", ".mp4": "video/mp4"}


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


def pack_rows(rows):
    """Share one Huffman tree per layer, keeping each latitude independently readable."""
    counts = Counter(b''.join(rows))
    counts[256] = sum(bool(row) for row in rows)  # end of row, before byte padding
    heap = [(count, byte, byte) for byte, count in counts.items()]
    heapq.heapify(heap)
    order = 257
    while len(heap) > 1:
        a, _, left = heapq.heappop(heap)
        b, _, right = heapq.heappop(heap)
        heapq.heappush(heap, (a + b, order, [left, right]))
        order += 1
    tree = heap[0][2]
    codes = {}

    def visit(node, prefix):
        if isinstance(node, int):
            codes[node] = prefix
        else:
            visit(node[0], prefix + '0')
            visit(node[1], prefix + '1')

    visit(tree, '')

    def encode(row):
        if not row:
            return ''
        bits = ''.join(map(codes.get, row)) + codes[256]
        bits += '0' * (-len(bits) % 8)
        packed = int(bits, 2).to_bytes(len(bits) // 8, 'big')
        return base64.b64encode(packed).decode('ascii')

    return tree, [encode(row) for row in rows]


def pack_cover(text):
    if 'const climateRows=[' not in text:
        raise ValueError('Missing monthly cues. Run scripts/build_climate.py first.')
    trees = []
    for name in ('coverRows', 'urbanRows'):
        start = text.index('[', text.index('const ' + name + '='))
        end = text.index(']', start) + 1
        rows = re.findall(r'"([^"]*)"', text[start:end])
        if len(rows) != 4320:
            raise ValueError(f'Unexpected {name} latitude count')
        tree, packed = pack_rows([base64.b64decode(row, validate=True) for row in rows])
        trees.append(tree)
        text = text[:start] + json.dumps(packed, separators=(',', ':')) + text[end:]
    return text.replace('const coverRows=', f'const coverTrees={json.dumps(trees)}\nconst coverRows=')


def inline(match):
    path = SRC / match[1]
    tag = "style" if path.suffix == ".css" else "script"
    text = path.read_text(encoding='utf-8')
    if path == SRC / 'scenes/cover.js':
        text = pack_cover(text)
    return f"<{tag}>{text}</{tag}>"


def recipient_template(index):
    """Compile a media-free, single-scene player from shared source, never from a live page."""
    def read(path):
        return (SRC / path).read_text(encoding='utf-8')

    def shared(path):
        text = read(path)
        blocks = re.findall(r'^// @recipient\n(.*?)^// @end-recipient$', text, re.M | re.S)
        if not blocks or len(blocks) != text.count('// @recipient') or len(blocks) != text.count('// @end-recipient'):
            raise ValueError(f'Unbalanced recipient sections in {path}')
        return '\n'.join(blocks)

    head = index[:index.index('<link rel="stylesheet"')]
    head = re.sub(r'"(?:\.\./)+(assets/[^"]+)"', embed, head)
    player = index[index.index('<div id="view">'):index.index('<div id="air"')]
    dialog = index[index.index('<dialog '):index.index('<script>')]
    css = read('ui/styles.css') + '\n' + read('ui/explore.css')
    css += """
    #reopen{position:fixed;inset:0;margin:auto;width:fit-content;height:fit-content;
            border:1px solid #ffdeac66;color:var(--gold);padding:14px 24px}
    """
    code = '\n'.join([
        "const ticket=''", "const media=@@MEDIA@@", read('ui/recipient.js'),
        shared('ui/invitation.js'), shared('scenes/studies.js'), shared('scenes/tokyo.js'),
        shared('scenes/guests.js'), read('scenes/landscapes.js'), shared('scenes/point-art.js'),
        shared('scenes/points.js'), read('ui/postcard.js'), read('ui/film.js'), shared('app.js'), 'startRecipient()'
    ])
    if '../assets/' in css + player + code or '</script' in code.lower():
        raise ValueError('Unresolved assets or script boundary in recipient template')
    return (head + '<style>' + css + '</style><body><button id="reopen">重新打开邀请</button>'
            + player + dialog + '<script>\n' + code + '\n</script></body></html>')


@lru_cache(maxsize=2048)
def media_digest(path, modified_ns, size):
    # Reuse only content digests, never the large media bytes, across HTTP loads.
    return hashlib.sha256(path.read_bytes()).digest()


def version_stays(text):
    # One library edition for both formats. Do not hash personal presets.
    digest = hashlib.sha256()
    for folder in ('images/manor', 'images/seasons', 'audio'):
        for path in sorted((ROOT / 'assets' / folder).rglob('*')):
            if path.suffix.lower() in ('.mp3', '.webp'):
                digest.update(path.relative_to(ROOT).as_posix().encode())
                stat = path.stat()
                digest.update(media_digest(path, stat.st_mtime_ns, stat.st_size))
    return text.replace("const edition='stay-media-v1'",
                        "const edition='stay-media-v1-" + digest.hexdigest()[:16] + "'")


def build(destination):
    # Personal OS discovers a regular icon file at the project root.
    icon = ROOT / "icon.svg"
    brand = (ROOT / "assets/images/brand/elsewhere.svg").read_bytes()
    if not icon.exists() or icon.read_bytes() != brand:
        icon.write_bytes(brand)
    html = (SRC / "index.html").read_text(encoding="utf-8")
    template = json.dumps(recipient_template(html), ensure_ascii=False).replace('<', r'\u003c')
    html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline, html)
    if html.count('const recipientTemplate=""') != 1:
        raise ValueError('Missing or duplicate invitation template')
    html = html.replace('const recipientTemplate=""', 'const recipientTemplate=' + template)
    html = version_stays(html)
    # Keep seasonal pairs out of the executable script, like weather plates.
    plates = {}
    def seasonal(match):
        folder, stem = match.groups()
        source = ROOT / 'assets/images' / folder / (stem + '.webp')
        plates[folder+'-'+stem] = source
        return f'"#{folder}-{stem}"'
    html = re.sub(r'"(?:\.\./)+assets/images/(winter|flowers|manor|seasons|regional)/(?!jiangnan-(?:day|night))([a-zA-Z-]+)\.webp"', seasonal, html)
    html = re.sub(r'"(?:\.\./)+(assets/[^"]+)"', embed, html)
    # Stream the heavy image library separately from executable JavaScript. Only
    # the requested exposure is read into JS, and none enter recipient_template.
    before, after = html.split('<!-- weather plates -->')
    if before.count('const streamedPlates=false') != 1:
        raise ValueError('Missing or duplicate offline plate switch')
    before = before.replace('const streamedPlates=false', 'const streamedPlates=true')
    # Small previews stay available when a visit starts during parsing.
    program, closing = after.rsplit('</html>', 1)
    weather = ROOT / 'assets/images/weather'
    exposures = set()
    for item in weather.glob('*.webp'):
        match = re.fullmatch(r'([a-zA-Z]+)-(?:day|night)-(rain|snow)(?:-small)?', item.stem)
        if not match:
            raise ValueError(f'Invalid weather asset {item}')
        exposures.add(match.groups())
    for key, precipitation in sorted(exposures):
        for light in ('day', 'night'):
            for size in ('', '-small'):
                stem = f'{key}-{light}-{precipitation}{size}'
                plates['weather-'+stem] = weather / (stem + '.webp')

    def phase(stem):
        if stem.startswith('manor-view-'):
            return 2
        if stem.startswith(('weather-', 'regional-')) and not stem.endswith('-small'):
            return 1
        return 0

    # Readers must never see a partially written inline script.
    destination.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=destination.parent) as work:
        pending = Path(work) / destination.name
        with pending.open('wb') as output:
            output.write(before.encode())
            for group in (0, 1, 2):
                if group == 1:
                    output.write(program.encode())
                for stem, path in plates.items():
                    if phase(stem) != group:
                        continue
                    output.write(f'<script type="image/webp" id="{stem}">data:image/webp;base64,'.encode())
                    output.write(base64.b64encode(path.read_bytes()))
                    output.write(b'</script>\n')
            output.write(('</html>' + closing).encode())
        pending.chmod(0o600)
        pending.replace(destination)
    print(f"{destination} {destination.stat().st_size / 1048576:.1f} MiB",
          "(WebP)" if WEBP else "(cwebp unavailable, using original PNGs)")


if __name__ == "__main__":
    build(ROOT / "Elsewhere.html")

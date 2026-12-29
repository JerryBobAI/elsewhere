"""Build a static Pages site from the public source tree. No network access."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def asset_base(value):
    if not value:
        return 'assets/'
    if not re.fullmatch(r'[A-Za-z0-9:/._~-]+', value):
        raise ValueError('Invalid ASSET_BASE_URL')
    url = urlsplit(value)
    local = url.scheme == 'http' and url.hostname in ('localhost', '127.0.0.1')
    if not ((url.scheme == 'https' or local) and url.hostname and url.port != 0 and
            re.fullmatch(r'[A-Za-z0-9.-]+(:[0-9]+)?', url.netloc) and
            re.fullmatch(r'[/A-Za-z0-9._~-]*', url.path) and
            not (url.query or url.fragment or '..' in url.path.split('/'))):
        raise ValueError('ASSET_BASE_URL must be a public HTTPS prefix without credentials')
    return value.rstrip('/') + '/'


def preview_files(index):
    files = json.loads(re.search(r'^const files=(.+)$', index, re.M)[1])
    return {'previews/' + Path(file).stem + '.webp': file for file in files}


def encode(src_path, dest, width=0):
    encoder = shutil.which('cwebp')
    if not encoder:
        raise ValueError('Install cwebp to build web previews')
    resize = ['-resize', str(width), '0'] if width else []
    return subprocess.run([encoder, '-quiet', *resize, '-q', '91', str(src_path), '-o', str(dest)],
                          check=True, stdout=subprocess.PIPE).stdout


def render_web_source(rel, text, config, base, converted, build):
    if rel.as_posix() == 'app.js':
        text = text.replace("feed.className='motionFeed'", "feed.crossOrigin='anonymous';feed.className='motionFeed'")
    if rel.as_posix() == 'ui/residences.js':
        text = build.version_stays(text)
    if rel.as_posix() == 'scenes/cover.js':
        text = build.pack_cover(text)
    if rel.as_posix() == 'index.html':
        text = text.replace('const webAssets=null', 'const webAssets=' + json.dumps(config, ensure_ascii=True))
        text = text.replace('<img id="cloudTexture"', '<img crossorigin="anonymous" id="cloudTexture"')
    # JS resource paths resolve relative to the document, not the JS file.
    text = re.sub(r'(?:\.\./)+assets/', lambda _: base, text)
    for old, new in converted.items():
        text = text.replace(base + old, base + new)
    return text


def verify_assets(source):
    """Split archives have an exact inventory. A partial or mixed pack cannot be deployed."""
    manifest = source / 'assets.sha256'
    if not manifest.exists():
        return
    expected = {}
    for row in manifest.read_text().splitlines():
        digest, name = row.split('  ', 1)
        if not re.fullmatch(r'[0-9a-f]{64}', digest) or not re.fullmatch(
                r'assets/[a-zA-Z0-9_/-]+[.][a-zA-Z0-9]+', name) or name in expected:
            raise ValueError('Invalid assets.sha256 entry')
        expected[name] = digest
    root = source / 'assets'
    if not expected or not root.is_dir() or root.is_symlink():
        raise ValueError('Extract the matching media pack beside assets.sha256 first')
    for file in root.rglob('*'):
        if file.is_symlink():
            raise ValueError(f'Unexpected media symlink: {file.name}')
        if not file.is_file():
            continue
        name = file.relative_to(source).as_posix()
        if name not in expected or hashlib.sha256(file.read_bytes()).hexdigest() != expected.pop(name):
            raise ValueError(f'Unexpected or changed media: {name}')
    if expected:
        raise ValueError(f'Missing media: {min(expected)}')


def compile_site(source, output, base):
    # Only the pre-filtered tree may supply files, including the recipient player.
    if (source / 'release').exists() or 'const presets=[]' not in (source / 'src/ui/profile.js').read_text():
        raise ValueError('Expected public sources')
    verify_assets(source)
    spec = importlib.util.spec_from_file_location('offline', source / 'scripts/build.py')
    build = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(build)
    site = output / 'web'
    media = site / 'assets' if base == 'assets/' else output / 'media'
    site.mkdir()
    src = source / 'src'
    index = (src / 'index.html').read_text()
    previews = []
    for name, file in preview_files(index).items():
        dest = media / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        encode(src / file, dest, 384)
        previews.append(base + name)
    # The initial globe samples 2048 columns. Load the detailed pair only on zoom.
    config = dict(previews=previews)
    for key, file in [('surface', 'earth-bmng'), ('lights', 'earth-black-marble')]:
        name = 'previews/' + file + '.webp'
        encode(source / 'assets/images/globe' / (file + '.webp'), media / name, 2048)
        config[key] = base + name
    converted = {}
    for path in (source / 'assets').rglob('*'):
        if path.is_file():
            rel = path.relative_to(source / 'assets')
            if rel.parts[:2] == ('images', 'characters') and rel.name != 'fjord-cushion.png':
                raise ValueError('Personal artwork in web input')
            target = media / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            if path.suffix == '.png':
                converted[rel.as_posix()] = rel.with_suffix('.webp').as_posix()
                encode(path, target.with_suffix('.webp'), 192 if rel.parent.name == 'brand' else 0)
            else:
                shutil.copyfile(path, target)
    if index.count('const webAssets=null') != 1:
        raise ValueError('Missing web configuration')
    (site / 'recipient.json').write_text(json.dumps(build.recipient_template(index), ensure_ascii=False))
    for path in src.rglob('*'):
        if not path.is_file():
            continue
        rel = path.relative_to(src)
        dest = site / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        text = path.read_text()
        dest.write_text(render_web_source(rel, text, config, base, converted, build))
    for path in site.rglob('*'):
        if path.is_file() and path.stat().st_size > 25 * 1024**2:
            raise ValueError(f'Pages asset too large: {path.name}')
    print(f'Web index {(site / "index.html").stat().st_size} bytes, media {base}', flush=True)


def build_web(source, dist, base):
    dist.mkdir(parents=True, exist_ok=True)
    marker = dist / '.elsewhere-web'
    targets = [dist / 'web', dist / 'media']
    if any(p.is_symlink() or (p.exists() and not marker.is_file()) for p in targets):
        raise ValueError('Refusing to replace an unrelated web or media directory')
    with tempfile.TemporaryDirectory(dir=dist) as work:
        stage = Path(work)
        compile_site(source, stage, base)
        for target in targets:
            if target.exists():
                target.rename(stage / ('old-' + target.name))
            new = stage / target.name
            if new.exists():
                new.rename(target)
        marker.write_text('Generated by scripts/build_web.py\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist')
    output = parser.parse_args().output.resolve()
    base = asset_base(os.environ.get('ASSET_BASE_URL', ''))
    if (ROOT / 'scripts/release_public.py').exists():
        # In development never expose the checkout or a personal HTML file.
        import sys
        sys.path.insert(0, str(ROOT / 'scripts'))
        import release_public as release
        with tempfile.TemporaryDirectory() as work:
            stage = Path(work) / 'source'
            commit = release.git('rev-parse', 'refs/heads/main')
            print('Using reviewed public inputs from', commit[:9])
            release.stage_sources(stage, commit)
            build_web(stage, output, base)
    else:
        build_web(ROOT, output, base)

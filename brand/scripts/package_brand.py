"""Validate the actual brand exports, then package the handoff files."""
from pathlib import Path
from html.parser import HTMLParser
import json
import re
import subprocess
import xml.etree.ElementTree as ET
import zipfile

import imageio_ffmpeg
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'output'
ARCHIVE = ROOT/'orkeflow-brand-kit.zip'


class LocalReferences(HTMLParser):
    refs = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ('src','href','poster') and value and not value.startswith('#'):
                self.refs.append(value)


def main():
    for path in OUT.glob('*.svg'):
        tree = ET.parse(path)
        assert tree.getroot().get('viewBox'), path
        # The complete wordmark is outlined, so no runtime font is necessary.
        assert not list(tree.getroot().iter('{http://www.w3.org/2000/svg}text')), path
    for name in ('orkeflow-mark.png','orkeflow-logo-transparent.png'):
        im = Image.open(OUT/name)
        im.verify()
        im = Image.open(OUT/name)
        assert im.mode == 'RGBA' and im.getchannel('A').getextrema() == (0,255), name
    video = OUT/'orkeflow-hero-1080p.mp4'
    metadata = (OUT/'video-metadata.txt').read_text(encoding='utf-8')
    assert '00:00:12.00' in metadata and '1920x1080' in metadata
    assert 'h264' in metadata and '60 fps' in metadata and 'yuv420p' in metadata
    assert 'Audio:' not in metadata
    # Decode the entire delivered file, not merely the source frames.
    check = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v','error','-i',str(video), '-progress','pipe:1', '-f','null','-'], capture_output=True, text=True)
    assert check.returncode == 0 and not check.stderr, check.stderr
    assert re.findall(r'^frame=(\d+)$', check.stdout, re.M)[-1] == '720'
    data = video.read_bytes()
    assert 0 <= data.find(b'moov') < data.find(b'mdat'), 'MP4 must support fast start'
    parser = LocalReferences()
    parser.feed((ROOT/'index.html').read_text(encoding='utf-8'))
    for ref in parser.refs:
        if ref == ARCHIVE.name:
            continue
        assert (ROOT/ref).is_file(), f'Broken preview reference: {ref}'
    files = [ROOT/'index.html',ROOT/'README.md',ROOT/'PROMPTLAR.md',ROOT/'requirements.txt',ROOT/'scripts/build_brand.py',ROOT/'scripts/render_video_hq.py',ROOT/'scripts/package_brand.py']
    files += [p for p in OUT.iterdir() if p.is_file() and not p.name.startswith('verify-') and p.name != 'validation.json']
    with zipfile.ZipFile(ARCHIVE, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(files):
            archive.write(path, path.relative_to(ROOT).as_posix())
    with zipfile.ZipFile(ARCHIVE) as archive:
        assert archive.testzip() is None
    report = {
        'svg_files': len(list(OUT.glob('*.svg'))),
        'video': {'resolution':'1920x1080','seconds':12,'fps':60,'frames':720,'codec':'H.264','audio':False,'faststart':True,'complete_decode':'passed'},
        'transparent_png':'passed','local_preview_references':'passed',
        'archive':ARCHIVE.name,'archive_files':len(files),'archive_bytes':ARCHIVE.stat().st_size,
    }
    (OUT/'validation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
    print(json.dumps(report,indent=2,ensure_ascii=False))


if __name__ == '__main__':
    main()

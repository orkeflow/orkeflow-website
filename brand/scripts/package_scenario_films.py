"""Package reviewed scenario films into a portable delivery archive."""
from pathlib import Path
import json
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[2]
MASTERS = ROOT / 'brand/output/scenarios'
WEB = ROOT / 'public/media/scenarios'
DESTINATION = ROOT / 'brand/orkeflow-scenario-videos.zip'

reports = json.loads((MASTERS/'validation.json').read_text(encoding='utf-8'))
browser = json.loads((MASTERS/'browser-validation.json').read_text(encoding='utf-8'))
assert len(reports) == 4 and len(browser) == 8

with ZipFile(DESTINATION, 'w') as package:
    for path in WEB.iterdir():
        if path.is_file():
            package.write(path, f'web/{path.name}', compress_type=ZIP_STORED if path.suffix == '.mp4' else ZIP_DEFLATED)
    for path in MASTERS.glob('*-4k-60fps.mp4'):
        package.write(path, f'4k/{path.name}', compress_type=ZIP_STORED)
    for path in MASTERS.glob('*.json'):
        package.write(path, f'validation/{path.name}', compress_type=ZIP_DEFLATED)
    package.write(ROOT/'brand/COZUM-SENARYOLARI-PROMPTLAR.md','PROMPTLAR.md',compress_type=ZIP_DEFLATED)
    package.writestr('README.txt',
        'Orkeflow - Çözüm senaryosu filmleri\n\n'
        'Önce ZIP dosyasını bir klasöre çıkarın.\n'
        'web/index.html: dört videoyu tarayıcıda izleyin.\n'
        'web/: 1920 x 1080, 60 fps web videoları ve posterler.\n'
        '4k/: 3840 x 2160, 60 fps ana dosyalar.\n'
        'PROMPTLAR.md: dört senaryoya özel Türkçe promptlar.\n'
        'validation/: teknik doğrulama ve tarayıcı oynatma sonuçları.\n\n'
        'Tüm videolar 12 saniye ve sessizdir.\n'
        'Özgün hareketli grafikler Python/Pillow ile çizildi, FFmpeg ile kodlandı.\n'
        'Üretken video modeli kullanılmadı. Veriler ve ekranlar temsilidir.\n')

with ZipFile(DESTINATION) as package:
    assert package.testzip() is None
    assert len([n for n in package.namelist() if n.endswith('.mp4')]) == 8
print(f'{DESTINATION}: {DESTINATION.stat().st_size} bytes, 8 videos, archive verified')

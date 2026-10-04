"""Four original scenario films, rendered at native 3840x2160 / 60 fps.

Run from the project root with brand/.venv/Scripts/python.exe.
No generative video service is used. Geometry, type and motion are original.
Use --stills for art review, --slug NAME to render one film, --skip-existing
to resume. The web exports and accessible preview live in public/media/scenarios.
"""
from pathlib import Path
from functools import lru_cache
import argparse
import hashlib
import html
import json
import math
import re
import subprocess
import time

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import build_brand as brand

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'brand/output/scenarios'
WEB = ROOT / 'public/media/scenarios'
W, H, S, FPS, SECONDS = 3840, 2160, 2, 60, 12
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
BG, CYAN, BLUE, VIOLET, WHITE, MUTED = brand.BG, brand.CYAN, brand.BLUE, brand.VIOLET, brand.WHITE, brand.MUTED
RULE, SURFACE, CORAL = (37, 50, 71), (14, 24, 42), (255, 143, 143)

FILMS = [
    dict(slug='satis-ve-crm', title='Satış ve CRM',
         headline='Bir talep. Net bir sonraki adım.',
         intro='Formdan CRM kaydına ve sorumluya bağlı takip görevine.',
         labels=['FORM TALEBİ', 'KONTROL & SINIFLANDIRMA', 'CRM & TAKİP'],
         approval='Yeni şirket kaydı, CRM’e yazılmadan önce satış ekibinin onayına gider.',
         result='Onaylanan talep kayda dönüşür; takip görevi bir sorumluya atanır.',
         detail='Yeni şirket talebi alınır. Zorunlu alanlar kontrol edilir ve ihtiyaç yeni proje olarak sınıflandırılır. Satış ekibi kaydı onayladıktan sonra CRM kaydı ve takip görevi oluşturulur.'),
    dict(slug='musteri-destegi', title='Müşteri desteği',
         headline='Bilgiye dayanan yanıt. Ekip onayı.',
         intro='Destek talebinden kaynaklı yanıt taslağına, ardından ekip onayına.',
         labels=['DESTEK TALEBİ', 'KAYNAK & YANIT TASLAĞI', 'ONAYLANAN YANIT'],
         approval='Yanıt, destek temsilcisinin onayı olmadan müşteriye gönderilmez.',
         result='Temsilci taslağı inceler, onaylar ve yanıt müşteriye gönderilir.',
         detail='Siparişin teslimat durumu sorulur. Talep teslimat olarak etiketlenir. Sipariş durumu kaynaktan kontrol edilir ve kaynaklı bir yanıt taslağı hazırlanır. Destek temsilcisinin onayından sonra yanıt gönderilir.'),
    dict(slug='e-ticaret', title='E-ticaret',
         headline='Siparişten operasyona, bağlı bir akış.',
         intro='Adres, stok ve ödeme kontrol edilir; sorunlu sipariş ayrılır.',
         labels=['YENİ SİPARİŞ', 'KURALLI VERİ KONTROLÜ', 'OPERASYON KUYRUĞU'],
         approval='Adres sorunu için hazırlanan müşteri mesajı, operasyon onayını bekler.',
         result='Kontrol görevi açılır; onaylanan adres düzeltme mesajı gönderilir.',
         detail='Örnek bir siparişin stok ve ödeme kontrolleri geçer, adresinde eksik alan bulunur. Sipariş kontrol listesine ayrılır ve düzeltme görevi açılır. Operasyon ekibi adres düzeltme mesajını onayladıktan sonra müşteri bilgilendirilir.'),
    dict(slug='operasyon-ve-raporlama', title='Operasyon ve raporlama',
         headline='Dağınık veriden, ortak bir rapora.',
         intro='Kaynaklar birleştirilir, doğrulanır ve ekip onayıyla paylaşılır.',
         labels=['VERİ KAYNAKLARI', 'BİRLEŞTİR & DOĞRULA', 'HAFTALIK ÖZET'],
         approval='İşaretli satırlar ve açıklama taslağı, operasyon sorumlusuna sunulur.',
         result='Onaylanan rapor paylaşılır; işaretli satır için düzeltme görevi açılır.',
         detail='Pazartesi tetikleyicisi satış, destek ve sipariş verilerini birleştirir. Kurallı doğrulama eksik satırı işaretler. Ajan, hesaplanmış değerler için açıklama taslağı hazırlar. Operasyon sorumlusu onayından sonra rapor paylaşılır ve eksik satır için düzeltme görevi açılır.'),
]


@lru_cache(maxsize=64)
def font(size, bold=False):
    return brand.font(round(size*S), bold)


class Art:
    def __init__(self, width, height):
        self.im = Image.new('RGBA', (round(width*S), round(height*S)))
        self.d = ImageDraw.Draw(self.im)

    def text(self, x, y, value, size=26, color=WHITE, bold=False, anchor=None):
        self.d.text((round(x*S), round(y*S)), value, font=font(size, bold), fill=color, anchor=anchor)

    def rect(self, box, fill=SURFACE, outline=None, radius=8, width=1):
        self.d.rounded_rectangle(tuple(round(v*S) for v in box), radius=round(radius*S),
                                 fill=fill, outline=outline, width=round(width*S))

    def line(self, pts, color=RULE, width=1):
        self.d.line([(round(x*S), round(y*S)) for x, y in pts], fill=color, width=round(width*S), joint='curve')

    def dot(self, x, y, r=4, color=CYAN):
        self.d.ellipse(tuple(round(v*S) for v in (x-r,y-r,x+r,y+r)), fill=color)

    def check(self, x, y, color=CYAN):
        self.line([(x,y+7),(x+7,y+14),(x+21,y)],color,3)

    def pill(self, x, y, value, color=CYAN):
        tw = self.d.textlength(value, font=font(20,True))/S
        self.rect((x,y,x+tw+26,y+35),fill=tuple(int(c*.13) for c in color),outline=tuple(int(c*.35) for c in color),radius=5)
        self.text(x+13,y+6,value,20,color,True)


def smooth(value):
    value = min(1, max(0, value))
    return value*value*(3-2*value)


def paste(im, sprite, x, y, alpha=1):
    if alpha <= .001:
        return
    if alpha < .999:
        sprite = sprite.copy()
        sprite.putalpha(sprite.getchannel('A').point(lambda a: round(a*alpha)))
    im.paste(sprite,(round(x*S),round(y*S)),sprite)


def wrap(value, max_chars=75):
    words, lines, current = value.split(), [], ''
    for word in words:
        if len(current+' '+word) > max_chars:
            lines.append(current)
            current = word
        else:
            current = (current+' '+word).strip()
    return lines+[current]


def card(film, index, final=False):
    a = Art(500,410)
    color = [CYAN, BLUE, VIOLET][index]
    a.rect((0,0,499,409), outline=RULE, radius=10)
    a.rect((0,0,499,4),fill=color,radius=0)
    a.text(26,30,f'{index+1:02d}',22,color,True)
    a.text(73,30,film['labels'][index],21,MUTED,True)
    a.line([(26,76),(474,76)])
    slug = film['slug']
    if slug == 'satis-ve-crm':
        if index == 0:
            a.text(26,105,'Yeni proje talebi',34,WHITE,True)
            for y, label, value in [(169,'ŞİRKET','Örnek şirket'),(237,'İHTİYAÇ','Satış süreçlerini bağlamak')]:
                a.text(26,y,label,18,MUTED)
                a.text(26,y+29,value,25)
            a.pill(26,337,'Form alındı')
        elif index == 1:
            a.text(26,105,'İhtiyaç okunur.',34,WHITE,True)
            for y, value in [(175,'Zorunlu alanlar'),(231,'E-posta biçimi')]:
                a.check(26,y+4,BLUE)
                a.text(65,y,value,26)
            a.pill(26,300,'Talep türü: yeni proje',BLUE)
            a.text(26,359,'Belirsiz talepler: ekip incelemesi',21,MUTED)
        else:
            a.text(26,105,'Yeni şirket kaydı',34,WHITE,True)
            a.text(26,170,'CRM kaydı oluşturuldu',26,VIOLET)
            a.rect((26,223,474,316),fill=(24,30,53),outline=RULE)
            a.text(44,241,'Takip görevi',27,WHITE,True)
            a.text(44,282,'Sorumlu: satış ekibi · Son tarih: yarın',20,MUTED)
            a.pill(26,345,'Takip görevi atandı',VIOLET)
    elif slug == 'musteri-destegi':
        if index == 0:
            a.text(26,105,'Yeni destek mesajı',34,WHITE,True)
            a.rect((26,173,474,291),fill=(20,33,49),outline=RULE)
            a.text(44,194,'“Siparişim ne zaman',28)
            a.text(44,231,'teslim edilecek?”',28)
            a.pill(26,337,'Konu: teslimat')
        elif index == 1:
            a.text(26,105,'Önce bilgi kaynağı.',33,WHITE,True)
            a.pill(26,174,'Kaynak: sipariş durumu',BLUE)
            a.text(26,231,'Durum: kargoya verildi',27)
            a.line([(26,282),(474,282)])
            a.text(26,307,'Yanıt taslağı hazırlanır.',27,BLUE)
            a.text(26,359,'Kaynak yoksa doğrudan ekibe',22,MUTED)
        else:
            a.text(26,105,'Yanıt hazır.',34,WHITE,True)
            a.text(26,174,'“Siparişiniz kargoya verildi.',26)
            a.text(26,218,'Durumunu takip bağlantısından',26)
            a.text(26,262,'görüntüleyebilirsiniz.”',26)
            a.pill(26,345,'Ekip onayıyla gönderildi',VIOLET)
    elif slug == 'e-ticaret':
        if index == 0:
            a.text(26,105,'Sipariş #ÖRNEK',34,WHITE,True)
            for y, label, value in [(173,'ÜRÜN','1 ürün'),(231,'ÖDEME','Onaylandı'),(289,'ADRES','Bina numarası eksik')]:
                a.text(26,y,label,18,MUTED)
                a.text(161,y-3,value,25,CORAL if y==289 else WHITE)
            a.pill(26,345,'Sipariş olayı alındı')
        elif index == 1:
            a.text(26,105,'Sorun erken ayrılır.',33,WHITE,True)
            for y, label in [(180,'Stok uygun'),(235,'Ödeme onaylı')]:
                a.check(26,y+4,BLUE)
                a.text(65,y,label,27)
            a.pill(26,294,'Adres: inceleme gerekli',CORAL)
            a.text(26,359,'Sipariş notu operasyona aktarılır.',22,MUTED)
        else:
            a.text(26,105,'Kontrol listesine alındı',32,WHITE,True)
            a.rect((26,170,474,269),fill=(30,25,41),outline=(85,54,68))
            a.text(44,187,'Adres düzeltme görevi',26,CORAL)
            a.text(44,230,'Sorumlu: operasyon ekibi',23,MUTED)
            a.text(26,297,'Müşteri bilgilendirmesi',26)
            a.pill(26,345,'Onaylı mesaj gönderildi',VIOLET)
    else:
        if index == 0:
            a.text(26,105,'Pazartesi · 09.00',34,WHITE,True)
            for y, label, n in [(173,'Satış','01'),(234,'Destek','02'),(295,'Sipariş','03')]:
                a.rect((26,y,474,y+46),fill=(19,32,49),outline=RULE,radius=5)
                a.text(42,y+8,n,22,CYAN)
                a.text(95,y+7,label,26)
            a.text(26,363,'Önceki haftanın kayıtları',22,MUTED)
        elif index == 1:
            a.text(26,105,'Ortak tanımlar.',34,WHITE,True)
            a.text(26,176,'Tek tabloda birleştirme',26)
            a.line([(26,222),(474,222)])
            a.check(26,250,BLUE)
            a.text(65,244,'Kurallı hesaplama',26)
            a.pill(26,300,'Eksik satır işaretlendi',CORAL)
            a.text(26,359,'Ajan: açıklama taslağı',23,MUTED)
        else:
            a.text(26,105,'Haftalık operasyon',32,WHITE,True)
            a.text(26,149,'Örnek veri görünümü',20,MUTED)
            a.line([(35,284),(460,284)])
            for x,label in [(47,'Satış'),(188,'Destek'),(329,'Sipariş')]:
                a.text(x,296,label,21,MUTED)
            a.pill(26,350,'Onaylı rapor paylaşıldı',VIOLET)
    return a.im


def base_scene(film, number):
    x = np.arange(W,dtype=np.float32)[None,:]/S
    y = np.arange(H,dtype=np.float32)[:,None]/S
    rgb = np.empty((H,W,3),dtype=np.float32)
    rgb[:] = BG
    glow = np.exp(-((x-1120)/850)**2-((y-620)/620)**2)
    rgb += glow[...,None]*np.array([5,10,24],dtype=np.float32)
    rng = np.random.default_rng(100+number)
    rgb += rng.uniform(-.45,.45,(H,W,1)).astype(np.float32)
    im = Image.fromarray(np.clip(np.rint(rgb),0,255).astype('uint8'))
    a = Art(1920,1080)
    a.im.alpha_composite(brand.mark_image(52*S),(104*S,65*S))
    a.text(171,73,'Orkeflow',36,WHITE,True)
    a.text(1808,82,f'ÇÖZÜM SENARYOSU  /  {number:02d}',22,MUTED,anchor='ra')
    a.line([(112,141),(1808,141)])
    a.text(112,185,film['title'],28,CYAN)
    a.text(109,236,film['headline'],65,WHITE,True)
    a.text(112,324,film['intro'],28,MUTED)
    for cx in [112,710,1308]:
        a.rect((cx,393,cx+499,802),fill=(10,17,31),outline=(24,35,51),radius=10)
    for start,end in [(612,710),(1210,1308)]:
        a.line([(start,598),(end,598)],RULE,2)
    a.line([(112,978),(1808,978)])
    a.text(112,1010,'ÖRNEK AKIŞ  ·  Temsili veriler',21,MUTED)
    a.text(1808,1010,'İnsan onayı, akışın bir parçası.',21,MUTED,anchor='ra')
    im.paste(a.im,(0,0),a.im)
    return im


def approval_sprite(film, approved=False):
    a = Art(1696,100)
    color = CYAN if approved else VIOLET
    a.rect((0,0,1695,99),fill=(18,23,41),outline=tuple(int(c*.38) for c in color))
    a.pill(22,20,'ONAYLANDI' if approved else 'EKİP ONAYI',color)
    for i, line in enumerate(wrap(film['result'] if approved else film['approval'],87)):
        a.text(244,21+31*i,line,25,WHITE)
    if approved:
        a.check(1635,40,CYAN)
    return a.im


def caption_sprite(value):
    a = Art(1696,50)
    a.text(848,8,value,25,MUTED,anchor='mt')
    return a.im


def make_assets(film, number):
    return dict(base=base_scene(film,number), cards=[card(film,i) for i in range(3)],
                approval=[approval_sprite(film),approval_sprite(film,True)],
                captions=[caption_sprite(s) for s in ['01  Talep veya veri akışa alınır.',
                          '02  Kurallar ve kaynaklar kontrol edilir.',
                          '03  Gerekli adım ekip onayına sunulur.',
                          '04  Onaydan sonra aksiyon alınır.']])


def render_frame(t, film, assets):
    t %= SECONDS
    im = assets['base'].copy()
    # The final 0.7 seconds return smoothly to the exact opening artwork.
    exit_alpha = 1-smooth((t-11.3)/.7)
    reveals = [smooth((t-.15)/.65),smooth((t-2.6)/.65),smooth((t-8.6)/.65)]
    for i, x in enumerate([112,710,1308]):
        v = reveals[i]*exit_alpha
        paste(im,assets['cards'][i],x,393+14*(1-reveals[i]),v)
    approve_in = smooth((t-5.8)/.55)*exit_alpha
    approved = smooth((t-8.1)/.4)
    paste(im,assets['approval'][0],112,834,approve_in)
    paste(im,assets['approval'][1],112,834,approve_in*approved)
    # Input travel precedes evaluation. Output travel is gated by team approval.
    for begin,end,start,duration,color in [(612,710,.8,1.8,CYAN),(1210,1308,8.5,1.2,VIOLET)]:
        if start <= t < start+duration:
            phase = smooth((t-start)/duration)
            a = Art(102,30)
            px = 4+94*phase
            a.line([(max(1,px-30),15),(px,15)],color,2)
            a.dot(px,15,4,color)
            paste(im,a.im,begin-2,583,exit_alpha)
    # Local motion: a travelling scan through the processing card.
    if 3.1 < t < 5.7:
        phase = (t-3.1)/2.6
        a = Art(448,7)
        a.line([(0,3),(448,3)],(*BLUE,130),1)
        paste(im,a.im,736,510+238*phase,math.sin(math.pi*phase)*exit_alpha)
    if film['slug'] == 'operasyon-ve-raporlama' and t > 8.6:
        a = Art(450,110)
        growth = smooth((t-8.9)/1.0)
        for x,height in [(20,64),(161,84),(302,49)]:
            if growth > .001:
                a.rect((x,109-height*growth,x+76,109),fill=VIOLET,radius=4)
        paste(im,a.im,1334,568,reveals[2]*exit_alpha)
    # A calm moving ring indicates review while the human approval gate is open.
    if 6.1 < t < 8.1:
        a = Art(36,36)
        angle = (t-6.1)*180
        a.d.arc((4*S,4*S,32*S,32*S),angle,angle+245,fill=VIOLET,width=3*S)
        paste(im,a.im,1739,866,exit_alpha)
    # Phase labels crossfade; there is no claim of real execution or measured ROI.
    for i,start in enumerate([0,2.6,5.8,8.6]):
        end = [2.6,5.8,8.6,12][i]
        alpha = smooth((t-start)/.3)*(1-smooth((t-end+.3)/.3))*exit_alpha
        paste(im,assets['captions'][i],112,940,alpha)
    return im


def encode(film, assets):
    master = OUT / f"{film['slug']}-4k-60fps.mp4"
    web = WEB / f"{film['slug']}-1080p.mp4"
    command = [FFMPEG,'-v','error','-y','-f','rawvideo','-vcodec','rawvideo',
               '-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
               '-an','-c:v','libx264','-preset','medium','-tune','animation','-crf','17',
               '-threads','6','-pix_fmt','yuv420p','-vf','scale=in_color_matrix=bt709:out_color_matrix=bt709:out_range=tv',
               '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
               '-color_range','tv','-movflags','+faststart',str(master)]
    begin = time.monotonic()
    proc = subprocess.Popen(command,stdin=subprocess.PIPE)
    try:
        for frame in range(FPS*SECONDS):
            proc.stdin.write(render_frame(frame/FPS,film,assets).tobytes())
            if frame % 120 == 0:
                print(f"{film['slug']}: {frame}/{FPS*SECONDS} frames ({time.monotonic()-begin:.0f}s)",flush=True)
    finally:
        proc.stdin.close()
    if proc.wait():
        raise RuntimeError('Master encoder failed')
    subprocess.run([FFMPEG,'-v','error','-y','-i',str(master),'-an','-vf',
                    'scale=1920:1080:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt709:out_range=tv',
                    '-c:v','libx264','-preset','medium','-tune','animation','-crf','18','-threads','6',
                    '-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709',
                    '-colorspace','bt709','-color_range','tv','-movflags','+faststart',str(web)],check=True)
    print(f"{film['slug']}: master + web complete ({time.monotonic()-begin:.0f}s)",flush=True)


def validate(path, width, height):
    # Full decode verifies frames, duration and codec, rather than only headers.
    check = subprocess.run([FFMPEG,'-hide_banner','-i',str(path),'-progress','pipe:1',
                            '-f','null','-'],capture_output=True,text=True,encoding='utf-8',errors='replace')
    if check.returncode:
        raise RuntimeError(check.stderr)
    assert f'{width}x{height}' in check.stderr
    assert '60 fps' in check.stderr and '00:00:12.00' in check.stderr
    assert 'h264' in check.stderr and 'yuv420p' in check.stderr
    frames = re.findall(r'^frame=(\d+)$',check.stdout,re.M)
    assert frames and int(frames[-1]) == FPS*SECONDS,frames
    assert 'Audio:' not in check.stderr
    raw = path.read_bytes()
    assert raw.find(b'moov') < raw.find(b'mdat')
    return dict(path=str(path.relative_to(ROOT)),width=width,height=height,fps=FPS,
                duration=SECONDS,frames=int(frames[-1]),bytes=len(raw),codec='h264',
                pixel_format='yuv420p',audio=False,faststart=True,full_decode=True,
                sha256=hashlib.sha256(raw).hexdigest())


def gallery():
    cards = []
    for film in FILMS:
        slug = film['slug']
        cards.append(f'''<article><p class="eyebrow">ÖRNEK ÇÖZÜM SENARYOSU</p>
<h2>{html.escape(film['title'])}</h2><p>{html.escape(film['intro'])}</p>
<video controls muted playsinline preload="none" poster="{slug}-poster.jpg" width="1920" height="1080" aria-describedby="{slug}-description">
<source src="{slug}-1080p.mp4" type="video/mp4"><track kind="descriptions" src="{slug}.vtt" srclang="tr" label="Türkçe sahne açıklaması">
Tarayıcınız video oynatmayı desteklemiyor.</video>
<p id="{slug}-description" class="description">{html.escape(film['detail'])}</p>
<a href="{slug}-1080p.mp4" download>1080p videoyu indir ↗</a>
<span class="spec">12 saniye · 60 fps · Sessiz</span></article>''')
        (WEB/f'{slug}.vtt').write_text('WEBVTT\n\n00:00.000 --> 00:12.000\n'+film['detail']+'\n',encoding='utf-8')
    (WEB/'index.html').write_text('''<!doctype html><html lang="tr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Orkeflow | Çözüm senaryosu filmleri</title>
<style>*{box-sizing:border-box}body{margin:0;background:#070c18;color:#f1f7ff;font:17px/1.6 'Segoe UI',sans-serif}
main{max-width:1440px;margin:auto;padding:64px 32px}header{border-bottom:1px solid #253247;padding-bottom:38px;margin-bottom:44px}
h1{font-size:clamp(36px,5vw,66px);font-weight:500;line-height:1.1;margin:18px 0}h2{font-size:30px;font-weight:500;margin:8px 0}
p{color:#91a2b9;max-width:80ch}.eyebrow{color:#4ff0db;font-size:13px;letter-spacing:.12em}.grid{display:grid;grid-template-columns:1fr 1fr;gap:48px 32px}
article{min-width:0}video{display:block;width:100%;height:auto;border:1px solid #253247;border-radius:8px;background:#0b1222;margin:20px 0}
a{color:#4ff0db;display:inline-block;padding:8px 0;text-underline-offset:5px}.description{font-size:15px}.spec{display:block;color:#91a2b9;font-size:14px;margin-top:8px}
@media(max-width:820px){.grid{grid-template-columns:1fr}main{padding:36px 20px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto}}</style>
<main><header><p class="eyebrow">ORKEFLOW / SENARYO FİLMLERİ</p><h1>İşin nasıl aktığını görün.</h1>
<p>Dört farklı senaryo, dört özgün hareketli anlatım. Her film, gerekli ekip onayını aksiyondan önce gösterir. Veriler ve ekranlar temsilidir.</p></header>
<div class="grid">'''+''.join(cards)+'''</div></main></html>''',encoding='utf-8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--stills',action='store_true')
    parser.add_argument('--slug',choices=[f['slug'] for f in FILMS])
    parser.add_argument('--skip-existing',action='store_true')
    args = parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    WEB.mkdir(parents=True,exist_ok=True)
    reports=[]
    for number,film in enumerate(FILMS,1):
        if args.slug and film['slug'] != args.slug:
            continue
        assets = make_assets(film,number)
        for t in [1,4,7,10]:
            render_frame(t,film,assets).resize((1920,1080),Image.Resampling.LANCZOS).save(OUT/f"{film['slug']}-{t}s.jpg",quality=95)
        poster = render_frame(10.5,film,assets)
        poster.save(OUT/f"{film['slug']}-poster-4k.jpg",quality=95)
        poster.resize((1920,1080),Image.Resampling.LANCZOS).save(WEB/f"{film['slug']}-poster.jpg",quality=92)
        assert render_frame(0,film,assets).tobytes() == render_frame(12,film,assets).tobytes()
        print(f"{film['slug']}: artwork and loop validated",flush=True)
        if args.stills:
            continue
        master=OUT/f"{film['slug']}-4k-60fps.mp4"
        web=WEB/f"{film['slug']}-1080p.mp4"
        if not (args.skip_existing and master.exists() and web.exists()):
            encode(film,assets)
        checks=[validate(master,W,H),validate(web,1920,1080)]
        reports.append(dict(slug=film['slug'],files=checks,loop_artwork_matches=True,
                            generation='Original Python/Pillow motion graphics, encoded with FFmpeg. No generative video model.'))
        (OUT/f"{film['slug']}-validation.json").write_text(json.dumps(reports[-1],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    gallery()
    if reports:
        (OUT/'validation.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    main()

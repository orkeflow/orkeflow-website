"""Build Orkeflow's vector identity and native 4K/60 hero film plus web copy.

Run: .venv/Scripts/python.exe scripts/build_brand.py
No external services or image generation keys are required.
"""
from pathlib import Path
import json
import math
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output"
OUT.mkdir(exist_ok=True)
FONT_PATH = Path("C:/Windows/Fonts/bahnschrift.ttf")
if not FONT_PATH.exists():
    raise SystemExit("Set FONT_PATH to the locally installed Bahnschrift font.")
BG = (7, 12, 24)
CYAN = (79, 240, 219)
BLUE = (79, 140, 255)
VIOLET = (160, 120, 255)
WHITE = (241, 247, 255)
MUTED = (145, 162, 185)
W, H, FPS, DURATION = 1920, 1080, 24, 12


def font(size, bold=False):
    f = ImageFont.truetype(str(FONT_PATH), size)
    if bold:
        # Bahnschrift is a variable font. Set weight, retaining default width.
        axes = f.get_variation_axes()
        f.set_variation_by_axes([600 if a['name'] == b'Weight' else a['default'] for a in axes])
    return f


def bezier(p0, p1, p2, p3, n=80):
    t = np.linspace(0, 1, n)[:, None]
    return (1-t)**3*p0 + 3*(1-t)**2*t*p1 + 3*(1-t)*t*t*p2 + t**3*p3


def curve(*points, n=80):
    return bezier(*(np.array(p, dtype=float) for p in points), n=n)


MARK_CURVES = [
    [(206, 76), (187, 47), (158, 32), (126, 32)],
    [(126, 32), (73, 32), (32, 74), (32, 128)],
    [(32, 128), (32, 181), (74, 224), (128, 224)],
    [(128, 224), (181, 224), (224, 182), (224, 128)],
]
MARK_POINTS = np.vstack([curve(*c)[:-1] for c in MARK_CURVES] + [np.array([(224, 128)])])
MARK_PATH = "M206 76C187 47 158 32 126 32C73 32 32 74 32 128C32 181 74 224 128 224C181 224 224 182 224 128"
GRADIENT = '<linearGradient id="flow" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4FF0DB"/><stop offset=".5" stop-color="#4F8CFF"/><stop offset="1" stop-color="#A078FF"/></linearGradient>'


def mark_svg(color=None, eyes=None):
    c = color or "url(#flow)"
    eye = eyes or color or "#A9FFF3"
    return f'<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="{MARK_PATH}" stroke="{c}" stroke-width="24"/><path d="M107 119V135M149 119V135" stroke="{eye}" stroke-width="12"/></g>'


def outlined_wordmark(fill):
    ft = TTFont(str(FONT_PATH))
    if 'fvar' in ft:
        ft = instantiateVariableFont(ft, {'wght': 600}, inplace=False)
    glyphs, cmap, units = ft.getGlyphSet(), ft.getBestCmap(), ft['head'].unitsPerEm
    scale, x = 128/units, 300
    result = []
    for char in "Orkeflow":
        name = cmap[ord(char)]
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, 172)))
        result.append(f'<path d="{pen.getCommands()}"/>')
        x += ft['hmtx'][name][0]*scale + 0.5
    ft.close()
    return f'<g fill="{fill}">' + ''.join(result) + '</g>', math.ceil(x + 32)


def write_svg(filename, title, content, width=256, background=None):
    bg = f'<rect width="100%" height="100%" fill="{background}"/>' if background else ''
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 256" role="img" aria-labelledby="title"><title id="title">{title}</title><defs>{GRADIENT}</defs>{bg}{content}</svg>\n'
    (OUT / filename).write_text(svg, encoding='utf-8')


def mark_image(size=512, monochrome=None, eyes=None):
    # Four-times supersampling preserves curved edges in the PNG exports.
    ss = 4
    side = size*ss
    scale = side/256
    mask = Image.new('L', (side, side))
    d = ImageDraw.Draw(mask)
    points = MARK_POINTS*scale
    width = round(24*scale)
    radius = width/2
    # Fill a continuous ribbon. Raster line joins at dense curve samples can
    # create hairline cracks; normals give one clean silhouette instead.
    tangents = np.gradient(points, axis=0)
    normals = np.column_stack((-tangents[:,1], tangents[:,0]))
    normals /= np.linalg.norm(normals, axis=1)[:,None]
    ribbon = np.vstack((points+radius*normals, (points-radius*normals)[::-1]))
    d.polygon([tuple(p) for p in ribbon], fill=255)
    for x, y in [points[0], points[-1]]:
        d.ellipse((x-radius, y-radius, x+radius, y+radius), fill=255)
    yy, xx = np.mgrid[:side, :side]
    t = np.clip((xx+yy)/(side*2), 0, 1)
    colors = np.array([CYAN, BLUE, VIOLET], dtype=float)
    index = np.minimum((t*2).astype(int), 1)
    frac = (t*2-index)[..., None]
    rgb = colors[index]*(1-frac)+colors[index+1]*frac
    if monochrome:
        rgb[:] = monochrome
    im = Image.fromarray(rgb.astype('uint8')).convert('RGBA')
    im.putalpha(mask)
    ed = ImageDraw.Draw(im)
    for x in [107, 149]:
        ed.rounded_rectangle((scale*(x-6), scale*113, scale*(x+6), scale*141), radius=6*scale, fill=eyes or monochrome or (169, 255, 243))
    return im.resize((size, size), Image.Resampling.LANCZOS)


def export_logos():
    word_light, vw = outlined_wordmark('#F1F7FF')
    word_dark, _ = outlined_wordmark('#070C18')
    write_svg('orkeflow-mark.svg', 'Orkeflow akış ve yapay zekâ amblemi', mark_svg())
    write_svg('orkeflow-logo-dark.svg', 'Orkeflow; koyu zeminde kullanım', mark_svg()+word_light, vw)
    write_svg('orkeflow-logo-light.svg', 'Orkeflow; açık zeminde kullanım', mark_svg(eyes='#070C18')+word_dark, vw)
    write_svg('orkeflow-logo-white.svg', 'Orkeflow tek renk beyaz logo', mark_svg('#FFFFFF')+word_light.replace('#F1F7FF', '#FFFFFF'), vw)
    write_svg('orkeflow-logo-black.svg', 'Orkeflow tek renk siyah logo', mark_svg('#070C18')+word_dark, vw)
    write_svg('favicon.svg', 'Orkeflow', mark_svg(), background='#070C18')
    mark_image(1024).save(OUT/'orkeflow-mark.png')
    for name, text_color, eye, background in [
        ('orkeflow-logo-transparent.png', WHITE, None, None),
        ('orkeflow-logo-dark.png', WHITE, None, BG),
        ('orkeflow-logo-light.png', BG, BG, (244, 248, 255)),
    ]:
        canvas = Image.new('RGBA', (vw*2, 512), background or (0, 0, 0, 0))
        canvas.alpha_composite(mark_image(512, eyes=eye), (0, 0))
        ImageDraw.Draw(canvas).text((600, 344), 'Orkeflow', font=font(256, True), fill=text_color, anchor='ls', stroke_width=0)
        canvas.save(OUT/name)
    mark_image(256).save(OUT/'favicon.png')
    return vw


def text(draw, xy, value, size, color=WHITE, bold=False, anchor=None):
    draw.text(xy, value, font=font(size, bold), fill=color, anchor=anchor)


def background():
    y, x = np.mgrid[:H, :W]
    rgb = np.zeros((H, W, 3), dtype=float) + BG
    for cx, cy, rx, ry, color, strength in [
        (1360, 530, 500, 440, BLUE, .09),
        (1540, 640, 380, 430, VIOLET, .055),
        (1050, 330, 480, 330, CYAN, .025),
    ]:
        alpha = np.exp(-((x-cx)/rx)**2 - ((y-cy)/ry)**2)[..., None]*strength
        rgb += alpha*np.array(color)
    im = Image.fromarray(np.clip(rgb, 0, 255).astype('uint8')).convert('RGBA')
    d = ImageDraw.Draw(im)
    # Precision dot grid remains restrained and only occupies the flow field.
    for px in range(835, 1900, 36):
        for py in range(125, 1000, 36):
            d.ellipse((px, py, px+1, py+1), fill=(29, 42, 62))
    d.line((128, 930, 1792, 930), fill=(31, 43, 63), width=1)
    im.alpha_composite(mark_image(68), (119, 104))
    text(d, (203, 118), 'Orkeflow', 40, bold=True)
    text(d, (130, 289), 'İş süreçleri,', 84, bold=True)
    text(d, (130, 389), 'akıllı akışlara', 84, bold=True)
    text(d, (130, 489), 'dönüşür.', 84, bold=True)
    text(d, (133, 640), 'Yapay zekâ ajanları ve otomasyon', 38, MUTED)
    text(d, (133, 698), 'Süreçlerinizi birbirine bağlayan zekâ.', 34, MUTED)
    text(d, (130, 960), 'Daha az tekrar. Daha fazla akış.', 30, MUTED)
    text(d, (1790, 960), 'Orkeflow', 30, MUTED, anchor='ra')
    return im


PATHS = [
    (curve((924, 290), (1100, 290), (1080, 484), (1240, 484), n=240), CYAN, 3, 0.0),
    (curve((922, 550), (1040, 550), (1100, 550), (1240, 550), n=240), BLUE, 4, .37),
    (curve((935, 802), (1120, 802), (1060, 618), (1240, 618), n=240), VIOLET, 6, .67),
    (curve((1496, 484), (1630, 484), (1620, 290), (1774, 290), n=240), CYAN, 3, .5),
    (curve((1496, 550), (1600, 550), (1700, 550), (1790, 550), n=240), BLUE, 4, .87),
    (curve((1496, 618), (1640, 618), (1620, 802), (1770, 802), n=240), VIOLET, 6, .17),
]


def point_at(points, fraction):
    # Arc-length reparameterization keeps data packets moving at constant speed.
    dist = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    target = fraction*dist[-1]
    return np.array([np.interp(target, dist, points[:, axis]) for axis in [0, 1]])


def film_base():
    im = background()
    d = ImageDraw.Draw(im)
    for points, color, _, _ in PATHS:
        d.line([tuple(p) for p in points], fill=tuple(int(c*.23) for c in color), width=2, joint='curve')
    labels = [(924,290,'Veri'), (922,550,'İşlemler'), (935,802,'Talepler'), (1774,290,'Analiz'), (1790,550,'Aksiyon'), (1770,802,'Sonuç')]
    for x, y, label in labels:
        d.ellipse((x-8,y-8,x+8,y+8), fill=BG, outline=(98,120,150), width=2)
        text(d, (x, y+30), label, 32, (196, 208, 224), anchor='mt')
    # One agent orchestrates the connected streams; no unrelated robot graphic.
    core = mark_image(268)
    glow = Image.new('RGBA', im.size)
    glow.alpha_composite(core, (1234,416))
    im = Image.alpha_composite(im, glow.filter(ImageFilter.GaussianBlur(28)))
    im.alpha_composite(core, (1234,416))
    text(ImageDraw.Draw(im), (1368,726), 'Yapay zekâ ajanı', 36, WHITE, bold=True, anchor='mt')
    text(ImageDraw.Draw(im), (1368,776), 'Bağla · işle · harekete geçir', 28, MUTED, anchor='mt')
    return im


def render_frame(t, base):
    t = t % DURATION
    overlay = Image.new('RGBA', (W,H))
    glow = Image.new('RGBA', (W//4,H//4))
    d, g = ImageDraw.Draw(overlay), ImageDraw.Draw(glow)
    for points, color, period, offset in PATHS:
        phase = (t/period+offset) % 1
        # A finite bright pulse, followed by a restrained tail of processed data.
        for j in range(18):
            f = phase-j*.007
            if f < 0:
                continue
            p = point_at(points, f)
            opacity = round(225*(1-j/18)**1.6)
            r = 3.8 if j == 0 else 2.1
            d.ellipse((p[0]-r,p[1]-r,p[0]+r,p[1]+r), fill=(*color, opacity))
        p = point_at(points, phase)
        g.ellipse((p[0]/4-4,p[1]/4-4,p[0]/4+4,p[1]/4+4), fill=(*color, 135))
    # One breathing processor light, synchronized with the entire 12-second loop.
    pulse = .5+.5*math.sin(2*math.pi*t/3)
    r = 8+2*pulse
    d.ellipse((1368-r,697-r,1368+r,697+r), fill=(*CYAN, int(100+90*pulse)))
    g.ellipse((340,172,344,176), fill=(*CYAN, round(130*pulse)))
    glow = glow.filter(ImageFilter.GaussianBlur(4)).resize((W,H), Image.Resampling.BILINEAR)
    im = Image.alpha_composite(base, glow)
    return Image.alpha_composite(im, overlay).convert('RGB')


def export_video_legacy():
    """Original 1080p/24 renderer, retained for comparison only."""
    base = film_base()
    render_frame(1.5, base).save(OUT/'orkeflow-hero-poster.jpg', quality=95)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    command = [ffmpeg, '-y', '-loglevel','error', '-f','rawvideo','-vcodec','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}', '-r',str(FPS), '-i','-', '-an', '-c:v','libx264', '-preset','slow', '-tune','animation', '-crf','14', '-pix_fmt','yuv420p', '-movflags','+faststart', '-metadata','title=Orkeflow — Akıllı akış', str(OUT/'orkeflow-hero-1080p.mp4')]
    process = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    for i in range(FPS*DURATION):
        frame = render_frame(i/FPS, base)
        process.stdin.write(frame.tobytes())
        if i % (FPS*3) == 0:
            print(f'Video: {i//FPS}/{DURATION} seconds', flush=True)
    process.stdin.close()
    stderr = process.stderr.read().decode('utf-8', errors='replace')
    if process.wait() != 0:
        raise RuntimeError(stderr)
    # Extract actual encoded frames for visual verification.
    for timestamp in [0, 4, 8]:
        subprocess.run([ffmpeg, '-v','error','-y','-ss',str(timestamp),'-i',str(OUT/'orkeflow-hero-1080p.mp4'),'-frames:v','1',str(OUT/f'verify-{timestamp}s.jpg')], check=True)
    info = subprocess.run([ffmpeg,'-hide_banner','-i',str(OUT/'orkeflow-hero-1080p.mp4')], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    (OUT/'video-metadata.txt').write_text(info, encoding='utf-8')
    seam = np.abs(np.array(render_frame(0,base)).astype(float)-np.array(render_frame(DURATION,base)).astype(float)).max()
    assert seam == 0, f'Loop boundary mismatch: {seam}'
    print('Verified: first frame equals frame at 12 seconds. Seamless loop.', flush=True)


def export_video():
    from render_video_hq import main
    main()


if __name__ == '__main__':
    export_logos()
    print('SVG and PNG exports complete.', flush=True)
    export_video()
    print('Saved to', OUT, flush=True)

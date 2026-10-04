"""Re-render the existing Orkeflow scene at native 4K/60, then make a web copy.

Run from the project root:
  brand/.venv/Scripts/python.exe brand/scripts/render_video_hq.py

This renders vector geometry and text again. It does not enlarge old frames or
interpolate the 24 fps video. The website's original filenames are retained.
"""
from functools import lru_cache
from pathlib import Path
import hashlib
import json
import math
import shutil
import subprocess
import time

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import build_brand as source

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output'
W, H, SCALE, ART_SCALE = 3840, 2160, 2, 4
FPS, SECONDS = 60, 12
MASTER = OUT / 'orkeflow-hero-4k-60fps.mp4'
WEB = OUT / 'orkeflow-hero-1080p.mp4'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


@lru_cache(maxsize=32)
def face(size, bold=False):
    return source.font(size, bold)


def write_text(draw, xy, value, size, color=source.WHITE, bold=False, anchor=None):
    draw.text(tuple(v*ART_SCALE for v in xy), value,
              font=face(size*ART_SCALE, bold), fill=color, anchor=anchor)


def ellipse(draw, bounds, **kwargs):
    if 'width' in kwargs:
        kwargs['width'] *= ART_SCALE
    draw.ellipse(tuple(v*ART_SCALE for v in bounds), **kwargs)


def mark(side):
    """Rasterize the original vector silhouette at the artwork resolution."""
    factor = side / 256
    points = source.MARK_POINTS*factor
    tangents = np.gradient(points, axis=0)
    normals = np.column_stack((-tangents[:,1], tangents[:,0]))
    normals /= np.linalg.norm(normals, axis=1)[:,None]
    ribbon = np.vstack((points+12*factor*normals,
                        (points-12*factor*normals)[::-1]))
    mask = Image.new('L', (side,side))
    d = ImageDraw.Draw(mask)
    d.polygon([tuple(p) for p in ribbon], fill=255)
    for x,y in [points[0],points[-1]]:
        r = 12*factor
        d.ellipse((x-r,y-r,x+r,y+r), fill=255)
    axis = np.arange(side, dtype=np.float32)
    t = (axis[:,None]+axis[None,:])/(2*side)
    colors = np.array([source.CYAN,source.BLUE,source.VIOLET], dtype=np.float32)
    index = np.minimum((2*t).astype(np.uint8),1)
    frac = (2*t-index)[...,None]
    rgb = colors[index]*(1-frac)+colors[index+1]*frac
    im = Image.fromarray(rgb.astype(np.uint8)).convert('RGBA')
    im.putalpha(mask)
    eyes = ImageDraw.Draw(im)
    for x in [107,149]:
        eyes.rounded_rectangle(tuple(factor*v for v in (x-6,113,x+6,141)),
                               radius=6*factor, fill=(169,255,243))
    return im


def make_base():
    # Render fine lines and type at 8K and reduce once to native 4K. This
    # supersampling removes the stair-step edges in the original raster scene.
    art = Image.new('RGBA', (1920*ART_SCALE,1080*ART_SCALE))
    d = ImageDraw.Draw(art)
    for x in range(835,1900,36):
        for y in range(125,1000,36):
            ellipse(d,(x,y,x+1,y+1),fill=(29,42,62))
    d.line(tuple(v*ART_SCALE for v in (128,930,1792,930)),
           fill=(31,43,63), width=ART_SCALE)
    art.alpha_composite(mark(68*ART_SCALE),(119*ART_SCALE,104*ART_SCALE))
    write_text(d,(203,118),'Orkeflow',40,bold=True)
    for y,line in [(289,'İş süreçleri,'),(389,'akıllı akışlara'),(489,'dönüşür.')]:
        write_text(d,(130,y),line,84,bold=True)
    write_text(d,(133,640),'Yapay zekâ ajanları ve otomasyon',38,source.MUTED)
    write_text(d,(133,698),'Süreçlerinizi birbirine bağlayan zekâ.',34,source.MUTED)
    write_text(d,(130,960),'Daha az tekrar. Daha fazla akış.',30,source.MUTED)
    write_text(d,(1790,960),'Orkeflow',30,source.MUTED,anchor='ra')
    for points,color,_,_ in source.PATHS:
        # A continuous filled strip avoids raster line-join hairline cracks.
        points = points*ART_SCALE
        tangents = np.gradient(points,axis=0)
        normals = np.column_stack((-tangents[:,1],tangents[:,0]))
        normals /= np.linalg.norm(normals,axis=1)[:,None]
        ribbon = np.vstack((points+ART_SCALE*normals,
                            (points-ART_SCALE*normals)[::-1]))
        d.polygon([tuple(p) for p in ribbon],fill=tuple(int(c*.23) for c in color))
    labels = [(924,290,'Veri'),(922,550,'İşlemler'),(935,802,'Talepler'),
              (1774,290,'Analiz'),(1790,550,'Aksiyon'),(1770,802,'Sonuç')]
    for x,y,label in labels:
        ellipse(d,(x-8,y-8,x+8,y+8),fill=source.BG,outline=(98,120,150),width=2)
        write_text(d,(x,y+30),label,32,(196,208,224),anchor='mt')
    core = mark(268*ART_SCALE)
    # Keep the original gentle core light, blurred in a padded local region.
    pad = 100*ART_SCALE
    light = Image.new('RGBA',(core.width+2*pad,core.height+2*pad))
    light.alpha_composite(core,(pad,pad))
    light = light.filter(ImageFilter.GaussianBlur(28*ART_SCALE))
    art.alpha_composite(light,((1234-100)*ART_SCALE,(416-100)*ART_SCALE))
    art.alpha_composite(core,(1234*ART_SCALE,416*ART_SCALE))
    write_text(d,(1368,726),'Yapay zekâ ajanı',36,bold=True,anchor='mt')
    write_text(d,(1368,776),'Bağla · işle · harekete geçir',28,source.MUTED,anchor='mt')
    art = art.resize((W,H),Image.Resampling.LANCZOS)
    # Float32 and broadcast axes avoid a large 8K floating-point background.
    x = np.arange(W,dtype=np.float32)[None,:]/SCALE
    y = np.arange(H,dtype=np.float32)[:,None]/SCALE
    rgb = np.empty((H,W,3),dtype=np.float32)
    rgb[:] = source.BG
    for cx,cy,rx,ry,color,strength in [
        (1360,530,500,440,source.BLUE,.09),
        (1540,640,380,430,source.VIOLET,.055),
        (1050,330,480,330,source.CYAN,.025),
    ]:
        a = np.exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)*strength
        rgb += a[...,None]*np.array(color,dtype=np.float32)
    # Fixed sub-code-value dithering softens banding without animated noise.
    rng = np.random.default_rng(20261004)
    rgb += rng.uniform(-.45,.45,(H,W,1)).astype(np.float32)
    bg = Image.fromarray(np.clip(np.rint(rgb),0,255).astype(np.uint8)).convert('RGBA')
    return Image.alpha_composite(bg,art).convert('RGB')


ROUTES = []
for points,color,period,offset in source.PATHS:
    distance = np.r_[0,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]
    ROUTES.append((points,distance/distance[-1],color,period,offset))


def positions(points,lengths,fractions):
    return np.column_stack([np.interp(fractions,lengths,points[:,i]) for i in range(2)])


@lru_cache(maxsize=3)
def packet_glow(color):
    side = 48*SCALE
    axis = np.arange(side,dtype=np.float32)-(side-1)/2
    alpha = 75*np.exp(-(axis[:,None]**2+axis[None,:]**2)/(2*(6*SCALE)**2))
    im = Image.new('RGBA',(side,side),(*color,0))
    im.putalpha(Image.fromarray(alpha.astype(np.uint8)))
    return im


def paste_center(im,sprite,xy):
    origin = (round(xy[0]*SCALE-sprite.width/2),round(xy[1]*SCALE-sprite.height/2))
    im.paste(sprite,origin,sprite)


def render_frame(t,base):
    t %= SECONDS
    im = base.copy()
    for points,lengths,color,period,offset in ROUTES:
        phase = (t/period+offset)%1
        fractions = phase-np.linspace(0,.119,40)
        valid = fractions >= 0
        pts = positions(points,lengths,fractions[valid])
        low = np.floor(pts.min(axis=0)-6)
        high = np.ceil(pts.max(axis=0)+6)
        size = ((high-low)*ART_SCALE).astype(int)
        trail = Image.new('RGBA',tuple(size))
        d = ImageDraw.Draw(trail)
        # Draw the tail first and head last so faded points never erase it.
        for j in range(len(pts)-1,-1,-1):
            p = (pts[j]-low)*ART_SCALE
            r = (3.8 if j==0 else 2.1)*ART_SCALE
            opacity = round(225*(1-j/40)**1.6)
            d.ellipse((p[0]-r,p[1]-r,p[0]+r,p[1]+r),fill=(*color,opacity))
        trail = trail.resize(tuple((size//2).tolist()),Image.Resampling.LANCZOS)
        paste_center(im,packet_glow(color),pts[0])
        im.paste(trail,tuple((low*SCALE).astype(int)),trail)
    pulse = .5+.5*math.sin(2*math.pi*t/3)
    r = 8+2*pulse
    side = 28*ART_SCALE
    light = Image.new('RGBA',(side,side))
    d = ImageDraw.Draw(light)
    c = side/2
    d.ellipse((c-r*ART_SCALE,c-r*ART_SCALE,c+r*ART_SCALE,c+r*ART_SCALE),
              fill=(*source.CYAN,round(100+90*pulse)))
    paste_center(im,packet_glow(source.CYAN),(1368,697))
    paste_center(im,light.resize((28*SCALE,28*SCALE),Image.Resampling.LANCZOS),(1368,697))
    return im


def transcode_web():
    subprocess.run([
        FFMPEG,'-v','error','-y','-i',str(MASTER),
        '-vf','scale=1920:1080:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt709:out_range=tv','-an','-c:v','libx264',
        '-preset','slow','-tune','animation','-crf','16','-pix_fmt','yuv420p',
        '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
        '-movflags','+faststart',str(WEB),
    ],check=True)


def validate_video(path,width,height):
    check = subprocess.run([
        FFMPEG,'-hide_banner','-i',str(path),'-progress','pipe:1','-f','null','-',
    ],capture_output=True,text=True,encoding='utf-8',errors='replace')
    if check.returncode:
        raise RuntimeError(check.stderr)
    assert f'{width}x{height}' in check.stderr
    assert '60 fps' in check.stderr and '00:00:12.00' in check.stderr
    assert 'h264' in check.stderr and 'yuv420p' in check.stderr
    assert 'frame=720' in check.stdout
    data = path.read_bytes()
    assert 0 <= data.find(b'moov') < data.find(b'mdat')
    return {'path':path.name,'width':width,'height':height,'fps':FPS,
            'seconds':SECONDS,'frames':720,'bytes':len(data),'faststart':True,
            'sha256':hashlib.sha256(data).hexdigest(),'full_decode':'passed'}


def main():
    OUT.mkdir(exist_ok=True)
    backup = OUT/'previous'
    backup.mkdir(exist_ok=True)
    for filename in ['orkeflow-hero-1080p.mp4','orkeflow-hero-poster.jpg']:
        existing = OUT/filename
        saved = backup/filename
        if existing.exists() and not saved.exists():
            shutil.copy2(existing,saved)
    print('Rendering static typography and geometry at 8K, sampling to 4K.',flush=True)
    base = make_base()
    first = render_frame(0,base)
    assert first.tobytes()==render_frame(SECONDS,base).tobytes()
    poster = render_frame(1.5,base)
    poster.save(OUT/'orkeflow-hero-poster-4k.jpg',quality=97,subsampling=0)
    poster.resize((1920,1080),Image.Resampling.LANCZOS).save(
        OUT/'orkeflow-hero-poster.jpg',quality=96,subsampling=0)
    # Keep a lossless reference for actual encoded-frame fidelity checks.
    render_frame(4,base).save(OUT/'verify-hq-reference-4s.png')
    command = [FFMPEG,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24',
               '-s',f'{W}x{H}','-r',str(FPS),'-i','-',
               '-vf','scale=out_color_matrix=bt709:out_range=tv','-an','-c:v','libx264',
               '-preset','medium','-tune','animation','-crf','14','-pix_fmt','yuv420p',
               '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
               '-movflags','+faststart','-metadata','title=Orkeflow - Akilli akis 4K60',
               str(MASTER)]
    start = time.monotonic()
    process = subprocess.Popen(command,stdin=subprocess.PIPE,
                               stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    try:
        for i in range(FPS*SECONDS):
            process.stdin.write(render_frame(i/FPS,base).tobytes())
            if i%(FPS*2)==0:
                print(f'4K60: {i//FPS}/{SECONDS}s; elapsed {time.monotonic()-start:.0f}s',flush=True)
    except BaseException:
        process.kill()
        process.wait()
        raise
    finally:
        process.stdin.close()
    errors = process.stderr.read().decode('utf-8',errors='replace')
    if process.wait():
        raise RuntimeError(errors)
    print('Rendering complete. Encoding the 1080p60 web copy.',flush=True)
    transcode_web()
    report = {'source':'native vector/text re-render; no frame interpolation',
              'loop_boundary':'source frame at 0s equals frame at 12s',
              'master':validate_video(MASTER,W,H),
              'web':validate_video(WEB,1920,1080)}
    for path,name in [(MASTER,'verify-hq-4k-4s.png'),(WEB,'verify-hq-web-4s.png')]:
        subprocess.run([FFMPEG,'-v','error','-y','-ss','4','-i',str(path),
                        '-frames:v','1',str(OUT/name)],check=True)
    for seconds in [0,4,8]:
        subprocess.run([FFMPEG,'-v','error','-y','-ss',str(seconds),'-i',str(WEB),
                        '-frames:v','1',str(OUT/f'verify-{seconds}s.jpg')],check=True)
    info = subprocess.run([FFMPEG,'-hide_banner','-i',str(WEB)],capture_output=True,
                          text=True,encoding='utf-8',errors='replace').stderr
    (OUT/'video-metadata.txt').write_text(info,encoding='utf-8')
    (OUT/'video-hq-validation.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report,indent=2),flush=True)


if __name__=='__main__':
    main()

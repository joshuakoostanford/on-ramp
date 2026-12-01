"""Strike the On-Ramp transfer matrix and its paper impression (Pillow, NumPy, SciPy)."""
from pathlib import Path
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, distance_transform_edt
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
W,H = 1656,758
Y,X = np.mgrid[0:H,0:W].astype('float32')
rng = np.random.default_rng(731)

def font(name, size):
    ft = TTFont(ROOT/'src/assets/type'/name)
    ft.flavor = None
    memory = BytesIO()
    ft.save(memory)
    return ImageFont.truetype(BytesIO(memory.getvalue()), size)

def relief():
    stamp = Image.new('L',(W,H))
    pen = ImageDraw.Draw(stamp)
    # A closed, rising line, engraved as nested contours. The crossing never touches.
    theta = np.linspace(0,2*np.pi,901)
    for j in range(107):
        q=j/106
        a=theta+.34*np.sin(2*theta+q*.7)
        r=(1+.22*np.cos(3*a-.45)-.1*np.sin(2*a))*(.30+.69*q)
        x=678+539*r*np.cos(a)+89*(1-q)**2
        y=375+265*r*np.sin(a)+54*np.sin(2*a+.6)*q
        pen.line(list(zip(x,y)), fill=226,width=2)
    mono=font('departure-mono.woff2',21)
    pen.text((79,60),'N.G.F.  /  TRANSFER',font=mono,fill=240)
    pen.text((79,665),'NO. 000 001',font=mono,fill=240)
    pen.text((1237,679),'OR—01',font=mono,fill=240,anchor='rs')
    for y in range(45,H-40,19): pen.line((1341,y,1341,y+8),fill=226,width=3)
    for n in range(47):
        x=1390+n*4
        if n%7 not in (0,3,4): pen.rectangle((x,555,x+1+(n%3),661),fill=250)
    for i in range(3):
        xx=1391+i*15; yy=329+i*8
        pen.line((xx,yy+53,xx+25,yy+53,xx+74,yy+4,xx+105,yy+4),fill=255,width=8)
    return np.asarray(stamp,dtype='float32')/255

def cut():
    mask=Image.new('L',(W,H))
    d=ImageDraw.Draw(mask)
    d.rounded_rectangle((2,2,W-3,H-3),radius=35,fill=255)
    for x in (1342,):
        for y in (0,H): d.ellipse((x-31,y-27,x+31,y+27),fill=0)
    for y in (H//2,):
        for x in (0,W): d.ellipse((x-34,y-34,x+34,y+34),fill=0)
    d.ellipse((1451,129,1505,183),fill=0)
    return np.asarray(mask)

if __name__=='__main__':
    mask=cut(); ink=relief()
    edge=distance_transform_edt(mask>0)
    field=gaussian_filter(ink,1.2)*2.6+np.minimum(edge,9)*.8
    dy,dx=np.gradient(field)
    grain=rng.normal(0,1,(H,W))
    brush=gaussian_filter(grain,(.65,32))*8
    s=X/W+.13*Y/H+.013*np.cos(Y/H*3)-dx*.40-dy*.29
    # Long, reflected strip lights and dark flags, not a flat color fill.
    bands=np.interp(s,[-.4,0,.16,.29,.395,.45,.54,.65,.72,.82,.87,1,1.5],
                        [45,97,160,204,103,72,117,161,216,101,72,147,183])
    steel=bands + 10*brush + 2.7*grain - 8*ink
    paper=237 - .016*X + 1.8*grain - 192*ink
    for name,light,tint in [('matrix',steel,[.94,.99,1.04]),('impression',paper,[1,.976,.91])]:
        rgb=(light[:,:,None]*tint).clip(0,255).astype('uint8')
        im=Image.fromarray(rgb);im.putalpha(Image.fromarray(mask))
        im.save(ROOT/f'public/press/{name}.webp',quality=92,method=6)

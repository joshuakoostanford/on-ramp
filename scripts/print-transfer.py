"""Print the original, two-sided stock used by the 3D transfer. No remote assets."""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
W, H = 8192, 1024
FONT = ROOT / "node_modules/@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2"
mono_file = Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf")

def font(sz, weight=700, mono=False):
    if mono:
        return ImageFont.truetype(str(mono_file), sz)
    ft = instantiateVariableFont(TTFont(FONT), {"wght": weight})
    ft.flavor = None
    buf = BytesIO()
    ft.save(buf)
    return ImageFont.truetype(BytesIO(buf.getvalue()), sz)

def print_side(reverse=False):
    paper, ink, accent = (("#1d3529","#d2dfc1","#bdcf8b") if reverse else ("#ddeb86","#172d1d","#486138"))
    im = Image.new("RGB", (W, H), paper)
    d=ImageDraw.Draw(im)
    marks=["ON-RAMP", "NEXT STOP", "ON-RAMP", "TRANSFER"]
    stages=["01   ACCESS","02   AGENCY","03   IMPACT","04   RENEWAL"]
    big, small, med = font(290, 915), font(27, mono=True), font(62, 810)
    for n,(mark,stage) in enumerate(zip(marks,stages)):
        o=n*(W//4)
        def rect(x,y,X,Y,color=ink):d.rectangle((o+x,y,o+X,Y),fill=color)
        def text(x,y,t,f=small,color=ink):d.text((o+x,y),t,font=f,fill=color)
        # Registration and tractor stock are printed separately from the punched holes.
        for x in range(38,2048,64):
            rect(x,130,x+1,143 if x%128==38 else 152,accent)
        for y in [165,322,721,875]:rect(0,y,2048,y+(5 if y==322 else 2))
        for x in [42,1968]:
            rect(x,194,x+34,196);rect(x+16,178,x+18,212)
        text(105,201,"N G F   /   O N – R A M P", med)
        text(1360,229,"FIELD SERIES   ·   2026")
        text(76,345,mark,big)
        # One arrow, drawn with the same plate as the lettering.
        d.line([(o+1650,604),(o+1905,390),(o+1706,390)],fill=ink,width=30)
        d.line([(o+1905,390),(o+1905,568)],fill=ink,width=30)
        text(80,758,stage,med)
        text(963,753,"NEXT GENERATION FOUNDERS")
        text(963,804,"PALO ALTO, CA    /    OR—001")
        rng=np.random.default_rng(132+n)
        x=1580
        while x<1970:
            w=int(rng.integers(2,11));rect(x,755,x+w,844);x+=w+int(rng.integers(3,8))
        for y in range(0,H,24):rect(2045,y,2047,y+11,accent)
    pix=np.asarray(im).astype('int16')
    rng=np.random.default_rng(133)
    grain=rng.normal(0,2.5,(H,W,1))
    Image.fromarray(np.clip(pix+grain,0,255).astype('uint8')).save(ROOT / f"public/press/{'verso' if reverse else 'recto'}.webp",quality=86,method=4)

if __name__ == "__main__":
    for side in (False,True): print_side(side)

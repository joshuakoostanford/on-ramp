"""Separate the two documented NGF contact prints into ink and unprinted stock."""
from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFilter
import numpy as np

root=Path(__file__).resolve().parents[1]
for name in ("menlo","foothill"):
    src=Image.open(root/f"src/assets/photos/{name}-group.jpg").convert("RGB")
    W,H=1320,790
    rgb=ImageOps.fit(src,(W,H),centering=(.5,.42)).filter(ImageFilter.UnsharpMask(2,110,3))
    pix=np.array(ImageOps.autocontrast(rgb.convert('L'),cutoff=1))/255
    # Two rotated ink screens. Their angle and spacing are constant in print space.
    y,x=np.mgrid[0:H,0:W]
    def screen(a,period,tone,roll):
        ca,sa=np.cos(a),np.sin(a)
        u=((x+roll)*ca+y*sa)/period;v=(y*ca-(x+roll)*sa)/period
        d=np.cos(2*np.pi*u)+np.cos(2*np.pi*v)
        return np.clip((tone*3.5-1.75+d)*3+.5,0,1)[:,:,None]
    forest=screen(.29,5.9,1-pix,0)
    tint=screen(-.31,6.25,(1-pix)*.72+.10,1.3)
    stock=np.array([229,229,199]); washed=np.array([164,183,124]);ink=np.array([27,50,38])
    out=(stock*(1-tint)+washed*tint)*(1-forest)+ink*forest
    Image.fromarray(out.astype('uint8')).save(root/f"src/assets/photos/{name}-plate.webp",quality=90,method=4)

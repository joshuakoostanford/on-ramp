"""Print the six original die-cut workspace tickets. Requires Pillow, numpy, fontTools."""
from functools import lru_cache
from io import BytesIO
from pathlib import Path

import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
STOCK = ROOT / "public/press"
W, H = 780, 1210
INK = (35, 39, 36)
TICKETS = [
    ("student", "Student", "Studio", "S", "#ffab71", "ACCESS"),
    ("campus", "Campus", "Studio", "C", "#d8e885", "HOST"),
    ("mission", "Mission", "Control", "M", "#cad9e6", "CONNECT"),
    ("observatory", "Impact", "Observatory", "O", "#f3ce80", "MEASURE"),
    ("finance", "Financial", "Lab", "O", "#dac4d8", "MODEL"),
    ("simulator", "Continuity", "Simulator", "X", "#e8e4cf", "TEST"),
]

@lru_cache(None)
def face(size, mono=False):
    path = ROOT / "src/assets/type" / ("departure-mono.woff2" if mono else "bricolage-grotesque-latin-wght-normal.woff2")
    ft = TTFont(path)
    if not mono:
        ft = instantiateVariableFont(ft, {"wght": 670})
    ft.flavor = None
    out = BytesIO()
    ft.save(out)
    return ImageFont.truetype(BytesIO(out.getvalue()), size)

def engraving(phase):
    """Cross-sections of a bent tube. Depth sorting clips the far ink behind the near stock."""
    t = np.linspace(0, 2*np.pi, 181)
    a = t + phase
    center = np.array([
        (.89 + .24*np.cos(2*a)) * np.cos(t),
        (.89 + .24*np.cos(2*a)) * np.sin(t),
        .53*np.sin(2*a + .15),
    ]).T
    tangents = np.gradient(center, axis=0)
    tangents /= np.linalg.norm(tangents, axis=1, keepdims=True)
    radial = np.cross(tangents, [0, 0, 1])
    radial /= np.linalg.norm(radial, axis=1, keepdims=True)
    normals = np.cross(tangents, radial)
    u = np.linspace(0, 2*np.pi, 41)
    radius = .33 + .06*np.sin(a*2)
    mesh = center[:,None,:] + radius[:,None,None] * (np.cos(u)[None,:,None]*radial[:,None,:] + np.sin(u)[None,:,None]*normals[:,None,:])
    phi = .78 + .12*np.sin(phase)
    x,y,z = mesh.transpose(2,0,1)
    y,z = y*np.cos(phi)-z*np.sin(phi), y*np.sin(phi)+z*np.cos(phi)
    scale = min(736 / np.ptp(x), 445 / np.ptp(y))
    xs = (x - (x.max()+x.min())/2)*scale + W/2
    ys = -(y - (y.max()+y.min())/2)*scale + 230
    positions = np.stack([xs,ys],axis=2).round().astype(int)
    cells = (z[:-1,:-1]+z[:-1,1:]+z[1:,:-1]+z[1:,1:])/4
    mask = Image.new("L", (W,460))
    draw = ImageDraw.Draw(mask)
    for cell in np.argsort(cells, axis=None):
        i,j = np.unravel_index(cell, cells.shape)
        coords = [tuple(pt) for pt in (positions[i,j], positions[i+1,j], positions[i+1,j+1], positions[i,j+1])]
        draw.polygon(coords, fill=255 if i % 4 < 2 else 0)
    return mask.resize((520,307), Image.Resampling.LANCZOS)

def print_ticket(index, data):
    slug, first, second, code, stock, verb = data
    im = Image.new("RGB", (W,H), stock)
    d = ImageDraw.Draw(im)
    d.text((52,37), "ON–RAMP", font=face(29), fill=INK)
    d.text((W-52,41), "N.G.F.   /   TRANSFER", anchor="rt", font=face(18,True), fill=INK)
    d.line((52,92,W-52,92),fill=INK,width=3)
    for y,word in [(126,first),(229,second)]:
        size=111
        while d.textlength(word,font=face(size))>W-100:
            size-=2
        d.text((46,y),word,font=face(size),fill=INK,anchor="lt",stroke_width=0)
    d.line((53,910,727,910),fill=INK,width=2)
    d.text((53,930),verb,font=face(21,True),fill=INK)
    d.text((727,931),f"OR / {index+1:02}",font=face(21,True),fill=INK,anchor="rt")
    for x in range(17,W-17,19):
        d.line((x,1006,x+8,1006),fill=INK,width=2)
    d.text((52,1042),code,font=face(124),fill=INK,anchor="lt")
    rng=np.random.default_rng(173+index)
    x=544
    while x<727:
        width=int(rng.integers(2,9))
        d.rectangle((x,1058,x+width,1140),fill=INK)
        x+=width+int(rng.integers(3,8))
    # Local, repeatable pulp grain and slightly lighter stock near the lifted edge.
    surface=np.asarray(im).astype(np.float32)
    noise=rng.normal(0,2.8,(H,W,1))
    light=(2.4*np.cos((np.arange(W)/W-.15)*np.pi) + 1.3*np.sin(np.arange(W)/W*np.pi*4))[None,:,None]
    im=Image.fromarray(np.uint8(np.clip(surface+noise+light,0,255)))
    mask=Image.new("L",(W,H),0)
    cutter=ImageDraw.Draw(mask)
    cutter.rounded_rectangle((0,0,W-1,H-1),radius=14,fill=255)
    for edge in (0,W):
        cutter.ellipse((edge-27,981,edge+27,1032),fill=0)
    for x in range(10,W,20):
        cutter.polygon([(x-6,H),(x,H-6),(x+6,H)],fill=0)
    im.putalpha(mask)
    im.save(STOCK/f"{slug}-ticket.webp",quality=88,method=5,exact=True)

if __name__ == "__main__":
    # One shared 8 × 8 contact sheet. The live print can scrub in either direction.
    atlas = Image.new("RGBA", (520*8,307*8), (*INK,0))
    for frame in range(64):
        image = Image.new("RGBA", (520,307), (*INK,255))
        image.putalpha(engraving(frame * 2*np.pi/64))
        atlas.paste(image, (frame%8*520,frame//8*307))
    atlas.save(STOCK/"kinetic-engraving.webp", lossless=True, method=5)
    for index,ticket in enumerate(TICKETS):
        print_ticket(index,ticket)

"""Join native-rate optical and product renders and conform the stereo master."""
import argparse
import json
from pathlib import Path
import subprocess

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / '.shots/reel'
parser = argparse.ArgumentParser()
parser.add_argument('--fps', type=int, choices=[24,30], default=24)
parser.add_argument('--optics', type=Path, default=WORK/'clock-die.mp4')
parser.add_argument('--product', type=Path, default=WORK/'product-review.mp4')
parser.add_argument('--mix', type=Path, default=WORK/'sound-edit/After Eleven.wav')
parser.add_argument('--out', type=Path, default=ROOT/'public/film/on-ramp-launch.mp4')
args = parser.parse_args()
args.out.parent.mkdir(parents=True, exist_ok=True)
render = WORK/'finish'
render.mkdir(parents=True, exist_ok=True)
font = TTFont(ROOT/'src/assets/type/bricolage-grotesque-latin-wght-normal.woff2')
font = instantiateVariableFont(font, {'wght':580}, inplace=False)
font.flavor = None
font.save(render/'caption.ttf')
face = ImageFont.truetype(str(render/'caption.ttf'), 53)
for i, line in enumerate([
        'Maya clocks out at eleven. Algebra started at eight-thirty.',
        'She decides to build a group finder for the late shift.']):
    im = Image.new('RGBA',(1920,258))
    draw = ImageDraw.Draw(im)
    for y in range(im.height):
        p = min(1, y/194)
        draw.line((0,y,1919,y),fill=(12,17,20,round(232*p*p*(3-2*p))))
    draw.text((91,131),line,font=face,fill=(247,246,233))
    im.save(render/f'line-{i}.png')

def check_reel(path, seconds):
    meta = json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=nb_frames,r_frame_rate,avg_frame_rate','-of','json',str(path)]))['streams'][0]
    rate = f'{args.fps}/1'
    if (meta['r_frame_rate'],meta['avg_frame_rate'],int(meta['nb_frames'])) != (rate,rate,seconds*args.fps):
        raise ValueError(f'{path} must contain {seconds*args.fps} native {args.fps} fps frames')

check_reel(args.optics,10)
check_reel(args.product,48)
base = ['ffmpeg','-v','error','-nostdin','-y','-i',str(args.optics),'-i',str(args.product),'-i',str(args.mix)]
for i in range(2):
    base += ['-loop','1','-framerate',str(args.fps),'-t','10','-i',str(render/f'line-{i}.png')]
filters = (
    '[3:v]format=rgba,fade=in:st=0.7:d=0.36:alpha=1,fade=out:st=4.9:d=0.38:alpha=1[a];'
    '[4:v]format=rgba,fade=in:st=5.52:d=0.36:alpha=1,fade=out:st=9.25:d=0.44:alpha=1[b];'
    '[0:v][a]overlay=0:H-h:shortest=1[first];[first][b]overlay=0:H-h:shortest=1[opening];'
    '[opening]setsar=1,setpts=PTS-STARTPTS[o];'
    '[1:v]setsar=1,setpts=PTS-STARTPTS[p];[o][p]concat=n=2:v=1:a=0,format=yuv420p[v]'
)
credit = ('Classroom review only. Next Generation Founders documentary photographs. '
    'Illustrative students, handoff, workshop and campus model. '
    'After Eleven, based on the original Carbon Copy score. Includes Floating Cities by Kevin MacLeod '
    '(incompetech.com), excerpted, transposed and filtered, https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600018 '
    'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. '
    'mab-bigboard-stereo.wav by mab, excerpted, filtered and layered, '
    'https://freesound.org/people/mab/sounds/23017/ CC BY 3.0 https://creativecommons.org/licenses/by/3.0/.')
subprocess.run(base+['-filter_complex_threads','1','-filter_complex',filters,'-map','[v]','-map','2:a:0',
    '-c:v','libx264','-profile:v','high','-level:v','4.1','-crf','16','-preset','veryfast',
    '-r',str(args.fps),'-g',str(2*args.fps),'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
    '-c:a','aac','-b:a','256k','-ar','48000','-ac','2','-t','58','-movflags','+faststart',
    '-metadata','title=After Eleven | On-Ramp classroom review','-metadata','comment='+credit,
    str(args.out)],check=True)

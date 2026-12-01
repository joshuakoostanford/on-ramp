"""Stage just the assets used by the standalone HyperFrames composition."""
from pathlib import Path
import argparse
import os
import json
import shutil
import subprocess
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WORK = ROOT / '.shots' / 'reel'
EDIT = WORK / 'edit'
MEDIA = EDIT / 'media'
CAPTURES = ROOT / '.shots' / 'classroom'
APP = Path(os.environ.get('FILM_APP',str(ROOT.parent/'on-ramp-capture')))
TOOLS = ROOT / '.shots/tools/node_modules'
parser = argparse.ArgumentParser()
parser.add_argument('--fps', type=int, choices=[24,30], default=24)
args = parser.parse_args()
MEDIA.mkdir(exist_ok=True, parents=True)
shutil.copy(HERE/'index.html', EDIT/'optics.html')
template = (HERE/'product.html').read_text()
(EDIT/'index.html').write_text(template.replace('data-fps="24"',f'data-fps="{args.fps}"'))
shutil.copy(TOOLS/'gsap/dist/gsap.min.js', EDIT/'gsap.min.js')
subprocess.run([str(TOOLS/'esbuild/bin/esbuild'),str(HERE/'edit.js'),'--bundle','--minify',
                '--outfile='+str(EDIT/'edit.js')], check=True)
subprocess.run([str(TOOLS/'esbuild/bin/esbuild'),str(HERE/'timeline.js'),'--bundle',
                '--outfile='+str(EDIT/'timeline.js')],check=True)
for name,relative in [('matrix.webp','public/press'),('impression.webp','public/press'),
                      ('foothill-room-print.webp','src/assets/photos'),('menlo-room-print.webp','src/assets/photos')]:
    archived=WORK/'review-art'/name
    shutil.copy(archived if archived.exists() else APP/relative/name,MEDIA/name)
shutil.copy(ROOT/'src/assets/type/bricolage-grotesque-latin-wght-normal.woff2',MEDIA/'grotesque.woff2')
shutil.copy(ROOT/'node_modules/@fontsource/overpass-mono/files/overpass-mono-latin-500-normal.woff2',MEDIA/'mono.woff2')
manifest = json.loads((CAPTURES/'manifest.json').read_text())
if manifest['revision']!='26ac96a71cca14e4e2badc10d4ab10eb7e294f24':
    raise ValueError('Capture manifest does not match the reviewed product')
needed={'wordmark','brief','built','route-before','route-after','blocker-before','blocker-after',
        'site','filtered','joined','mentor','vacant','assigned','hosted-room','running-room','next-exercise',
        *(f'pass{i}' for i in range(1,5)),*(f'build-motion-{i}' for i in range(39)),
        *(f'{name}-{i}' for name in ['month','date'] for i in range(37))}
for name in sorted(needed):
    src=CAPTURES/(name+'.png')
    if src.name=='wordmark.png':
        shutil.copy(src,MEDIA/src.name)
        continue
    im=Image.open(src).convert('RGB')
    # Preserve fine printed type while keeping frame-indexed browser playback light.
    im.thumbnail((2700,2600), Image.Resampling.LANCZOS)
    im.save(MEDIA/(src.stem+'.webp'),quality=94,method=2)
shutil.copy(CAPTURES/'manifest.json',MEDIA/'manifest.json')
print(EDIT)

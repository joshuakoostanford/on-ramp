"""Bundle classroom editorial sources separately from the application distribution."""
from hashlib import sha256
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED

root = Path(__file__).resolve().parents[2]
work = root/'.shots/reel'
path = Path(sys.argv[1])
manifest = []
with ZipFile(path,'w',allowZip64=True) as archive:
    def put(src, arc=None):
        arc = arc or str(src.relative_to(root))
        data = src.read_bytes()
        manifest.append(sha256(data).hexdigest()+'  '+arc)
        archive.writestr(arc,data,compress_type=ZIP_STORED if src.suffix in {'.mp4','.png','.webp'} else ZIP_DEFLATED)
    for src in sorted((root/'film/reel').glob('*')):
        if src.is_file():
            put(src)
    for name in ['CREDITS.md','capture.mjs','requirements.txt']:
        put(root/'film'/name)
    for src in sorted((root/'.shots/classroom').iterdir()):
        if src.is_file():put(src)
    for name in ['matrix.webp','impression.webp','menlo-room-print.webp','foothill-room-print.webp']:
        put(work/'edit/media'/name,'.shots/reel/review-art/'+name)
    put(work/'clock-die.mp4')
    put(work/'sound-edit/After Eleven.wav')
    put(root/'src/assets/type/BRICOLAGE-OFL.txt','Licenses/Bricolage OFL.txt')
    put(root/'node_modules/@fontsource/overpass-mono/LICENSE','Licenses/Overpass Mono OFL.txt')
    archive.writestr('SHA256SUMS.txt','\n'.join(manifest)+'\n')
with ZipFile(path) as archive:
    if archive.testzip() is not None:raise ValueError('Editorial archive failed CRC check')
print(path,path.stat().st_size)

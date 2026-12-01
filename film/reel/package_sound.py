"""Check the PCM print and package the editor's timed session and isolated audio."""
import csv
import hashlib
import json
import shutil
import subprocess
import zipfile
from pathlib import Path
from scipy.io import wavfile
import numpy as np

HERE = Path(__file__).resolve().parent
WORK = HERE.parents[1] / '.shots/reel'
OUT = WORK / 'sound-edit'
PROJECT = WORK / 'After Eleven - sound edit'
PROJECT.mkdir(parents=True,exist_ok=True)
SR = 48000
CREDITS = 'Contains Floating Cities by Kevin MacLeod (CC BY 4.0), excerpted, transposed, filtered and mixed. https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600018 https://creativecommons.org/licenses/by/4.0/ . Split-flap recording mab-bigboard-stereo.wav by mab (CC BY 3.0), excerpted, filtered and layered. https://freesound.org/s/23017/ https://creativecommons.org/licenses/by/3.0/'

def copy(source,rel):
    dest=PROJECT/rel
    dest.parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(source,dest)
    return dest

def copy_tree(source,rel):
    for p in source.rglob('*'):
        if p.is_file(): copy(p,Path(rel)/p.relative_to(source))

def tag(file,comment):
    temp=file.with_suffix('.tagged.wav')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(file),'-c:a','copy','-metadata',
        'comment='+comment,str(temp)],check=True)
    temp.replace(file)

def length(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
        '-of','default=nk=1:nw=1',str(p)]).strip())

for name in ['Stems','Effects','Edit']:
    copy_tree(OUT/name,name)
for name in ['After Eleven.wav','After Eleven.mp3','Effects audition.wav']:
    copy(OUT/name,name)
notes=copy(HERE/'Sound sources.md','Credits/Sound sources.md')
copy(HERE/'Story beats.csv','Edit/Story beats.csv')
copy(HERE/'sound.py','Rebuild/sound.py')
material='On-Ramp_Carbon-Copy_Director-Audio'
for n in (1,2,3,6,7,8,9):
    src=next((WORK/material/'Stems').glob(f'{n:02d}_*.flac'));copy(src,Path('Sources')/material/'Stems'/src.name)
for n in (1,3,5):
    src=next((WORK/material/'One-shots').glob(f'{n:02d}_*.wav'));copy(src,Path('Sources')/material/'One-shots'/src.name)
for n in ['Instrument-source-recordings.csv','Audio-file-provenance.csv','Listening-and-rights.md','VSCO-CC0-1.0.txt']:
    copy(WORK/material/'Director-notes'/n,'Credits/Carbon Copy/'+n)
for n in ('23017.mp3','3264.wav','2458.wav','spic_A2_v1_RR1.wav','spic_A2_v2_RR2.wav'):
    copy(WORK/'location'/n,'Sources/location/'+n)
for p in (WORK/'On-Ramp_Astra_materials/01_Foley').glob('*48k.wav'):
    copy(p,Path('Sources/On-Ramp_Astra_materials/01_Foley')/p.name)
for file in ['After Eleven.wav','Effects audition.wav','Stems/04 Placed mechanisms and paper.wav','Effects/01 Clock turnover.wav','Effects/10 Station settles.wav','Stems/02 Electronic pulse.wav']:
    tag(PROJECT/file,CREDITS)

# Store media paths relative to the DAW session. The Foley track consists
# of editable items. The rendered effects stem is available for other DAWs.
master_gain=10**(json.loads((OUT/'Edit/Master readings.json').read_text())['master_gain_db']/20)
story=list(csv.DictReader((HERE/'Story beats.csv').open()))
lines=['<REAPER_PROJECT 0.1 "7.0" 0','  RIPPLE 0','  TEMPO 120 4 4','  SAMPLERATE 48000 0 0','  PANLAW 1','  MASTER_VOLUME 1 0 1 0 1']
for i,row in enumerate(story,1):
    lines.append(f'  MARKER {i} {row["Start"]} "{row["Story beat"]}" 0 0 1')
def track(name,items):
    lines.extend(['  <TRACK',f'    NAME "{name}"','    VOLPAN 1 0 -1 -1 1','    MAINSEND 1 0'])
    for rel,pos,gain in items:
        lines.extend(['    <ITEM',f'      POSITION {pos:.9f}',f'      LENGTH {length(PROJECT/rel):.9f}',
            '      FADEIN 1 0 0 1 0 0 0','      FADEOUT 1 0 0 1 0 0 0','      LOOP 0',
            f'      NAME "{Path(rel).stem}"',f'      VOLPAN {gain:.9f} 0 1 -1','      SOFFS 0','      PLAYRATE 1 1 0 -1 0 0.0025',
            '      <SOURCE WAVE',f'        FILE "{rel}"','      >','    >'])
    lines.append('  >')
for f in sorted((PROJECT/'Stems').glob('*.wav')):
    if f.name.startswith('04'):
        with (PROJECT/'Edit/Effect placements.csv').open() as stream:
            fx=[('Effects/'+r['Source WAV'],float(r['Clip start seconds']),master_gain*10**(float(r['Clip gain dB'])/20)) for r in csv.DictReader(stream)]
        track('Editable Foley',fx)
    else:
        track(f.stem,[(f.relative_to(PROJECT).as_posix(),0,1)])
lines.append('>')
(PROJECT/'After Eleven.rpp').write_text('\n'.join(lines)+'\n')

rate,master=wavfile.read(PROJECT/'After Eleven.wav')
assert rate==SR and master.shape==(SR*58,2)
summed=np.zeros_like(master,dtype='int64')
for p in sorted((PROJECT/'Stems').glob('*.wav')):
    sr,s=wavfile.read(p)
    assert (sr,s.shape)==(SR,master.shape)
    summed += s.astype('int64')
assert np.array_equal(summed,master.astype('int64'))
# Check the isolated effects and the placements used by the DAW project.
reconstructed=np.zeros(master.shape,dtype='float64')
for rel,position,gain in fx:
    _,a=wavfile.read(PROJECT/rel)
    i=round(position*SR)
    reconstructed[i:i+len(a)] += a.astype('float64')/256*gain
_,reference=wavfile.read(next((PROJECT/'Stems').glob('04*.wav')))
residual=float(np.max(abs(reconstructed-reference.astype('float64')/256)))
assert residual<2.5, residual
stats=json.loads((OUT/'Edit/Master readings.json').read_text())
clock_credit='Station board recorded by mab at Philadelphia 30th Street Station. Processed excerpts. https://freesound.org/people/mab/sounds/23017/ · https://creativecommons.org/licenses/by/3.0/'
timing='\n'.join(f"| {r['Start']}–{r['End']} | {r['Story beat']} | {r['Proposed muted picture and copy']} |" for r in story)
(PROJECT/'READ ME.md').write_text(f"""# After Eleven

Maya leaves work at eleven. Her algebra group started at eight thirty. She builds NightShift to find people who can study after work. Once she can reach a group, she helps Sam start something of his own. The second handoff asks who can run the workshop when its lead graduates.

## Listen and edit

Play **After Eleven.mp3** for the full 58-second cue. **Effects audition.wav** plays the twelve isolated effects in filename order with half a second between them. **After Eleven.wav** is the stereo 48 kHz, 24-bit PCM master.

Open **After Eleven.rpp** in REAPER for individually movable effects and ten named story markers. In any DAW, import the five files under **Stems** at time zero with unity gain. The decoded sample sum matches the master exactly. The twelve files under **Effects** can replace the printed Foley stem. **Edit/Effect placements.csv** identifies the story action, clip start and gain for each event. The common master gain for those placements is {stats['master_gain_db']:.2f} dB.

The mix measures {stats['input_i']} LUFS integrated, {stats['input_tp']} dBTP and {stats['input_lra']} LU loudness range. The picture is on hold while the product and simulator are redesigned. These timings can move with the new actions. Allow the room tone and music to overlap the cut and move each contact sound with the visible point of impact.

## Proposed story on mute

| Seconds | Beat | Picture |
| --- | --- | --- |
{timing}

## Credits and rebuild

{CREDITS}

See **Credits/Sound sources.md** and **Credits/Carbon Copy** for the music, instrument, room, printer and paper sources and licenses. The REAPER session references relative paths. Keep the folders together when moving the session. The Python rebuild command appears in **Credits/Sound sources.md**.
""")
checksum_lines=[]
for p in sorted(PROJECT.rglob('*')):
    if p.is_file() and p.name!='SHA256SUMS.txt':
        checksum_lines.append(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+str(p.relative_to(PROJECT)))
(PROJECT/'SHA256SUMS.txt').write_text('\n'.join(checksum_lines)+'\n')
dest=HERE.parents[2]/'film-delivery'/'After-Eleven-Sound-Edit.zip'
dest.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for p in sorted(PROJECT.rglob('*')):
        if p.is_file(): z.write(p,p.relative_to(PROJECT.parent))
with zipfile.ZipFile(dest) as z: assert z.testzip() is None
print(f'{dest} ({dest.stat().st_size} bytes). PCM null test passed. Editable Foley residual {residual:.3f} 24-bit units.')

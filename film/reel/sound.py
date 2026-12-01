"""Render the 58-second, picture-independent sound edit at 48 kHz.

Use --inputs for a directory containing the Carbon Copy bin, the two decoded
Astra Foley WAVs and the credited recordings listed in Sound sources.md.
"""
import argparse
import csv
import json
import re
import subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
COUNT = 58 * SR
HERE = Path(__file__).resolve().parent
WORK = HERE.parents[1] / '.shots/reel'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--inputs', type=Path, default=WORK)
parser.add_argument('--output', type=Path, default=WORK / 'sound-edit')
args = parser.parse_args()
inputs, output = args.inputs, args.output
bin_dir = inputs / 'On-Ramp_Carbon-Copy_Director-Audio'
rec = inputs / 'location'
astra = inputs / 'On-Ramp_Astra_materials/01_Foley'
for d in ['Stems', 'Effects', 'Edit']:
    (output / d).mkdir(exist_ok=True, parents=True)

def read(path):
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',str(path),
                                    '-f','f32le','-ac','2','-ar',str(SR),'-'])
    return np.frombuffer(raw,'<f4').reshape(-1,2)

def write_wav(path, audio):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2',
                    '-i','-','-c:a','pcm_s24le',str(path)],input=audio.astype('<f4').tobytes(),check=True)

def stem(n):
    return read(next((bin_dir / 'Stems').glob(f'{n:02d}_*.flac')))

def original(n):
    return read(next((bin_dir / 'One-shots').glob(f'{n:02d}_*.wav')))

time = np.arange(COUNT) / SR
def automation(*keys):
    return np.interp(time,*zip(*keys)).astype('f4')[:,None]

def db(gain):
    return 10 ** (gain / 20)

def cut(a, start, end):
    return np.copy(a[round(start*SR):round(end*SR)])

def filter_audio(a, frequencies, kind):
    return sosfilt(butter(2,frequencies,btype=kind,fs=SR,output='sos'),a,axis=0).astype('f4')

def taper(a, attack, release):
    a = a.copy()
    for seconds, end in ((attack,False),(release,True)):
        n = min(len(a),round(seconds*SR))
        if n:
            ramp = np.sin(np.linspace(0,np.pi/2,n)) ** 2
            if end: a[-n:] *= ramp[::-1,None]
            else: a[:n] *= ramp[:,None]
    return a

def place(track, audio, at, gain=1):
    i = round(at*SR)
    n = min(len(audio),len(track)-i)
    track[i:i+n] += gain * audio[:n]

def pitch(a, semitones):
    index = np.arange(0,len(a)-1,2 ** (semitones/12))
    return np.column_stack([np.interp(index,np.arange(len(a)),ch) for ch in a.T]).astype('f4')

def normalize(a, target=.72):
    return a * (target/np.max(np.abs(a)))

def layers(*items):
    n = max(round(at*SR)+len(a) for at,a,gain in items)
    out = np.zeros((n,2),'f4')
    for at,a,gain in items: place(out,a,at,gain)
    return taper(out,.002,.032)

def space(a):
    # Asymmetric early reflections keep a single close recording in the same
    # small room as the other objects, with a solid center in a mono fold.
    wet = np.zeros((len(a)+round(.38*SR),2),'f4')
    place(wet,a,0)
    reflected = filter_audio(a,3800,'lowpass')
    for delay,gain,side in [(.019,.115,0),(.031,.09,1),(.053,.052,1),(.079,.030,0),(.103,.025,1),(.137,.017,0),(.184,.012,1),(.246,.007,0),(.323,.003,1)]:
        i=round(delay*SR)
        wet[i:i+len(a),side] += reflected[:,1-side]*gain
    return filter_audio(wet,8400,'lowpass')

# The mechanism, printed stock and camera movements share physical sources.
flap = read(rec/'23017.mp3')
ink = read(rec/'3264.wav')
click = normalize(read(astra/'F01_detent_48k.wav'))
leaf = normalize(read(astra/'F02_page_48k.wav'))
slide, punch, turn = [normalize(original(i)) for i in (1,3,5)]
roll = normalize(taper(filter_audio(cut(flap,1.34,2.82),[360,8300],'bandpass'),.062,.11))
machine = normalize(taper(filter_audio(ink,[85,6500],'bandpass'),.018,.05))
lock = taper(filter_audio(click,5400,'lowpass'),.002,.06)
short_leaf = taper(cut(leaf,.04,.47),.01,.047)
sounds = {
    '01 Clock turnover': space(layers((0,roll,.8),(1.40,lock,.62))),
    '02 Ticket feeds': space(layers((0,machine,.67),(.86,slide,.85))),
    '03 Paper follows lens': space(layers((0,pitch(turn,-4),.68),(.47,short_leaf,.35))),
    '04 Route changes': space(layers((0,short_leaf,.55),(.23,pitch(lock,2),.8))),
    '05 Build starts': space(layers((0,taper(cut(machine,.06,.65),.01,.09),.72),(.50,pitch(lock,4),.34))),
    '06 Shift filter': space(taper(pitch(lock,4),.001,.06)),
    '07 Join catches': space(layers((0,lock,.8),(.095,pitch(short_leaf,3),.42))),
    '08 Transfer punch': space(layers((0,slide,.45),(.39,punch,1))),
    '09 Run sheet passes': space(layers((0,pitch(leaf,-2),.93),(.45,lock,.35))),
    '10 Station settles': space(layers((0,taper(cut(roll,.51,1.07),.02,.095),.65),(.43,pitch(lock,-1),.49))),
    '11 Print lifts': space(taper(turn,.028,.09)),
    '12 Campus opens': space(layers((0,pitch(slide,-2),.66),(.29,pitch(lock,3),.54))),
}
sounds = {k:normalize(a,.735) for k,a in sounds.items()}
for name,a in sounds.items(): write_wav(output/'Effects'/(name+'.wav'),a)
# Separate stereo stems begin on the same sample. The handoff melody stays
# on the acoustic stem as the harmonic role moves from clarinet to horn.
winds = stem(1)
strings = stem(2)
chamber = winds*.88 + strings*.89 + stem(3)*.94 + stem(9)*.82
chamber += stem(7)*automation((0,.78),(44,.78),(48,.66),(54,.66))
# The pickup is played with the same recorded cello section as the body.
samples = [read(rec/'spic_A2_v1_RR1.wav'),read(rec/'spic_A2_v2_RR2.wav')]
pickup = np.zeros_like(chamber)
for i in range(39):
    semitones = [-3,-3,0,-5,-3,0,-5,-5][i%8]  # F#, A and E
    source = samples[(i//3)%2]
    note = normalize(taper(pitch(source,semitones)[:round(.55*SR)],.014,.20),.19)
    place(pickup,note,.16+.5*i,[.80,.36,.55,.43][i%4])
chamber += pickup*automation((0,.28),(1,.40),(3,.4),(7,.44),(10,.64),(13,.82),(16.5,.78),(18,.43),(19.6,0))
# Let Maya's recognisable reed line cross the rest in the supplied score.
# It answers its first statement two bars later, over the same pulse, then
# passes its held note to the build. Keep the full breath on every release.
answer = taper(cut(winds,2.96,8.10),.09,.66)
place(chamber,answer,11.0,.84)
place(chamber,taper(pitch(cut(winds,5.63,7.45),-5),.11,.60),16.0,.54)
bed = taper(filter_audio(cut(strings,36.0,43.6),4600,'lowpass'),1.7,1.55)
place(chamber,bed,12.40,.58)
record = stem(8)
pulse = record*.80
# A whole eight-bar advance lets the build enter on its own recorded beat.
prelap = filter_audio(np.roll(record,-16*SR,axis=0),1450,'lowpass')
pulse += prelap*automation((0,0),(.55,.48),(4,.57),(9,.57),(12,.71),(14.6,.70),(15.85,.68),(16.6,0))
room = cut(read(rec/'2458.wav'),8,66)
room = filter_audio(room,[57,6700],'bandpass')
room *= automation((0,0),(.13,.30),(12,.26),(16,.17),(32,.26),(33.1,.48),(35,.29),(42,.32),(44,.63),(50,.6),(54,.38),(56.2,.21),(57.5,.065),(57.95,0))
fx = np.zeros_like(chamber)
# In a filmed cut the editor can move the transient with its narrative action.
events = [
 (.12,1,-9,'Clock rolls to eleven'),(5.42,2,-7.8,'Maya takes the transfer'),
 (8.03,3,-12.2,'Enter the project brief'),(12.54,3,-16.2,'Brief becomes route'),
 (17.28,4,-9,'Expired credits change the route'),(22.21,5,-9,'Build first prototype'),
 (25.20,3,-14.6,'Pass through to NightShift'),(28.13,6,-12.4,'Set shift end to eleven'),
 (32.14,7,-9.4,'Join the midnight writing room'),(32.919,8,-4.6,'Transfer punch lands at 33.38'),
 (36.72,9,-12,'Maya passes the route to Sam'),(38.83,9,-13,'First workshop item accepted'),
 (40.32,10,-9.7,'Jordan receives the kit'),(44.5,11,-11.6,'Foothill workshop print'),
 (47.34,12,-10.4,'New facilitator opens the room'),(50.07,10,-14.8,'Time advances in the model')]
with (output/'Edit/Effect placements.csv').open('w',newline='') as f:
    w = csv.writer(f);w.writerow(['Clip start seconds','Source WAV','Clip gain dB','Story action'])
    for at,n,gain,why in events:
        name=list(sounds)[n-1];place(fx,sounds[name],at,db(gain));w.writerow([at,name+'.wav',gain,why])
mark = stem(6)*.95
# Repeated, progressively darker reflections let the closing chord leave the
# room naturally before the presenter takes over.
tail = filter_audio(mark,2200,'lowpass')
for delay,level in [(.17,.16),(.31,.10),(.51,.063),(.73,.039),(.99,.022),(1.25,.011)]:
    place(mark,tail,delay,level)

stems = {'01 Chamber and cello pickup':chamber, '02 Electronic pulse':pulse,
         '03 Interior room tone':room,'04 Placed mechanisms and paper':fx,'05 Wordmark':mark}
summed = sum(stems.values())
# Keep mastering gain common to all stems. Static, sample-accurate gain also
# preserves the option of reconstructing the effects stem from individual WAVs.
def loudness(a):
    proc=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
        '-af','loudnorm=print_format=json','-f','null','-'],input=a.astype('<f4').tobytes(),capture_output=True,check=True)
    return json.loads(re.findall(r'\{\s*"input_i".*?\}',proc.stderr.decode(),re.S)[-1])
measured=loudness(summed)
gain_db=min(-17.0-float(measured['input_i']),-1.75-float(measured['input_tp']))
gain=db(gain_db)
master=np.zeros_like(summed,dtype='int64')
def pcm24(samples): return np.round(samples*8388608).astype('int64')
def write_int24(path,values):
    subprocess.run(['ffmpeg','-v','error','-y','-f','s32le','-ar',str(SR),'-ac','2','-i','-',
        '-c:a','pcm_s24le',str(path)],check=True,input=(values<<8).astype('<i4').tobytes())
for name,data in stems.items():
    pcm=pcm24(data*gain)
    master+=pcm
    write_int24(output/'Stems'/(name+'.wav'),pcm)
assert np.max(np.abs(master))<8388608
write_int24(output/'After Eleven.wav',master)
metrics=loudness(master/8388608)
(output/'Edit/Master readings.json').write_text(json.dumps(dict(rate=SR,samples=COUNT,master_gain_db=gain_db,**metrics),indent=2))
# Listen through the whole cue, then hear the object recordings without music.
subprocess.run(['ffmpeg','-v','error','-y','-i',str(output/'After Eleven.wav'),'-c:a','libmp3lame','-b:a','256k',
                '-metadata','comment=Contains Floating Cities by Kevin MacLeod (CC BY 4.0, ISRC USUAN1600018), excerpted, transposed, filtered and mixed. https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1600018 https://creativecommons.org/licenses/by/4.0/ ; Contains mab-bigboard-stereo.wav by mab (CC BY 3.0), excerpted, filtered and layered. https://freesound.org/s/23017/ https://creativecommons.org/licenses/by/3.0/', '-metadata','title=After Eleven — Sound Edit','-metadata','artist=On-Ramp',str(output/'After Eleven.mp3')],check=True)
audition=[]
for name,a in sounds.items():
    audition.extend([a*.70,np.zeros((round(.50*SR),2),'f4')])
write_wav(output/'Effects audition.wav',np.concatenate(audition))
print(metrics, 'master gain',gain_db)

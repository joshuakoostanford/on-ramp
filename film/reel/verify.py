"""Decode the release, check every presentation timestamp and compare AAC to the PCM master."""
import argparse
import json
import subprocess
from pathlib import Path
from fractions import Fraction
import numpy as np
from scipy.signal import correlate, correlation_lags

root = Path(__file__).resolve().parents[2]
p = argparse.ArgumentParser()
p.add_argument('--fps',type=int,choices=[24,30],default=24)
p.add_argument('--film',type=Path,default=root/'public/film/on-ramp-launch.mp4')
p.add_argument('--mix',type=Path,default=root/'.shots/reel/sound-edit/After Eleven.wav')
args = p.parse_args()
def run(command):
    return subprocess.check_output(command)
def pcm(file):
    data = run(['ffmpeg','-v','error','-i',str(file),'-map','0:a','-vn','-ar','12000','-ac','1','-f','f32le','-'])
    return np.frombuffer(data,dtype='<f4')

meta = json.loads(run(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(args.film)]))
v,a = meta['streams']
assert (v['codec_name'],v['width'],v['height'],v['pix_fmt'])==('h264',1920,1080,'yuv420p')
rate = f'{args.fps}/1'
assert (v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']),v['start_time'])==(rate,rate,58*args.fps,'0.000000')
pts = run(['ffprobe','-v','error','-select_streams','v:0','-show_packets',
    '-show_entries','packet=pts','-of','csv=p=0',str(args.film)]).splitlines()
timestamps = [tick*Fraction(v['time_base']) for tick in sorted(map(int,pts))]
assert timestamps == [Fraction(i,args.fps) for i in range(58*args.fps)]
assert (a['codec_name'],a['channels'],a['sample_rate'],a['start_time'])==('aac',2,'48000','0.000000')
assert float(meta['format']['duration'])==58
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(args.film),'-f','null','-'],check=True)
ref,actual = pcm(args.mix),pcm(args.film)
for start in [0,5,12,17,22,28,32,38,44,47,50,54]:
    offset=start*12000
    x,y = ref[offset:offset+24000],actual[offset:offset+24000]
    cross = correlate(y,x,method='fft')
    lag = int(correlation_lags(len(y),len(x))[np.argmax(cross)])
    r = float(np.corrcoef(x,y)[0,1])
    assert abs(lag) <= 2 and r > .94,(start,lag,r)
    print(f'{start:02d}s  AAC-to-master lag {lag:+d} at 12 kHz, r={r:.4f}')
proc=subprocess.run(['ffmpeg','-hide_banner','-i',str(args.film),'-map','0:a:0','-af',
    'loudnorm=I=-17:TP=-1.0:LRA=11:print_format=json','-f','null','-'],stderr=subprocess.PIPE,check=True)
report=proc.stderr.decode().rsplit('{',1)[1].split('}')[0]
loud=json.loads('{'+report+'}')
print(v['profile'],v['codec_name'],v['width'],v['height'],v['r_frame_rate'],v['nb_frames'])
print(a['profile'],a['codec_name'],a['sample_rate'],a['channels'])
print(loud['input_i'],'LUFS-I',loud['input_tp'],'dBTP',loud['input_lra'],'LU LRA')

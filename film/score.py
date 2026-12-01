"""The Transfer, an original 29-bar cue. Notes and foley are synthesized here."""
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write

RATE = 48000
BEAT = 16/30       # 112.5 BPM, one beat is sixteen film frames
BARS = 29
DURATION = BARS * 4 * BEAT
TAU = 2*np.pi
rng = np.random.default_rng(42019)
mix = np.zeros((round(DURATION*RATE),2), dtype=np.float64)
room = np.zeros_like(mix)
def time(sec): return np.arange(round(RATE*sec))/RATE
def hz(note): return 440*2**((note-69)/12)
def add(beat, voice, gain, pan=0., send=.18):
    start=round(beat*BEAT*RATE)
    if start>=len(mix): return
    n=min(len(voice),len(mix)-start)
    angle=(pan+1)*np.pi/4
    stereo=voice[:n,None]*np.array([np.cos(angle),np.sin(angle)])*gain
    mix[start:start+n]+=stereo
    room[start:start+n]+=stereo*send

def tine(beat,note,gain,pan=0.,damp=1.):
    f=hz(note);t=time(2.85*damp)
    # A struck tongue with inharmonic upper partials, coupled to a wood body.
    wave=sum(amp*np.exp(-t/(decay*damp))*np.sin(TAU*f*ratio*t+phase)
             for ratio,amp,decay,phase in [(1,1,.71,0),(2.005,.39,.29,.3),(3.989,.17,.18,.7),
                                           (6.04,.115,.105,.2),(7.48,.07,.055,.1)])
    wave+=(.13*np.sin(TAU*(f*1.0018)*t+.27)*np.exp(-t/(damp*.66)))
    add(beat,wave*(1-np.exp(-t/.0045)),gain,pan,.28)

def string_pad(beat,notes,length,gain,pans):
    t=time(length*BEAT)
    attack=min(.55,len(t)/RATE/4)
    env=np.minimum(1,t/attack)**1.8*np.minimum(1,(t[-1]-t)/.65)**1.5
    for i,n in enumerate(notes):
        f=hz(n)
        phi=(TAU*f*t + (.13+.06*i)*np.sin(TAU*(4.8+i*.11)*t+i))
        bow=np.zeros_like(t)
        for h in range(1,8):
            bow+=np.sin(phi*h+.32*h)*np.exp(-h*.22)/h
            bow+=.42*np.sin(phi*h*1.0025+i)*np.exp(-h*.24)/h
        add(beat,bow*env*(.95+.05*np.sin(TAU*.8*t+i)),gain,pans[i],.39)

def bass(beat,note,length,gain):
    t=time(BEAT*length)
    f=hz(note)
    env=(1-np.exp(-t/.018))*np.minimum(1,(t[-1]-t)/.12)*np.exp(-t/1.5)
    v=np.sin(TAU*f*t)+.36*np.sin(TAU*2*f*t)+.13*np.sin(TAU*3*f*t+.12)
    add(beat,v*env,gain,-.035,.055)

def noise(t,lower,upper):
    sos=signal.butter(2,[lower,upper],btype='bandpass',fs=RATE,output='sos')
    return signal.sosfilt(sos,rng.normal(0,1,len(t)))
def key(beat,accent=1,pan=0):
    t=time(.072)
    tap=np.sin(TAU*998*t)*np.exp(-t/.006)+.7*np.sin(TAU*1851*t+.7)*np.exp(-t/.0036)
    tap+=noise(t,900,12500)*np.exp(-t/.013)
    add(beat,tap,.105*accent,pan,.16)
def paper(beat,length,gain,pan):
    t=time(length)
    envelope=np.sin(np.pi*t/length)**1.3
    flutter=.35+.65*np.sin(TAU*(18*t+108*t*t))**6
    add(beat,noise(t,730,9800)*envelope*flutter,gain,pan,.20)
def drum(beat,gain):
    t=time(.37)
    phase=TAU*(46*t+46*.04*(1-np.exp(-t/.04)))
    add(beat,(np.sin(phase)*np.exp(-t/.115)+.19*noise(t,90,1400)*np.exp(-t/.006))*(1-np.exp(-t/.0019)),gain,0,.065)
def brush(beat,gain,pan):
    t=time(.19)
    add(beat,(noise(t,1500,11000)*np.exp(-t/.047)+.35*np.sin(TAU*193*t)*np.exp(-t/.057))*(1-np.exp(-t/.002)),gain,pan,.22)

def compose():
    # D add9 – Bm7 – Gmaj9 – Asus4. Suspensions open upward at the reveal,
    # drop to two instruments on the mentor beat, and resolve at the theatre cut.
    roots=[38,35,31,33]
    voicings=[[57,62,64,66],[54,57,61,62],[55,59,62,66],[57,62,64,69]]
    for bar in range(BARS):
        b=bar*4
        h=[0,0,1,1,2,0,3,1,2,0,1,2,3,0,3,1,2,0,1,2,3,2,0,1,2,3,0,2,0][bar]
        notes=voicings[h]
        if bar>=1:
            gain=.054 if bar<5 or 15<=bar<18 else .085
            string_pad(b,notes,4.35 if bar<28 else 3.9,gain,[-.67,-.28,.24,.69])
        if 5<=bar<27:
            bass(b,roots[h],2.4,.26)
            if bar not in (15,16,17,25,26):
                bass(b+2.75,roots[h]+7,.82,.145)
        if 5<=bar<26 and bar not in (15,16,17):
            drum(b,.28 if bar<10 else .40)
            drum(b+2.5,.19)
            brush(b+1,.16,-.13)
            brush(b+3,.18,.13)
            for j in range(8):
                if j in (2,6):continue
                key(b+j/2+(0.028 if j%2 else 0),.26 if j%2 else .43,(-1)**j*.38)
        if 5<=bar<26 and bar not in (15,16):
            step=[0,2,1,3,2,0,3,1] if bar%2==0 else [1,3,2,0,1,2,3,0]
            for j in range(8 if 20<=bar<25 else 4):
                off=j*.5 if 20<=bar<25 else [0,.75,1.75,3][j]
                tine(b+off,notes[step[j]]+12,.068 if j%3 else .089,(j%3-1)*.44,.59)
    melody=[
        (.8,74,.16),(2.5,81,.09),(5,78,.22),(7.5,76,.12),(10,73,.17),(12,74,.19),
        (14.75,69,.15),(17,71,.19),(19,73,.135),
        (20,78,.26),(21.5,81,.16),(23,85,.13),(25,83,.22),(26.5,81,.16),(28,78,.22),
        (31,76,.16),(33,74,.20),(36,78,.19),(38,81,.22),(40.5,83,.15),(42,85,.20),
        (45,81,.21),(48,78,.195),(50.5,76,.15),(52,74,.22),(54,73,.17),(56,76,.20),
        (60,74,.27),(63.5,69,.19),(65,73,.20),(68,74,.23),(70,78,.17),
        (73,81,.22),(75,83,.16),(78,81,.22),(80,78,.17),(82,79,.22),
        (85,83,.16),(86,86,.20),(89,85,.18),(92,81,.23),(95,83,.15),
        (96,86,.24),(98.5,85,.17),(100,81,.2),(103,78,.18),(106,76,.18),
        (108,74,.29),(110,81,.13),(112,78,.23),(112,74,.17),(112,62,.21)]
    for i,(beat,n,gain) in enumerate(melody):
        tine(beat,n,gain,.18*np.sin(i*2.6),1.25 if beat>104 else 1.)
    # Dedicated feeds, relay latches and frame locks.
    paper(.08,.36,.082,-.15)
    for b in [3,4.1,5,9,12,19.5,20,22,24,27,33,38,41.5,45,50,52.8,55,60,65,69,72,74,75,76,77,78.5,82,86,89,92,96,98,106,112]:
        key(b,1.05 if b in [5,20,41.5,55,78.5,112] else .68,np.sin(b)*.47)
    for b,length in [(4.35,.42),(8.4,.25),(11.45,.33),(18.8,.57),(21.4,.22),(26.25,.43),(37.5,.24),(44.5,.30),(59.4,.31),(68.4,.27),(81.4,.31),(85.4,.31),(105,.61),(111,.47)]:
        paper(b,length,.20,np.sin(b)*.52)
    for i in range(11):
        key(19.85-i*.14,.68-i*.038,-.65+i*.08)
    # Seeded diffuse stereo early reflections and a short dark room decay.
    for channel in range(2):
        t=time(1.45)
        ir=noise(t,175,6100)*np.exp(-t/.245)*(1-np.exp(-t/.032))
        ir*=.70/np.linalg.norm(ir)
        for d,a in [(.029,.29),(.047,.18),(.076,.12),(.11,.081)]:
            ir[int((d+.006*channel)*RATE)]+=a
        mix[:,channel]+=signal.fftconvolve(room[:,channel]+.18*room[:,1-channel],ir,mode='full')[:len(mix)]
    sos=signal.butter(2,31,fs=RATE,btype='highpass',output='sos')
    master=signal.sosfilt(sos,mix,axis=0)
    # Let the Foothill wide shot breathe around the presenter and the room.
    beats=np.arange(len(master))/(BEAT*RATE)
    duck=np.interp(beats,[0,14.45,14.8,16.8,17.7,116],[1,1,.40,.40,1,1])
    master*=duck[:,None]
    # Keep the fortissimo attacks linear; leave space for the AAC reconstruction.
    master*=.85/np.max(np.abs(master))
    tail=round(1.35*RATE)
    master[-tail:]*=(.5+.5*np.cos(np.linspace(0,np.pi,tail)))[:,None]
    path=Path(__file__).resolve().parents[1]/'.shots/launch/score.wav'
    path.parent.mkdir(parents=True,exist_ok=True)
    write(path,RATE,np.int16(master*32767))
if __name__=='__main__': compose()

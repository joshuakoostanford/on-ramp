"""Layered sound for the motion proof. Cue times mirror T in proof.js (120 bpm sixteenth grid)."""
import sys, wave, subprocess, numpy as np
from pathlib import Path
SR=48000; DUR=10.0; N=int(SR*DUR); rng=np.random.default_rng(11)
R=Path(sys.argv[1]); OUT=Path(sys.argv[2])
T=dict(slam=.5,lift=.625,dive=1,type=1.25,roll=1.875,land=2.25,out=2.5,row=2.875,punch=3.25,title=3.875,whip=4.5,click=4.75,back=4.9375,fold=5.25,
 edges=[5.5,5.875,6.25,6.5,6.75,6.9375,7.125],press=7.5,rise=7.625,mark=7.75)
mixL=np.zeros(N+SR); mixR=np.zeros(N+SR)
def load(p):
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    a=np.frombuffer(raw,np.float32).astype(np.float64); k=np.flatnonzero(np.abs(a)>.02*np.abs(a).max())
    a=a[max(0,k[0]-48):]; return a/np.abs(a).max()
def put(x,t,g=1,pan=0):
    i=int(t*SR); x=x[:len(mixL)-i]; l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
    mixL[i:i+len(x)]+=x*g*l*1.414; mixR[i:i+len(x)]+=x*g*r*1.414
def env(n,a=.002,d=.2): t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
def lp(x,fc):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/fc)**4),len(x))
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X*(1/(1+(lo/np.maximum(f,1))**4))/(1+(f/hi)**4),len(x))
def kick(f0=150,f1=42,d=.42,g=1):
    n=int(d*SR); t=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-t*28); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*7)*g
def sub(d=1.0,f0=70,f1=30):
    n=int(d*SR); t=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-t*3); return np.tanh(2*np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t*3.2)
def whoosh(d,f0,f1,peak=.6):
    # Band-swept noise: the centre frequency follows the camera's speed.
    n=int(d*SR); x=rng.standard_normal(n); t=np.arange(n)/n; out=np.zeros(n); hop=512
    for i in range(0,n,hop):
        p=i/n; fc=f0*(f1/f0)**p; out[i:i+hop*2]+=bp(x[i:i+hop*2]*np.hanning(len(x[i:i+hop*2])),fc*.6,fc*1.5)
    a=np.where(t<peak,(t/peak)**2.2,((1-t)/(1-peak))**1.6); return out*a
def tone(f,d,dec=.3,h=(1,.5,.25,.12)):
    n=int(d*SR); t=np.arange(n)/SR; return sum(a*np.sin(2*np.pi*f*(k+1)*t) for k,a in enumerate(h))*env(n,.004,dec)
def pluck(f,d=.5):
    n=int(d*SR); t=np.arange(n)/SR; x=np.sign(np.sin(2*np.pi*f*t))*.5+np.sin(2*np.pi*f*t)
    return lp(x*env(n,.003,.11),1800+2500*0)
punch=load(R/'After Eleven - sound edit/Sources/On-Ramp_Carbon-Copy_Director-Audio/One-shots/03_Ticket-punch.wav')
det=load(R/'On-Ramp_Astra_materials/01_Foley/F01_detent_48k.wav')[:int(.35*SR)]
page=load(R/'On-Ramp_Astra_materials/01_Foley/F02_page_48k.wav')
D=R/'On-Ramp_Carbon-Copy_Director-Audio/One-shots'
slide=load(D/'01_Card-slide.wav'); feed=load(D/'02_Feed-roller.wav'); flap=load(D/'04_Split-flap-settle.wav')[:int(.4*SR)]
def fade(x,d): n=min(len(x),int(d*SR)); x=x[:n].copy(); x[-int(n*.3):]*=np.linspace(1,0,int(n*.3)); return x

# Bed: D minor pulse on eighths; filter opens through the UI section and drops out for the hits.
beat=.5; notes={'D2':73.42,'F2':87.31,'A2':110,'C3':130.81,'D3':146.83,'A3':220,'F3':174.61,'D4':293.66,'F4':349.23,'A4':440,'C4':261.63,'E4':329.63,'G3':196}
for i in range(int(7.5/.25)):
    t=i*.25
    if t<1.0 or abs(t-T['click'])<.01: continue
    f=notes['D2'] if (i//8)%2==0 else notes['F2']
    if t>=5.5: f=[notes['D2'],notes['F2'],notes['A2'],notes['C3']][min(3,int((t-5.5)/.5))]
    put(lp(pluck(f*2,.24),600+900*min(1,t/6)),t,.34*(1 if i%2==0 else .7))
for i in range(int(6.25/.125)):
    t=1.25+i*.125
    if t>=7.4: break
    n=int(.05*SR); h=bp(rng.standard_normal(n),7000,14000)*env(n,.001,.012 if i%4!=2 else .035)
    put(lp(h,9000),t,.04*(1 if i%2==0 else .55),pan=.25*(-1)**i)
for t in np.arange(2.5,7.5,.5):
    if abs(t-4.5)<.01: continue
    put(kick(120,45,.3),t,.5)
arp=['D4','F4','A4','D4','C4','E4','A4','F4']
for i in range(int((T['fold']-T['out'])/.125)):
    t=T['out']+i*.125
    put(tone(notes[arp[i%8]]/2,.45,.16,(1,.35,.08)),t,.07,pan=.5*np.sin(i*1.3))

# Warm sustained chord under the interface section so the pulse, foley and accents share one body.
for n_,g,p in (('D2',.16,0),('A2',.13,-.3),('D3',.11,.3),('F3',.09,-.5),('A3',.07,.5)):
    m=int((T['press']-T['land'])*SR); t=np.arange(m)/SR; f=notes[n_]
    x=(np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*f*2.002*t)+.12*np.sin(2*np.pi*f*3.003*t))*np.minimum(t/.5,1)*np.minimum((t[-1]-t)/.08,1)*(1+.25*np.sin(2*np.pi*2*t))
    put(x,T['land'],g,p)
# Opening: the die is already falling, so the whoosh is mid-flight on frame one.
put(whoosh(.62,300,2600,.8),-0.1+.1,.55,-.3); put(kick(170,38,.6),T['slam'],1.0); put(sub(.9),T['slam'],.55)
put(punch,T['slam']-.01,.95); put(fade(page,.5),T['lift'],.5,.2); put(whoosh(.55,500,5000,.75),T['dive']-.2,.5,.2)
# Phrase: a pitched swell under the scrolling type, a detent as 10 rolls to 11.
put(whoosh(1.0,1800,500,.15),T['type'],.3); put(det,T['roll'],.9); put(tone(notes['A3'],.3,.08),T['roll'],.2)
put(flap,T['land'],.7); put(tone(notes['D3'],.9,.35),T['land'],.32); put(kick(110,50,.25),T['land'],.6)
put(whoosh(.45,4000,600,.3),T['out']-.05,.4,-.2)
put(fade(slide,.45),T['row'],.6,-.4); put(det,T['row']+.2,.45,.3)
put(whoosh(.3,600,5200,.8),T['punch']-.08,.6); put(kick(140,48,.35),T['punch']+.18,.75); put(tone(notes['D4'],.7,.25),T['punch']+.18,.22); put(tone(notes['A4'],.7,.25),T['punch']+.18,.14)
put(whoosh(.3,3000,900,.6),T['title']-.05,.4,.4); put(det,T['title']+.2,.4)
put(whoosh(.34,700,6000,.75),T['whip']-.08,.65,.5)
# Join: the loudest moment before the final press. Silence the bed for one sixteenth, then punch + chord.
put(punch,T['click']-.01,1.0); put(kick(180,40,.55),T['click'],1.0); put(sub(.7),T['click'],.4)
for n_,g in (('D3',.3),('A3',.26),('D4',.24),('F4',.2),('A4',.14)): put(tone(notes[n_],1.4,.5),T['click'],g,pan=(.4 if n_ in('F4','A3') else -.3))
put(whoosh(.5,5000,500,.2),T['back']-.03,.4)
# Ticket flips accelerate; each edge-on gets a flap, pitch climbs with the riser.
put(fade(page,.4),T['fold'],.5)
for i,t in enumerate(T['edges']):
    put(flap,t-.015,.55+.05*i,pan=.5*(-1)**i); put(tone(notes['D3']*2**(i/6),.35,.12,(1,.3)),t,.12)
put(whoosh(1.9,300,7000,.96),T['edges'][0],.5); put(fade(feed,1.6),T['edges'][1],.35)
put(whoosh(.36,900,5000,.85),T['press']-.3,.6,.3)
put(punch,T['press']-.01,1.0); put(kick(200,34,.9),T['press'],1.15); put(sub(1.6,80,28),T['press'],.7)
n=int(.5*SR); put(bp(rng.standard_normal(n),200,3000)*env(n,.001,.09),T['press'],.35)
# Wordmark: open D major-add9 pad with a slow tail.
for n_,g,p in (('D2',.34,0),('A2',.26,-.2),('D3',.24,.2),('F3',0,0),('A3',.2,-.5),('D4',.16,.5),('E4',.12,-.3),('A4',.1,.3)):
    if not g: continue
    m=int(2.8*SR); t=np.arange(m)/SR; f=notes[n_]; x=(np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*2.003*t)+.2*np.sin(2*np.pi*f*3.001*t))*np.minimum(t/.12,1)*np.exp(-t/1.2)
    put(x,T['mark'],g*1.7,p)
m=int(2.8*SR); t=np.arange(m)/SR; put(np.sin(2*np.pi*notes['F3']*2**(1/12)*t)*np.minimum(t/.2,1)*np.exp(-t/1.1),T['mark'],.2)
put(whoosh(.7,6000,1500,.3),T['mark'],.22); put(det,T['mark']+.42,.5); put(tone(notes['D4'],.9,.35,(1,.2)),T['mark']+.42,.08)

x=np.stack([mixL[:N],mixR[:N]],1)
# Short room: a few decorrelated early reflections glue the dry layers.
wet=np.zeros_like(x)
for d,g in ((.023,.26),(.037,.22),(.061,.18),(.089,.14),(.127,.11),(.173,.08),(.241,.05)):
    k=int(d*SR); wet[k:,0]+=x[:-k,1]*g; wet[k:,1]+=x[:-k,0]*g
x=x+wet; x=np.tanh(x*.9/np.percentile(np.abs(x),99.9))*.8
x[-int(1.6*SR):]*=(np.linspace(1,0,int(1.6*SR))**1.3)[:,None]
with wave.open(str(OUT),'wb') as w:
    w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR)
    b=(np.clip(x,-1,1)*8388607).astype('<i4'); w.writeframes(b.view(np.uint8).reshape(-1,4)[:,:3].tobytes())
print('wrote',OUT,N/SR)

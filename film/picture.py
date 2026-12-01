"""Picture edit, in beats. Motion is sampled at an exact 30 fps, never wall time."""
import argparse
import json
import math
import subprocess
from PIL import Image, ImageDraw
from camera import Camera, CAM, ROOT, W, H, INK, LIME, PAPER, SAGE, ease, out, mix
from score import BARS

FRAMES = BARS*4*16
class Film:
    def __init__(self,w=W,h=H):
        self.c = Camera(w,h)
        self.meta = json.loads((CAM/'manifest.json').read_text())['plates']
        self.logo = self.c.texture(Image.open(CAM/'wordmark.png').convert('RGBA'))
    def label(self, s, x, y, col=INK, size=22):
        self.c.text(s,x,y,size,col,500,True)
    def reg(self,x,y,col,size=12):
        self.c.rect(x-size,y,2*size,1.5,col)
        self.c.rect(x,y-size,1.5,2*size,col)
    def plate(self,name,x,y,w,angle=0,tilt=(0,0),alpha=1):
        c=self.c;t=c.file(name)
        c.draw(t,x,y,w,w*t.height/t.width,angle=angle,tilt=tilt,alpha=alpha)
    def stock(self,x,y,w,ang=0,reverse=False,offset=0):
        t=self.c.verso if reverse else self.c.recto
        self.c.draw(t,x,y,w,w/8,uv=(offset,0,1,1),angle=ang,mode=4)
    def edge(self,y,b,col,neg=False):
        c=self.c
        for i in range(-1,34):
            x=i*64+(b*16)%64
            c.rect(x,y,18,12,col)
        c.rect(0,y+(-15 if neg else 27),W,1,col,.7)
    def aperture(self, b):
        c=self.c
        c.begin('#0d110f')
        # A backlight shines through a genuine punched cell (along 419, across 3).
        # Feed the stock past the fixed lamp and retreat along the camera axis.
        expose=out(b/.85)
        pull=ease((b-.9)/6.1)
        c.draw(c.white,0,0,W,H,'#b6c29c',alpha=.005+.15*pull,mode=5)
        c.object(x=1152,y=497,dist=mix(1.3,3.24,pull),rot=(0,0,0),
                 focus=(mix(-1.18,-1.75,pull),mix(-1.71,-1.26,pull)),
                 light=.045+expose*.085+.69*pull)
        c.rect(0,0,W,H,'#0c100d',1-expose)
        c.rise('One idea.',81,744,166,(b-1.1)/1.45,PAPER)
        c.path([(91,949),(563,949),(614,898),(834,898)],ease((b-2.1)/4.7),3.5,LIME)
    def rooms(self,b):
        c=self.c
        c.begin(PAPER)
        p=out((b-7.5)/.75)
        jump=out((b-8.65)/1.05)
        dx=60-19*(b-5)-810*jump
        y=160+(1-p)*180
        self.label('NEXT GENERATION FOUNDERS',76,60)
        self.label('DOCUMENTED WORKSHOPS',1565,60,size=20)
        self.edge(y-37,b,INK,True)
        # A traveling contact sheet. Both campuses stay identified on the print.
        images=[('menlo-room',780,'Menlo College'),('foothill-room',1240,'Foothill College'),
                ('foothill-group',1120,'Foothill College')]
        for n,(photo,width,caption) in enumerate(images):
            c.photo(photo,dx,y,width,572,zoom=1.025+(b-5)*.002,fy=.50)
            self.label(caption.upper(),dx+28,y+595,size=22)
            dx+=width+24
        self.edge(y+655,b,INK)
        c.rise('It starts in a room.',68,886,153,(b-5.22)/1.5,INK)
    def after(self,b):
        c=self.c;c.begin('#1d231f')
        x=-(b-12)*6
        w=1050
        # Original workshop photograph travels in its own perforated carrier.
        c.rect(x-60,0,w+120,H,'#e2e4d5')
        for y in range(-38,1140,70):
            c.rect(x+15,y+(b*12)%70,16,25,INK)
            c.rect(x+w+27,y+(b*12)%70,16,25,INK)
        # The presenter fills the first exposure; the wider exposure reveals the tables.
        c.photo('foothill-room',x+50,65,w-36,764,fx=.62,fy=.44,
                zoom=1.84-.025*(b-12) if b<14.8 else 1.004)
        self.label('FOOTHILL COLLEGE  /  NGF WORKSHOP',x+53,951)
        left=1154
        self.label('AFTER THE WORKSHOP',left,163,SAGE)
        c.rise('Who keeps',left,306,127,(b-12.1)/1.25,PAPER)
        c.rise('building?',left,431,155,(b-12.43)/1.4,LIME)
        c.path([(left,714),(1373,714),(1453,634),(1765,634)],ease((b-14.2)/3.4),5,SAGE)
        if b>17.6:
            # A printed diagonal crosses the splice at exactly the reveal downbeat.
            q=ease((b-17.6)/2.4)
            self.stock(mix(-6100,-2700,q),mix(1410,95,q),5780,-.28)
    def reveal(self,b):
        c=self.c;c.begin('#262d27')
        p=out((b-20)/4.45)
        self.label('NEXT GENERATION FOUNDERS',76,72,PAPER)
        self.label('THE TRANSFER',76,991,SAGE)
        c.rise('On-Ramp',71,344,210,(b-21.05)/2,PAPER)
        c.rise('Every idea deserves',78,590,69,(b-22.25)/1.45,SAGE,540)
        c.rise('a way in.',78,658,69,(b-22.5)/1.45,SAGE,540)
        # The macro resolves into a complete object; the reverse carries its own ink.
        c.object(x=mix(970,1474,p),y=mix(520,524,p),
                 dist=mix(2.58,8.38,p),focus=(mix(-.75,0,p),mix(-.33,0,p)),
                 rot=(mix(.19,-.33,p),mix(-.89,-.16,p)+(b-24)*.026,mix(-.16,.32,p)),
                 light=mix(.93,1.12,p))
        self.reg(1830,989,SAGE)
    def maya(self,b):
        c=self.c;c.begin('#d9e1cb')
        p=out((b-27)/1.32)
        self.label('STUDENT STUDIO    /    SYNTHETIC STUDENT',75,80,size=22)
        c.rise('Maya works',71,224,151,(b-27)/1.25)
        c.rise('evenings.',72,365,172,(b-27.26)/1.25)
        c.rise('Her study group needs',77,617,66,(b-28.1)/1.3,INK,540)
        c.rise('to start after her shift.',77,688,66,(b-28.3)/1.3,INK,540)
        # The working intake is photographed on a floating slice of paper.
        c.region=(1022,0,W,H)
        c.rect(1022,0,1000,H,'#e8eadf')
        dx=1090+(1-p)*600
        self.plate('intake',dx,14,1290,tilt=(-.14,.025))
        c.region=(0,0,W,H)
        c.rect(1021,0,2,H,INK,.24)
        if b>29.9:
            q=out((b-29.9)/.85)
            c.region=(mix(1920,0,q),0,W,H)
            c.rect(0,0,W,H,PAPER)
            self.plate('route',-14,-30,1970)
            self.plate('minutes',0,746,1920)
            c.region=(0,0,W,H)
    def route(self,b):
        c=self.c;c.begin(PAPER)
        self.label('ADAPTIVE ROUTE   /   SYNTHETIC STUDENT',72,65)
        changed=b>=34.3
        c.rise('The route changes.' if changed else 'Credits expire.',68,143,125,
               (b-(34.3 if changed else 31))/.8)
        p=out((b-31)/1.25)
        w=mix(2370,3470,p);x=W/2-.36*w
        c.region=(0,312,W,800)
        self.plate('route-after' if changed else 'route-before',x,256,w)
        c.region=(0,0,W,H)
        self.plate('blocker-after' if changed else 'blocker-before',-190,810,3060)
        if not changed:self.cursor(b,'blocker-before',-190,810,3060,31.7,34.3)
    def cursor(self,b,name,x,y,w,start,at):
        # Editorial cursor follows the coordinates measured on the actual control.
        u,v=self.meta[name]['click']; t=self.c.file(name)
        tx,ty=x+w*u,y+w*t.height/t.width*v
        k=out((b-start)/(at-start))
        px,py=tx+(1-k)*147,ty+(1-k)*114
        c=self.c
        c.dot(px,py,14,INK);c.dot(px,py,9,LIME)
        if at-.36<b<at+.05:
            r=9+(at-b)*58
            c.dot(tx,ty,max(3,r),INK,.48);c.dot(tx,ty,7,LIME)
    def build(self,b):
        c=self.c;c.begin('#e6e5d8')
        self.label('NIGHTSHIFT   /   PROTOTYPE DESK',75,77)
        self.label('SYNTHETIC PROJECT',1615,77,size=20)
        if b<41.5:
            c.rise('Build the first version.',68,156,126,(b-38)/.94)
            p=ease((b-38)/3.5)
            w=mix(1720,1865,p);x=mix(99,28,p);y=361
            self.plate('brief',x,y,w)
            if b>39.2:self.cursor(b,'brief',x,y,w,39.3,41.5)
            self.reg(76,980,INK)
        else:
            # The real assembly animation fills the frame as the lens enters the preview.
            i=min(38,int((b-41.5)*16))
            k=out((b-41.5)/1.45)
            x,y,w=mix(64,-810,k),mix(216,130,k),mix(1792,2715,k)
            self.plate('built',x,y,w)
            u,v,z=self.meta['built']['viewport']
            self.plate('build-motion-'+str(i),x+w*u,y+w*v,w*z)
            c.rect(0,0,W,119,'#e6e5d8')
            self.label('NIGHTSHIFT   /   LIVE PROTOTYPE',75,56)
            self.label('SYNTHETIC PROJECT',1615,56,size=20)
    def night(self,b):
        c=self.c;c.begin('#112a1d')
        if b<49.7:
            p=ease((b-45)/4.7)
            w=mix(2170,1970,p)
            self.plate('site',mix(-80,-25,p),mix(8,-414,p),w)
        else:
            # Maintain the exact camera registration across filter and join actions.
            p=out((b-49.7)/1.4)
            w=1900; x=10; y=mix(-414,-530,p)
            name='site' if b<50.35 else 'filtered' if b<52.8 else 'joined'
            self.plate(name,x,y,w)
            if 50.7<b<52.8:self.cursor(b,'filtered',x,y,w,50.75,52.8)
        if b>=49.7:
            p=out((b-49.7)/1.25)
            y=mix(1082,690,p)
            c.rect(0,y,W,H,LIME)
            roll=out((b-52.8)/1.35)
            c.region=(0,y+30,1110,y+320)
            for text,period,delta in [('11:00','PM',-310*roll),('12:15','AM',310*(1-roll))]:
                c.text(text,68,y+52+delta,314)
                c.text(period,858,y+159+delta,123,weight=560)
            c.region=(0,0,W,H)
            c.rect(1122,y+54,2,240,INK,.5)
            if b<52.8:
                c.rise('Shift ends.',1176,y+99,100,(b-49.85)/1.1)
                self.label('NIGHTSHIFT    /    TIME FILTER',1180,y+304)
            else:
                c.rise('Midnight',1176,y+71,97,(b-52.8)/1.1)
                c.rise('writing room.',1176,y+175,97,(b-52.98)/1.1)
                self.label('JOINED    /    SYNTHETIC LISTING',1180,y+304)
    def mentor(self,b):
        c=self.c;c.begin('#13271b')
        self.label('GIVE FORWARD   /   SYNTHETIC STUDENTS',76,74,SAGE)
        c.rise('Maya offers',72,193,156,(b-60)/1.2,PAPER)
        c.rise('to mentor Sam.',70,348,165,(b-60.28)/1.3,LIME)
        y=638
        self.plate('mentor',24,y,1872)
        # Iris follows the route across the actual connected-state drawing.
        xx=mix(31,1925,out((b-60.55)/3.9))
        c.rect(xx,y,1920,max(0,H-y), '#13271b')
        if b>65.45:
            q=ease((b-65.45)/3.55)
            c.object(x=mix(2450,1850,q),y=mix(335,145,q),dist=mix(7.4,5.4,q),
                     rot=(-.36,-.6+q*.52,.38+q*.22),light=1.09)
    def handoff(self,b):
        c=self.c;c.begin('#e0e3d4')
        self.label('CAMPUS STUDIO    /    SYNTHETIC HANDOFF',70,64)
        if b<72:
            c.rise('Avery graduates.',68,147,143,(b-69)/1.0)
        else:
            c.rise('Jordan takes over.',66,143,145,(b-72)/.98)
        names=[(69,'vacant'),(72,'assigned'),(74,'pass1'),(75,'pass2'),(76,'pass3'),(77,'pass4')]
        shot=next(n for t,n in reversed(names) if b>=t)
        p=out((b-69)/1.9)
        w=mix(1635,1700,p);x=(W-w)/2;y=307
        self.plate(shot,x,y,w)
        if 69.9<b<72:self.cursor(b,'vacant',x,y,w,70,72)
        if 72.5<b<74:self.cursor(b,'assigned',x,y,w,72.55,74)
        if b>=78.5:
            # Rack toward the delivered run sheet and the service-restored receipt.
            k=ease((b-78.5)/3.5)
            c.region=(0,300,W,H)
            self.plate('pass4',mix(x,-60,k),mix(y,300,k),mix(w,2000,k))
            c.region=(0,0,W,H)
    def scale(self,b):
        c=self.c
        if b<89:
            c.begin('#182d23')
            # Register the selected Foothill ring on the centre of the run-sheet
            # handoff marker, then dolly out until Menlo enters the same frame.
            u,v=self.meta['network']['click']
            hu,hv=self.meta['pass4']['click']
            old=c.file('pass4')
            tx=-60+hu*2000
            ty=300+hv*2000*old.height/old.width
            m=c.file('network')
            k=ease((b-82)/4.1)
            w=mix(3320,1260,k)
            self.plate('network',mix(tx-u*3320,614,k),mix(ty-v*3320*m.height/m.width,65,k),w)
            c.rise('Campus',64,350,140,(b-83.3)/1.2,PAPER)
            c.rise('network.',65,486,150,(b-83.55)/1.2,LIME)
            if b>=84:
                self.label('MISSION CONTROL',72,215,SAGE)
                self.label('ILLUSTRATIVE NETWORK VIEW',72,941,SAGE)
        elif b<92:
            c.begin('#e6e9df')
            self.label('IMPACT OBSERVATORY    /    SYNTHETIC COHORT',72,71)
            c.rise('Who keeps building?',65,174,146,(b-89)/.85)
            w=2020-(b-89)*28
            self.plate('flow',(W-w)/2,445,w)
        else:
            c.begin('#e5e5d8')
            self.label('FINANCIAL LAB    /    PROJECTED SCENARIO',73,66)
            c.rise('What if a sponsor leaves?',65,168,127,(b-92)/.88)
            self.plate('finance',70,380,1780,tilt=(.04*(1-out(b-92)),0))
    def future(self,b):
        c=self.c;c.begin('#14241a')
        self.label('CONTINUITY SIMULATOR    /    THREE-YEAR PROJECTION',73,65,SAGE)
        if b<98:
            c.rise('Three years later.',64,175,168,(b-96)/.8,PAPER)
            self.plate('horizon',60,475,1800)
            self.plate('worlds',60,750,1800)
        else:
            q=out((b-98)/1.4)
            c.rise('After the',68,231,152,(b-98)/1.1,PAPER)
            c.rise('founders',68,368,160,(b-98.17)/1.1,PAPER)
            c.rise('graduate.',67,513,155,(b-98.34)/1.1,LIME)
            c.rise('Local workshops continue.',74,757,62,(b-99.2)/1.3,PAPER,640)
            c.rise('With cash and volunteer hours.',74,850,45,(b-99.4)/1.3,SAGE,540)
            c.rect(912,181,2,822,SAGE,.45)
            c.region=(910,125,1920,1020)
            self.plate('result',mix(1120,956,q),175,855,tilt=(-.035*(1-q),0))
            c.region=(0,0,W,H)
        if b>=105:
            x=mix(2030,-280,ease(b-105))
            c.rect(x,0,2220,H,'#e5e7da')
            self.stock(x-410,270,4960,-.28)
    def end(self,b):
        c=self.c
        c.begin('#1a201b')
        p=out((b-106)/3.1)
        k=ease((b-109)/3.3)
        if b<112.25:
            c.object(x=mix(995,1440,p)+k*910,y=mix(523,505,p)-k*460,
                     dist=mix(2.7,7.45,p),focus=(mix(.62,0,p),mix(-.40,0,p)),
                     rot=(-.31+.2*k,-.87+1.05*p+.9*k,.07+.20*p+.22*k),light=1.13)
        if b<111.65:
            c.rise('Every campus',69,351,143,(b-106.6)/1.45,PAPER)
            c.rise('is an on-ramp.',69,494,152,(b-106.9)/1.55,LIME)
            self.label('NEXT GENERATION FOUNDERS',75,86,SAGE)
        if b>110.9:
            # The same wordmark contours as the offline launch theatre.
            q=out((b-110.9)/1.15)
            c.rect(0,0,W,H,'#101310',q)
            width=1290; x=(W-width)/2; y=385
            c.region=(x-1,0,x+width*out((b-110.99)/1.45),H)
            c.draw(self.logo,x,y,width,width*296/1880,PAPER)
            c.region=(0,0,W,H)
            c.text('Every campus is an on-ramp.',960,667,69,PAPER,560,align=.5,alpha=out((b-111.65)/1.3))
            c.text('NEXT GENERATION FOUNDERS',960,818,23,SAGE,500,True,align=.5,alpha=out((b-111.9)/1.15))
    def frame(self,f):
        b=f/16
        cuts=((7.5,self.aperture),(12,self.rooms),(20,self.after),(27,self.reveal),(31,self.maya),
              (38,self.route),(45,self.build),(60,self.night),(69,self.mentor),(82,self.handoff),
              (96,self.scale),(106,self.future),(116,self.end))
        next(scene for end,scene in cuts if b<end)(b)
        return self.c.pixels()

def render(args):
    film=Film(args.width,round(args.width*9/16))
    if args.board:
        beats=[2.8,6.8,10.6,14.9,19.55,21.7,25.5,30,34,36.5,39.8,41.8,43.1,46,51.8,57.5,63,68.7,70.5,73,78.3,84,87.7,90.8,94.5,97.5,102,108.9,114]
        width=360;height=203
        board=Image.new('RGB',(width*4,math.ceil(len(beats)/4)*(height+22)), '#111511')
        draw=ImageDraw.Draw(board)
        for i,b in enumerate(beats):
            im=Image.fromarray(film.frame(round(b*16))).resize((width,height),Image.Resampling.LANCZOS)
            x=i%4*width;y=i//4*(height+22);board.paste(im,(x,y))
            draw.text((x+6,y+height+3),f'{b*16/30:05.2f} s',fill='white')
        board.save(args.board)
        return
    dest=ROOT/'public/film/on-ramp-launch.mp4' if not args.output else args.output
    (ROOT/'public/film').mkdir(parents=True,exist_ok=True)
    cmd=['ffmpeg','-hide_banner','-loglevel','warning','-y','-f','rawvideo','-pixel_format','rgb24',
         '-video_size',f'{film.c.w}x{film.c.h}','-framerate','30','-i','pipe:0','-i',str(CAM/'score.wav'),
         '-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
         '-c:v','libx264','-preset','fast','-crf','17','-threads','2','-profile:v','high','-level','4.1',
         '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-g','60',
         '-af','volume=-0.25dB','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart',
         '-metadata','title=On-Ramp — The Transfer','-metadata','artist=Next Generation Founders',str(dest)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    try:
        for i in range(FRAMES):
            proc.stdin.write(film.frame(i).tobytes())
            if i%240==0:print(f'{i}/{FRAMES}',flush=True)
    finally:
        proc.stdin.close()
    if proc.wait():raise RuntimeError('Encoder failed')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--board');p.add_argument('--output');p.add_argument('--width',type=int,default=1920)
    render(p.parse_args())

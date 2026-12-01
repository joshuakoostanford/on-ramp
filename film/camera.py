"""Offline camera and print compositor. Layout units are 1920 x 1080."""
from functools import lru_cache
from io import BytesIO
from pathlib import Path
import math
import moderngl as gl
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
CAM = ROOT / '.shots' / 'launch'
W, H = 1920, 1080
INK, PAPER, LIME, SAGE = '#14231b', '#efefe5', '#dceb89', '#a7b8a3'
DARK, MUTED = '#0b150f', '#8c9a8b'
def clip(x): return max(0, min(1, x))
def ease(x):
    x = clip(x)
    return x*x*(3-2*x)
def out(x): return 1 - (1-clip(x))**3
def mix(a,b,k): return a+(b-a)*k
def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (1,3,5))

QUAD_VERTEX = """#version 330
in vec2 pos;
uniform vec4 box, uvbox;
uniform float spin;
uniform vec2 tilt;
out vec2 uv;
out vec2 local;
out vec2 screen;
void main(){
    vec2 d=(pos-.5)*box.zw;
    float c=cos(spin),s=sin(spin);
    float depth=1.+dot(d,tilt)/2200.;
    screen=box.xy+.5*box.zw+mat2(c,s,-s,c)*d/depth;
    gl_Position=vec4((screen/vec2(960.,-540.)+vec2(-1,1))*depth,0,depth);
    uv=uvbox.xy+pos*uvbox.zw;local=pos;
}"""
QUAD_FRAGMENT = """#version 330
in vec2 uv,local,screen;
uniform sampler2D plate;
uniform vec4 tint,crop;
uniform int mode;
out vec4 pixel;
void main(){
    if(screen.x<crop.x||screen.y<crop.y||screen.x>crop.z||screen.y>crop.w)discard;
    vec4 c=texture(plate,uv)*tint;
    if(mode==1) {
        float dist=length(local-.5);
        c.a*=1.-smoothstep(.5-fwidth(dist),.5,dist);
    }
    if(mode==2) {
        float light=dot(c.rgb,vec3(.22,.66,.12));
        c.rgb=mix(c.rgb,vec3(light),.32);
        c.rgb=mix(vec3(.03,.07,.045),c.rgb,.96)*vec3(1.02,1.,.965);
    }
    if(mode==3) {
        float grain=texture(plate,uv).r-.5;
        float vignette=pow(length((local-vec2(.55,.43))*vec2(.91,1.)),1.6);
        c=vec4(tint.rgb*(1.055-vignette*.13)+grain*.016,tint.a);
    }
    if(mode==4){
        float v=min(uv.y,1.-uv.y);
        if(v>.049 && v<.097 && fract(72.*uv.x)>.25 && fract(72.*uv.x)<.625)discard;
    }
    if(mode==5){
        float radius=length((local-vec2(.60,.46))*vec2(1.78,1.));
        float lamp=exp(-radius*radius/max(.001,tint.a));
        c=vec4(tint.rgb*lamp+vec3(.042,.050,.040),1.);
    }
    pixel=c;
}"""
def vertices():
    # Same continuous-feed stock coordinates and punched cells as TransferObject.tsx.
    n,m=576,42
    u,v=np.meshgrid(np.linspace(0,1,n+1),np.linspace(0,1,m+1),indexing='ij')
    a=-.48+2*np.pi*u*1.03
    twist=-.82+2*np.pi*u*.79+.22*np.sin(2*a)
    side=(v-.5)*1.27
    p=np.stack([2.22*np.cos(a)+.45*(u-.5)+np.cos(a)*np.cos(twist)*side,
                1.24*np.sin(a)+.30*np.cos(a)+np.sin(a)*np.cos(twist)*side,
                .58*np.sin(2*a+.2)+1.03*(u-.5)+np.sin(twist)*side+.035*np.sin(v*np.pi)*np.cos(a)],axis=-1)
    normals=np.cross(np.gradient(p,axis=0),np.gradient(p,axis=1))
    normals/=np.linalg.norm(normals,axis=-1)[...,None]
    attr=np.dstack([p,normals,u,v]).astype('f4')
    idx=[]
    for i in range(n):
        for j in range(m):
            if (j in (2,3,38,39)) and 2<=i%8<=4: continue
            k=i*(m+1)+j
            h=k+m+1
            idx.extend((k,h,h+1,k,h+1,k+1))
    return attr, np.array(idx,'u4')

STOCK_VERTEX = """#version 330
in vec3 pos,norm; in vec2 coord;
uniform mat3 rotate;
uniform mat3 lamp;
uniform float lens,depth;
uniform vec2 anchor,target;
out vec3 nrm,local,lightCoord; out vec2 uv;
void main(){
    vec3 p=rotate*pos;
    float z=depth-p.z;
    vec2 xy=(p.xy-target)*lens;
    gl_Position=vec4(xy*vec2(.5625,1)+anchor*z,(z*.99-.6),z);
    nrm=rotate*norm;local=pos;uv=coord;
    lightCoord=(lamp*p)*.5+.5;
}"""
STOCK_FRAGMENT = """#version 330
in vec3 nrm,local,lightCoord; in vec2 uv;
uniform sampler2D recto,verso;
uniform sampler2DShadow shadow;
uniform mat3 rotate;
uniform float light,alpha,cut;
out vec4 color;
void main(){
    if(uv.x>cut)discard;
    vec3 n=normalize(nrm)*(gl_FrontFacing?1.:-1.);
    vec3 c=gl_FrontFacing?texture(recto,vec2(uv.x,1.-uv.y)).rgb:texture(verso,vec2(1.-uv.x,1.-uv.y)).rgb;
    float key=dot(n,normalize(vec3(-.53,.65,.72)));
    float fill=dot(n,normalize(vec3(.67,-.28,.54)));
    float visibility=0.;
    for(int i=0;i<8;i++){
        float ang=float(i)*2.39996;
        vec2 disk=vec2(cos(ang),sin(ang))*sqrt(float(i)+.5)*.0016;
        visibility+=texture(shadow,vec3(lightCoord.xy+disk,lightCoord.z-.003))*.125;
    }
    float shade=.46+(.44*visibility+.04)*max(0.,key)+.13*max(0.,fill)+.055*n.y;
    vec3 p=rotate*local;
    float blade=smoothstep(-1.1,1.2,p.x*.35+p.y+.35);
    shade*=.87+.15*blade;
    float edge=pow(1.-abs(n.z),3.);
    color=vec4((c*shade+vec3(.045,.055,.027)*edge)*light,alpha);
}"""
SHADOW_VERTEX = """#version 330
in vec3 pos;
uniform mat3 transform;
void main(){gl_Position=vec4(transform*pos,1.);}
"""

@lru_cache(None)
def face(weight,mono):
    src=(ROOT/'node_modules/@fontsource/overpass-mono/files/overpass-mono-latin-500-normal.woff2'
         if mono else ROOT/'src/assets/type/bricolage-grotesque-latin-wght-normal.woff2')
    font=TTFont(src)
    if not mono and 'fvar' in font:
        font=instantiateVariableFont(font,{'wght':weight},inplace=True)
    buf=BytesIO()
    font.flavor=None
    font.save(buf)
    return buf.getvalue()

@lru_cache(192)
def font(size,weight,mono):
    return ImageFont.truetype(BytesIO(face(weight,mono)),size)

class Camera:
    def __init__(self, w=W,h=H):
        self.w,self.h=w,h
        self.ctx=c=gl.create_standalone_context(backend='egl')
        self.target=c.simple_framebuffer((w,h), components=3,samples=2)
        self.final=c.simple_framebuffer((w,h),components=3)
        self.quad=c.program(vertex_shader=QUAD_VERTEX,fragment_shader=QUAD_FRAGMENT)
        self.card=c.simple_vertex_array(self.quad,c.buffer(np.array([(0,0),(1,0),(0,1),(1,1)],'f4')),'pos')
        self.white=c.texture((1,1),4,b'\xff'*4)
        noise=np.random.default_rng(29).integers(0,256,(512,512),dtype='u1')
        self.grain=c.texture((512,512),1,noise.tobytes())
        self.grain.repeat_x=self.grain.repeat_y=True
        self.stock=c.program(vertex_shader=STOCK_VERTEX,fragment_shader=STOCK_FRAGMENT)
        pts,ids=vertices()
        self.mesh=c.vertex_array(self.stock,[(c.buffer(pts),'3f 3f 2f','pos','norm','coord')],c.buffer(ids))
        self.shadow_prog=c.program(vertex_shader=SHADOW_VERTEX,fragment_shader='#version 330\nvoid main(){}')
        self.shadow_mesh=c.simple_vertex_array(self.shadow_prog,c.buffer(pts[:,:,:3].copy()),'pos',index_buffer=c.buffer(ids))
        self.shadow_tex=c.depth_texture((1024,1024))
        self.shadow_tex.repeat_x=self.shadow_tex.repeat_y=False
        self.shadow_fbo=c.framebuffer(depth_attachment=self.shadow_tex)
        toward=np.array([-.53,.65,.72])
        toward/=np.linalg.norm(toward)
        right=np.cross([0,1,0],toward);right/=np.linalg.norm(right)
        self.lamp=np.stack([right,np.cross(toward,right),-toward])/3.3
        self.recto=self.file('recto',True)
        self.verso=self.file('verso',True)
        self.region=(0,0,W,H)
        c.blend_func=gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA

    def texture(self,img):
        tex=self.ctx.texture(img.size,len(img.getbands()),img.tobytes(),alignment=1)
        tex.build_mipmaps()
        tex.filter=gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR
        tex.repeat_x=tex.repeat_y=False
        return tex

    @lru_cache(None)
    def file(self,name,press=False):
        if press: path=ROOT/'public/press'/(name+'.webp')
        elif name.startswith('photo/'): path=ROOT/'src/assets/photos'/(name[6:]+'.jpg')
        else: path=CAM/(name+'.png')
        return self.texture(Image.open(path).convert('RGB'))

    @lru_cache(None)
    def letters(self,txt,sz,weight,mono):
        f=font(sz,weight,mono)
        advance=(-.046*sz if not mono else .022*sz)
        xs=[0.]
        for a,b in zip(txt,txt[1:]):
            xs.append(xs[-1]+f.getlength(a+b)-f.getlength(b)+advance)
        im=Image.new('RGBA',(max(1,int(xs[-1]+f.getlength(txt[-1])+16)),int(sz*1.6)+8))
        d=ImageDraw.Draw(im)
        for x,ch in zip(xs,txt):
            d.text((x+5,5),ch,font=f,fill='white',stroke_width=0)
        bb=im.getbbox()
        return self.texture(im.crop(bb))

    def begin(self,color):
        self.target.use()
        self.region=(0,0,W,H)
        self.ctx.enable_only(gl.BLEND)
        self.target.clear(*rgb(color),1)
        self.draw(self.grain,0,0,W,H,color,uv=(0,0,3.75,2.109375),mode=3)
    def draw(self,tex,x,y,w,h,color='#ffffff',alpha=1,uv=(0,0,1,1),angle=0,mode=0,tilt=(0,0)):
        if w<=0 or h<=0 or alpha<=0:return
        q=self.quad
        q['box'].value=(x,y,w,h)
        q['uvbox'].value=uv
        q['spin'].value=angle
        q['tilt'].value=tilt
        q['crop'].value=self.region
        q['mode'].value=mode
        q['tint'].value=(*rgb(color),alpha)
        tex.use(0);q['plate'].value=0
        self.card.render(gl.TRIANGLE_STRIP)
    def rect(self,x,y,w,h,color,alpha=1,angle=0):
        self.draw(self.white,x,y,w,h,color,alpha,angle=angle)
    def dot(self,x,y,r,color,alpha=1):
        self.draw(self.white,x-r,y-r,r*2,r*2,color,alpha,mode=1)
    def line(self,x1,y1,x2,y2,width,color):
        length=math.hypot(x2-x1,y2-y1)
        self.rect((x1+x2-length)/2,(y1+y2-width)/2,length,width,color,angle=math.atan2(y2-y1,x2-x1))
        self.dot(x1,y1,width/2,color);self.dot(x2,y2,width/2,color)
    def path(self,pts,p,width,color):
        lens=[math.dist(a,b) for a,b in zip(pts,pts[1:])]
        left=clip(p)*sum(lens)
        for a,b,seg in zip(pts,pts[1:],lens):
            if left<=0:break
            k=min(1,left/seg)
            self.line(*a,mix(a[0],b[0],k),mix(a[1],b[1],k),width,color)
            left-=seg
    def text(self,txt,x,y,sz,col=INK,weight=720,mono=False,scale=1,alpha=1,align=0):
        tex=self.letters(txt,sz,weight,mono)
        w,h=tex.size
        self.draw(tex,x-align*w*scale,y,w*scale,h*scale,col,alpha)
        return w*scale
    def rise(self,txt,x,y,sz,p,col=INK,weight=720,scale=1):
        prev=self.region
        tex=self.letters(txt,sz,weight,False)
        ht=tex.height*scale
        self.region=(max(x-4,prev[0]),max(y-1,prev[1]),prev[2],min(y+ht+2,prev[3]))
        self.text(txt,x,y+(1-out(p))*(ht+5),sz,col,weight,scale=scale)
        self.region=prev
    def photo(self,name,x,y,w,h,fx=.5,fy=.5,zoom=1):
        tex=self.file('photo/'+name)
        sx,sy=tex.size
        a=max(w/sx,h/sy)*zoom
        uw,uh=w/(sx*a),h/(sy*a)
        self.draw(tex,x,y,w,h,uv=((1-uw)*fx,(1-uh)*fy,uw,uh),mode=2)
    def image(self,name,x,y,w):
        tex=self.file(name)
        self.draw(tex,x,y,w,w*tex.height/tex.width)
    def object(self,*,x=980,y=540,dist=6.8,rot=(-.32,-.28,.27),focus=(0,0),light=1.,cut=1.):
        c=self.ctx; p=self.stock
        rx,ry,rz=rot
        def axis(a,i,j):
            m=np.eye(3); m[i,i]=m[j,j]=math.cos(a);m[j,i]=math.sin(a);m[i,j]=-math.sin(a)
            return m
        rotation=axis(rz,0,1)@axis(ry,2,0)@axis(rx,1,2)
        self.shadow_fbo.use()
        self.shadow_fbo.clear(depth=1)
        c.enable_only(gl.DEPTH_TEST)
        self.shadow_prog['transform'].write((self.lamp@rotation).T.astype('f4').tobytes())
        self.shadow_mesh.render()
        self.target.use()
        p['lamp'].write(self.lamp.T.astype('f4').tobytes())
        self.shadow_tex.use(2);p['shadow'].value=2
        p['rotate'].write(rotation.T.astype('f4').tobytes())
        p['anchor'].value=(x/960-1,1-y/540)
        p['depth'].value=dist;p['lens'].value=3.5;p['target'].value=focus
        p['light'].value=light;p['alpha'].value=1.;p['cut'].value=cut
        self.recto.use(0);self.verso.use(1);p['recto'].value=0;p['verso'].value=1
        c.enable_only(gl.DEPTH_TEST)
        self.mesh.render()
        c.enable_only(gl.BLEND)

    def pixels(self):
        self.ctx.copy_framebuffer(self.final,self.target)
        data=self.final.read(components=3,alignment=1)
        return np.frombuffer(data,'u1').reshape(self.h,self.w,3)[::-1]

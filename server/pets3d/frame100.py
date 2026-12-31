# The frame of level 100: gold ring, laurels, crown, diamonds and the number. python frame100.py [samples] [pixels] -> f100.png
import sys; ARG=sys.argv[1:]; sys.argv=['props.py','none']
exec(open('props.py').read().split("w=sys.argv[1]")[0])
SMP=int(ARG[0]) if ARG else 96; RES=int(ARG[1]) if len(ARG)>1 else 840
sc=reset()
for o in list(bpy.data.objects):
    if o.type=='LIGHT': bpy.data.objects.remove(o)
b=sc.world.node_tree.nodes['Background']; b.inputs[0].default_value=(1.,.86,.66,1); b.inputs[1].default_value=.42
gold=mat('gold',C('#ffc23d'),.2,metal=1.); deep=mat('deep',C('#c47a12'),.3,metal=1.); pale=mat('pale',C('#ffe9a8'),.14,metal=1.); ruby=mat('ruby',C('#d3123e'),.06,1); blue=mat('blue',C('#1c46d8'),.06,1); pearl=mat('pearl',C('#fff6ec'),.18,1); vel=mat('vel',C('#7a1230'),.6,.3)
dia=mat('dia',C('#dff6ff'),.02,1,metal=.55,emit=.35)
I=np.eye(3); CX,CZ=0.,-.03; R0=.402
def ring(r,rad,m,y=0,n=200): a=np.linspace(0,2*np.pi,n); tube(np.stack([CX+np.cos(a)*r,np.full(n,y),CZ+np.sin(a)*r],1),rad,m)
ring(R0+.034,.03,gold); ring(R0+.004,.011,pale,-.022); ring(R0+.07,.011,pale,-.018); ring(R0+.034,.006,deep,-.031)
at=lambda deg,r:(CX+math.sin(math.radians(deg))*r,CZ+math.cos(math.radians(deg))*r)
def gem(x,z,s,m,y=-.045,rz=0.): # a brilliant seen from above: table, crown facets
    n=8; a=np.arange(n)*2*np.pi/n+rz+np.pi/8; out=np.stack([x+np.cos(a)*s,np.full(n,y),z+np.sin(a)*s],1); a2=a+np.pi/n; mid=np.stack([x+np.cos(a2)*s*.72,np.full(n,y-s*.3),z+np.sin(a2)*s*.72],1); tab=np.stack([x+np.cos(a)*s*.45,np.full(n,y-s*.44),z+np.sin(a)*s*.45],1)
    v=np.concatenate([out,mid,tab,[[x,y-s*.44,z]]]); f=[]
    for i in range(n):
        j=(i+1)%n; f+=[[i,j,n+i],[n+i,j,n+j],[n+i,n+j,2*n+j],[2*n+i,n+i,2*n+j],[2*n+i,2*n+j,3*n]]
    me=bpy.data.meshes.new('g'); me.from_pydata([tuple(q) for q in v],[],f); me.materials.append(m); o=bpy.data.objects.new('g',me); sc.collection.objects.link(o)
    aa=np.linspace(0,2*np.pi,28); tube(np.stack([x+np.cos(aa)*s*1.05,np.full(28,y+.003),z+np.sin(aa)*s*1.05],1),s*.17,pale)
    for i in range(4): e=np.pi/4+i*np.pi/2; ball(V(x+math.cos(e)*s*1.02,y-s*.12,z+math.sin(e)*s*1.02),(s*.17,)*3,gold,None,I,10)
for i in range(72): # pearls all round, gems between
    x,z=at(i*5+2.5,R0+.036); ball(V(x,-.034,z),(.0075,)*3,pearl if i%2 else pale,None,I,12)
for d,s,m in((38,.021,dia),(62,.024,ruby),(90,.026,dia),(118,.024,blue)):
    for g in(-1,1): x,z=at(g*d,R0+.036); gem(x,z,s,m,-.04)
def leaf(x,z,deg,L,wd,m,y=0): # a bent leaf with a rib
    n,k=9,14; t=np.linspace(0,1,k); q=np.linspace(-1,1,n); a=math.radians(deg); ux,uz=math.sin(a),math.cos(a); vv=[]
    for T in t:
        w_=wd*math.sin(math.pi*T**.8)**.9*(1-.15*T); bend=.16*L*T*T
        for Q in q: px=Q*w_+bend; pz=T*L; vv.append([x+ux*pz+uz*px,y-.02*math.sin(T*math.pi)-.012*(1-Q*Q)+.006*(abs(Q)<.13),z+uz*pz-ux*px])
    f=[[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j] for i in range(k-1) for j in range(n-1)]; addmesh(np.array(vv),np.array(f),m)
def mirror(fn): fn(1); fn(-1)
# laurels climbing from the number up both sides
for g in(-1,1):
    for i in range(12):
        d=150-i*9.6; x,z=at(g*d,R0+.088); s=1-.028*i
        leaf(x,z,g*(d-48),.125*s,.026*s,gold if i%2 else pale,.0); x2,z2=at(g*(d-4),R0+.06); leaf(x2,z2,g*(d-82),.12*s,.024*s,deep if i%3==1 else gold,.02)
        if i%3==1: x3,z3=at(g*(d-9),R0+.112); ball(V(x3,-.012,z3),(.0115,)*3,ruby,None,I,14)
# crown
cz=CZ+R0+.052; W=.17
def crownpt(u): return V(u*W,-.05-.035*(1-u*u),cz+.018*u*u)
tube(np.array([crownpt(u) for u in np.linspace(-1,1,40)]),.017,gold); tube(np.array([crownpt(u)+V(0,-.004,.03) for u in np.linspace(-1,1,40)]),.008,pale); tube(np.array([crownpt(u)+V(0,-.004,-.022) for u in np.linspace(-1,1,40)]),.008,pale)
us=np.linspace(-1,1,121); hh=[.052+.078*(abs(math.cos(u*math.pi*2))**1.4)*(1.18-.3*abs(u)) for u in us]
vv=np.concatenate([[crownpt(u)+V(0,.004,.02),crownpt(u)+V(u*.03,.004,.02+h)] for u,h in zip(us,hh)]); addmesh(vv,np.array([[2*i,2*i+2,2*i+3,2*i+1] for i in range(120)]),gold)
tube(np.array([crownpt(u)+V(u*.03,.0,.02+h) for u,h in zip(us,hh)]),.0068,pale)
ball(V(0,.03,cz+.055),(.15,.04,.075),vel,None,I,40)
for u,s,m in((-1,.013,pearl),(-.5,.017,pearl),(0,.021,ruby),(.5,.017,pearl),(1,.013,pearl)): h=.052+.078*(1.18-.3*abs(u)); p=crownpt(u)+V(u*.03,-.002,.02+h+s*.7); ball(p,(s,)*3,m,None,I,24)
for u,s,m in((-.76,.012,blue),(-.4,.014,dia),(0,.024,dia),(.4,.014,dia),(.76,.012,blue)): p=crownpt(u); gem(p[0],p[2]+.004,s,m,p[1]-.016)
for u in(-.5,.5): p=crownpt(u); gem(p[0]+u*.012,p[2]+.075,.013,ruby,p[1]-.004)
gem(0,cz+.085,.017,blue,-.09)
# ribbon and the number
bz=CZ-R0-.06
rb=mat('rb',C('#b80d38'),.38,.5,emit=.06); rd=mat('rd',C('#94102f'),.5,emit=.05)
def band(x0,x1,z0,hh,curve,m,y,cut=False):
    n=40; x=np.linspace(x0,x1,n); c=[z0+curve*(q/.3)**2 for q in x]; vv=np.concatenate([[[q,y-.02*math.cos(q*5),k-hh],[q,y-.02*math.cos(q*5),k+hh]] for q,k in zip(x,c)]); addmesh(vv,np.array([[2*i,2*i+2,2*i+3,2*i+1] for i in range(n-1)]),m)
    for s in(-1,1): tube(np.array([[q,y-.02*math.cos(q*5)-.003,k+s*hh*.9] for q,k in zip(x,c)]),.0045,gold)
for g in(-1,1):
    vv=np.array([[g*.2,-.02,bz+.075],[g*.2,-.02,bz-.02],[g*.39,.0,bz+.045],[g*.345,-.004,bz+.098],[g*.4,.0,bz+.145]]); me=bpy.data.meshes.new('t'); me.from_pydata([tuple(q) for q in vv],[],[[0,1,2,3],[0,3,4]] if g>0 else [[3,2,1,0],[4,3,0]]); me.materials.append(rd); o=bpy.data.objects.new('t',me); sc.collection.objects.link(o)
band(-.265,.265,bz,.054,.03,rb,-.055)
cu=bpy.data.curves.new('n','FONT'); cu.body='100'; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.size=.205; cu.extrude=.016; cu.bevel_depth=.0065; cu.bevel_resolution=4; cu.offset=.004
import glob
for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',*glob.glob('/usr/share/fonts/**/*Serif*Bold.ttf',recursive=True)):
    try: cu.font=bpy.data.fonts.load(f); break
    except Exception: pass
o=bpy.data.objects.new('n',cu); sc.collection.objects.link(o); o.rotation_euler=(math.pi/2,0,0); o.location=(0,-.115,bz+.006); cu.materials.append(mat('num',C('#ffefb0'),.28,.6,metal=.55,emit=.22))
o2=o.copy(); o2.data=cu.copy(); o2.data.offset=.013; o2.data.extrude=.008; o2.data.materials.clear(); o2.data.materials.append(deep); o2.location=(0,-.095,bz+.006); sc.collection.objects.link(o2)
for g in(-1,1): gem(g*.222,bz+.017,.018,dia,-.082)
def area(loc,to,e,sx,sy,col): l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.energy=e; l.size=sx; l.size_y=sy; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-1.2,-1.6,1.5),(0,0,0),26,.7,.7,(1,.96,.88)); area((1.5,-1.2,.3),(0,0,0),11,.25,1.4,(1,.8,.5)); area((0,-1.9,-1.3),(0,0,0),7,1.4,.25,(1,.72,.6)); area((-.2,-2.6,.4),(0,0,0),12,.3,.9,(1,1,1)); area((.3,.9,1.6),(0,0,.3),12,1.2,.3,(.8,.9,1))
cam=sc.camera; cam.data.type='ORTHO'; cam.data.ortho_scale=1.26; cam.data.shift_x=cam.data.shift_y=0; cam.location=(0,-8,0); cam.rotation_euler=(math.pi/2,0,0)
sc.cycles.samples=SMP; sc.cycles.max_bounces=8; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=RES; sc.render.resolution_percentage=100; sc.render.filepath='f100.png'; bpy.ops.render.render(write_still=True)

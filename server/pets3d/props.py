import sys; sys.path.insert(0,'.')
from kinds import *
from mathutils import Vector
def box(c,s,m,bev=.02,rotz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rotz)); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); b=o.modifiers.new('b','BEVEL'); b.width=min(bev,min(s)*.45); b.segments=4; o.data.materials.append(m); bpy.ops.object.shade_smooth(); w=o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def lathe(prof,c,m,n=64,colf=None):
    a=np.linspace(0,2*np.pi,n,endpoint=False); v=np.concatenate([np.stack([np.cos(a)*r,np.sin(a)*r,np.full(n,z)],1) for r,z in prof]); f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(prof)-1) for j in range(n)]; return addmesh(v+V(*c),np.array(f),m,colf(v) if colf else None)
def shot(path,scale,cz,res,smp,az=50,el=9,resy=None,transparent=True):
    sc=bpy.context.scene; sc.cycles.samples=smp; aim(sc,scale,cz,0,res,az,el); sc.render.film_transparent=transparent
    if resy: sc.render.resolution_y=resy
    sc.render.filepath=path; bpy.ops.render.render(write_still=True)
def egg(kind,tier):
    reset(); base,deep,mk=[('#fff4e2','#f3d3a8','#c98a52'),('#e4fbec','#8fdcb4','#2f9a70'),('#e2edff','#86aef5','#3f66cf'),('#fff0b0','#ffb52e','#e0641a')][tier]
    n1,n2=420,640; u=np.linspace(.0001,np.pi-.0001,n1); w=np.linspace(0,2*np.pi,n2,endpoint=False); z=-np.cos(u); r=np.sin(u)*(1-.17*z); X=np.outer(r,np.cos(w)).ravel()*.4; Y=np.outer(r,np.sin(w)).ravel()*.4; Z=np.repeat(z*.52+.52,n2); v=np.stack([X,Y,Z],1); i,j=np.meshgrid(np.arange(n1-1),np.arange(n2),indexing='ij'); f=np.stack([i*n2+j,i*n2+(j+1)%n2,(i+1)*n2+(j+1)%n2,(i+1)*n2+j],-1).reshape(-1,4)
    c=mix(np.tile(C(deep),(len(v),1)),np.tile(C(base),(len(v),1)),st(Z,.0,.9)); rs=np.random.RandomState(kind+3)
    a0=math.radians(-50); spots=[(-.52,.30,.12),(.5,.24,.1),(.1,.5,.13),(-.42,.74,.095),(.62,.62,.09),(.12,.88,.07),(-1.2,.55,.1),(1.25,.45,.1),(2.2,.4,.12),(3.1,.6,.12),(-2.2,.7,.1),(-.05,.12,.08)]
    m=np.zeros(len(v)); th=np.arctan2(Y,X)
    for a,zc,s in spots:
        d=(th-(a0+a)+np.pi)%(2*np.pi)-np.pi; ss=np.sin(np.arccos(np.clip((zc-.52)/.52,-1,1)))*.4; p=d*ss/s; q=(Z-zc)/s; D=lambda x,y,rx,ry:st(np.hypot((p-x)/rx,(q-y)/ry),1.08,.94)
        if kind==4: a5=np.arctan2(p,q); k=st(np.hypot(p,q)-(.62+.34*np.cos(a5*5)),.05,-.05)
        elif kind<2: k=np.max([D(0,-.25,.5,.4),D(-.52,.28,.17,.22),D(-.19,.52,.17,.23),D(.19,.52,.17,.23),D(.52,.28,.17,.22)],0)
        elif kind==2: k=np.max([D(0,-.25,.48,.42),D(-.22,.42,.17,.46),D(.22,.42,.17,.46)],0)
        else: k=st(np.abs(p)-.42*np.sqrt(np.clip(1-q*q,0,1))*np.clip(1-.45*q,0,2),.03,-.03)*(np.abs(q)<1)*(1-.6*st(np.abs(p),.06,.03))
        m=np.maximum(m,k)
    c=mix(c,np.tile(C(mk),(len(v),1)),m*.92); sp=st(noise(v,120,kind),.95,1.05)*.5; c=mix(c,np.tile(C(mk),(len(v),1)),sp*(m<.1)*.6)
    addmesh(v,f,mat('egg',rough=.32,coat=.6 if tier<3 else 1,attr=True,sss=.12,metal=0 if tier<3 else .35),c); shot(f'g{tier}.png' if kind==4 else f'e{kind}{tier}.png',1.34,.55,288,40)
def bowls():
    for nm,col,w in(('bf','#ff7fa6',0),('bw','#5aa8f5',1)):
        reset(); m=mat('b',C(col),.25,.8); lathe([(0,.0),(.27,.0),(.3,.02),(.25,.2),(.23,.215),(.21,.2),(.23,.1),(0,.08)],(0,0,0),m)
        if w: lathe([(0,.165),(.222,.165)],(0,0,0),mat('w',C('#4fc0f7'),.03,1)); ball(V(.05,-.08,.17),(.03,.045,.004),mat('h',V(1,1,1),.3,emit=1.5),None,np.eye(3),12)
        else:
            rs=np.random.RandomState(2)
            for i in range(150): r=.2*math.sqrt(rs.rand()); a=rs.rand()*6.28; h=.15+.13*(1-(r/.2)**2)*rs.rand(); ball(V(math.cos(a)*r,math.sin(a)*r,h),(.034,.034,.022),mat(f'k{i}',C(['#a8642e','#c98246','#8a4a22'][i%3]),.7),None,rot(rs.rand()*6,rs.rand()*2,rs.rand()*2),10)
        shot(nm+'.png',.76,.16,200,40,50,16)
    reset(); 
    def cf(q): n=len(q); k=st(np.abs(q@(V(.3,-.4,.86)/np.linalg.norm(V(.3,-.4,.86)))),.24,.2); return mix(np.tile(C('#ff4f7a'),(n,1)),np.tile(C('#ffd84a'),(n,1)),k)
    ball(V(0,0,.2),(.2,.2,.2),mat('ba',rough=.3,coat=.6,attr=True),cf,np.eye(3),120); shot('ball.png',.44,.2,120,40)
def room(night):
    sc=reset(); 
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    b=sc.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*((.5,.52,1.) if night else (1,.96,.93)),1); b.inputs[1].default_value=.18 if night else .55
    wall=mat('wall',C('#ffdce6' if not night else '#d8c4f0'),.9); W=8.; D=1.5
    box((0,D+.05,1.6),(W,.1,3.4),wall,.001)
    for i in range(37): box((-3.6+i*.2,D-.004,1.7),(.07,.012,3.1),mat('st',C('#fff1f4' if not night else '#e8daf8'),.9),.001)
    box((0,D-.03,.09),(W,.07,.18),mat('sk',C('#ffffff'),.5),.02)
    rs=np.random.RandomState(1)
    for i in range(17):
        y=D-.12-i*.26; x=-4.2+rs.rand()*.8
        while x<3.8: l=.9+rs.rand()*.6; t=rs.uniform(.85,1.1); box((x+l/2,y,-.03),(l-.012,.25,.06),mat('f',C('#d99a5e')*t,.38,.15),.008); x+=l
    # window
    wx,wz=-1.12,1.42; fr=mat('fr',C('#ffffff'),.4); sky=mat('sky',C('#8fd4ff' if not night else '#1c2660'),.9,emit=1.0 if not night else .55); box((wx,D-.02,wz),(.86,.02,.92),sky,.001)
    if night: ball(V(wx+.2,D-.05,wz+.2),(.1,.012,.1),mat('mo',C('#fff0b0'),.5,emit=2.5),None,np.eye(3),20); [ball(V(wx+a,D-.05,wz+c),(.011,.006,.011),mat('s',V(1,1,1),.5,emit=3),None,np.eye(3),8) for a,c in((-.28,.3),(-.1,.12),(.05,-.2),(-.3,-.1),(.3,-.28))]
    else: [ball(V(wx+a,D-.05,wz+c),(r,.012,r*.7),mat('cl',V(1,1,1),.9,emit=1.),None,np.eye(3),16) for a,c,r in((-.22,.16,.1),(-.1,.2,.13),(.03,.16,.1),(.22,-.02,.09),(.32,.0,.07))]; ball(V(wx,D-.045,wz-.33),(.44,.01,.13),mat('hl',C('#7fd07a'),.9,emit=.6),None,np.eye(3),20)
    for (x,z,a,c) in((wx,wz+.48,1.02,.08),(wx,wz-.48,1.1,.09),(wx-.46,wz,.08,1.),(wx+.46,wz,.08,1.),(wx,wz,.045,.92),(wx,wz,.88,.045)): box((x,D-.07,z),(a,.1,c),fr,.02)
    cu=mat('cu',C('#ff9fbf' if not night else '#b088e0'),.85)
    for sg in(-1,1):
        n=60;x=np.linspace(-.17,.17,n); v=np.concatenate([np.stack([wx+sg*.56+x*(1+.25*(z<.9)),D-.16+.03*np.sin(x*75),np.full(n,z)],1) for z in np.linspace(.86,2.02,12)]); f=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(11) for j in range(n-1)]; addmesh(v,np.array(f),cu)
    tube([V(wx-.85,D-.17,2.03),V(wx+.85,D-.17,2.03)],.022,mat('rod',C('#e0a848'),.3,metal=.6))
    # shelf with toys
    wd=mat('wd',C('#c08048'),.45); box((1.22,D-.16,1.42),(.98,.28,.05),wd,.015)
    for x,h,c in((.84,.27,'#ff7f9f'),(.92,.31,'#6fa8f5'),(.99,.25,'#ffd24a'),(1.06,.29,'#7fcf9a')): box((x,D-.17,1.445+h/2),(.06,.19,h),mat('bk',C(c),.6),.01)
    lathe([(0,0),(.075,0),(.1,.15),(.085,.15),(.07,.1),(0,.1)],(1.55,D-.17,1.445),mat('pt',C('#ee8a5a'),.6)); g=mat('lf',C('#4fb35a'),.45,.2)
    for i in range(11): a=i*2.4; e=.5+.3*(i%3); ball(V(1.55+math.cos(a)*.075,D-.17+math.sin(a)*.06,1.445+.2+.03*(i%4)),(.032,.012,.1),g,None,rot(a,e,0),12)
    # basket bed at the right, rug in front
    n=26; bs=mat('bs',C('#d9a566'),.7)
    for k in range(5): a=np.linspace(0,2*np.pi,80); r=.36+.012*k; tube(np.stack([1.42+np.cos(a)*r*1.1,.75+np.sin(a)*r*.8,np.full(80,.05+k*.058)],1),.034,bs)
    ball(V(1.42,.75,.2),(.36,.26,.1),mat('cs',C('#fff2dd'),.95),None,np.eye(3),30)
    ru=mat('ru',C('#ffb3cb' if not night else '#c9a6ec'),1.); lathe([(0,.03),(1.02,.03),(1.05,.012),(1.05,0)],(0,-.42,0),ru); lathe([(.78,.034),(.86,.034)],(0,-.42,0),mat('r2',V(1,1,1),1.)); rs=np.random.RandomState(4); q=42000; r=1.04*np.sqrt(rs.rand(q)); a=rs.rand(q)*6.283; P=np.stack([np.cos(a)*r,np.sin(a)*r-.42,np.full(q,.03)],1); d=rs.normal(0,.5,(q,3)); d[:,2]=1; ring=(r>.78)&(r<.87); strands(P,d/np.linalg.norm(d,axis=1)[:,None],d/np.linalg.norm(d,axis=1)[:,None],np.full(q,.05),np.full(q,.0045),np.where(ring[:,None],V(1,1,1),C('#ffa3c2' if not night else '#b78ee6'))*rs.uniform(.85,1.05,q)[:,None],hairmat(),3)
    def area(loc,to,e,size,col): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if night: area((1.2,-1.6,3.),(.3,.3,.3),42,.9,(1,.74,.46)); area((wx,D-.4,1.6),(0,-.6,0),10,.7,(.6,.7,1))
    else: area((-1.6,-2.6,3.4),(0,.4,.5),130,1.8,(1,.95,.88)); area((wx,D-.4,1.7),(.2,-.7,0),26,.8,(1,.97,.85))
    cam=sc.camera; cam.data.type='PERSP'; cam.data.lens=50; cam.data.sensor_width=36; p=Vector((0,-6.1,1.62)); t=Vector((0,0,.86)); cam.location=p; cam.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler(); sc.cycles.samples=48; sc.cycles.max_bounces=6; sc.render.film_transparent=False; sc.render.resolution_x=960; sc.render.resolution_y=630; sc.render.filepath='room%d.png'%night; bpy.ops.render.render(write_still=True)
w=sys.argv[1]
if w=='eggs': [egg(4,t) for t in range(4)]
elif w=='bowls': bowls()
else: room(int(w))

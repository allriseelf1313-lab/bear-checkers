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
# ---- places to play outside: garden, beach, snow, cherry trees, camp ----
def fuzz(c,r,c1,c2,n=9000,ln=.09,rad=.011,seed=1,skin=None):
    r=V(*(r if hasattr(r,'__len__') else (r,r,r))); c=V(*c); ball(c,r*.96,skin or mat('fz',C(c1)*.6,.9),None,np.eye(3),24); rs=np.random.RandomState(seed); d=rs.normal(size=(n,3)); d/=np.linalg.norm(d,axis=1)[:,None]; d=d[(d[:,1]<.35)&(d[:,2]>-.6)]; n=len(d); p=c+d*r*.95; k=np.clip(d[:,2]*.5+.5+noise(p,5,seed)*.25,0,1)
    a=d+rs.normal(0,.45,(n,3)); a/=np.linalg.norm(a,axis=1)[:,None]; strands(p,a,a+V(0,0,-.5),rs.uniform(.6,1.2,n)*ln,np.full(n,rad),mix(np.tile(C(c1),(n,1)),np.tile(C(c2),(n,1)),k)*rs.uniform(.88,1.1,n)[:,None],hairmat(),4,.5)
def ground(f,x=7,y0=-3.6,y1=9,n=220):
    X,Y=np.meshgrid(np.linspace(-x,x,n),y0+(y1-y0)*np.linspace(0,1,n)**1.4,indexing='ij'); z,col=f(X.ravel(),Y.ravel()); v=np.stack([X.ravel(),Y.ravel(),z],1); q=[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(n-1) for j in range(n-1)]; return addmesh(v,np.array(q),mat('gr',rough=.95,attr=True),col)
def backdrop(lo,hi,e=1.):
    n=40; z=np.linspace(-1,7,n); v=np.concatenate([np.stack([np.full(n,x),np.full(n,14.),z],1) for x in(-14,14)]); m=mat('sky',rough=1,attr=True); t=m.node_tree; a=[q for q in t.nodes if q.type=='ATTRIBUTE'][0]; b=t.nodes['Principled BSDF']; t.links.new(a.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=e; b.inputs['Specular IOR Level'].default_value=0; t.links.remove(b.inputs['Base Color'].links[0]); b.inputs['Base Color'].default_value=(0,0,0,1)
    k=st(v[:,2],.6,4.2); addmesh(v,np.array([(j,n+j,n+j+1,j+1) for j in range(n-1)]),m,mix(np.tile(C(lo),(2*n,1)),np.tile(C(hi),(2*n,1)),k))
def grass(c1,c2,n=90000,ln=.085,skip=None):
    rs=np.random.RandomState(7); y=-3.2+6.4*rs.rand(n)**1.25; x=rs.uniform(-1,1,n)*(1.5+(y+6)*.42); p=np.stack([x,y,np.zeros(n)],1); 
    if skip is not None: p=p[~skip(p)]
    n=len(p); d=rs.normal(0,.32,(n,3)); d[:,2]=1; k=np.clip(.5+noise(p,2.2,3)*.35+rs.normal(0,.12,n),0,1); strands(p,d,d+rs.normal(0,.35,(n,3)),rs.uniform(.6,1.2,n)*ln,np.full(n,.0062),mix(np.tile(C(c1),(n,1)),np.tile(C(c2),(n,1)),k),hairmat(),3,.2)
def cloud(x,y,z,s,e=.9,c='#ffffff'): m=mat('cl',C(c),1,emit=e*.35); [ball(V(x+a*s,y,z+b*s),(r*s,r*s*.6,r*s*.8),m,None,np.eye(3),20) for a,b,r in((-.7,0,.42),(-.2,.2,.58),(.4,.12,.48),(.85,-.04,.32),(0,-.08,.5))]
def flowers(L,h=.13):
    for i,(x,y,c) in enumerate(L):
        g=mat('st',C('#4fa045'),.7); tube([V(x,y,0),V(x+.01,y,h)],.008,g); m=mat('pe',C(c),.6,sss=.1); t=rot(0,.5,0)
        for k in range(5): a=k*2*math.pi/5+i; o=V(0,math.cos(a)*.034,math.sin(a)*.034)@rot(0,.3,0).T; ball(V(x,y-.01,h)+V(o[1],-.012,o[2]),(.026,.01,.026),m,None,np.eye(3),10)
        ball(V(x,y-.025,h),(.018,.012,.018),mat('ct',C('#ffd23f'),.5),None,np.eye(3),10)
def tree(x,y,h,r,c1,c2,trunk='#8a5a3a',seed=1,ln=.1):
    t=mat('tr',C(trunk),.9); tube([V(x-.03,y,-.05),V(x+.02,y,h*.45),V(x-.02,y,h)],np.array([.13,.095,.07])*r*1.3,t); tube([V(x,y,h*.55),V(x+.35*r,y-.05,h*.95)],np.array([.06,.03])*r*1.3,t); rs=np.random.RandomState(seed)
    for a,b,c,q in((0,0,.35,.62),(-.55,-.1,.08,.5),(.55,-.05,.1,.5),(-.25,-.25,-.02,.42),(.28,-.28,-.05,.42)): fuzz((x+a*r,y+b*r,h+c*r),q*r,c1,c2,7000,ln*r+.02,.012,seed+int(a*9)+9)
def pine(x,y,s,c1='#1f6b52',c2='#3f9a6c',snow=False):
    tube([V(x,y,-.05),V(x,y,.35*s)],.07*s,mat('tr',C('#6a4630'),.9)); m=mat('pi',rough=.95,attr=True)
    for i,(z,r,h) in enumerate(((.25,.52,.62),(.6,.42,.55),(.92,.31,.5))):
        lathe([(r*s*(1-t)**.85+.004,(z+h*t)*s) for t in np.linspace(0,1,14)],(x,y,0),m,48,lambda v,z=z,h=h: mix(np.tile(C(c1),(len(v),1)),np.tile(C('#ffffff' if snow else c2),(len(v),1)),st((v[:,2]/s-z)/h+.09*np.sin(np.arctan2(v[:,1],v[:,0])*7+i),.12 if snow else .1,.22 if snow else .9)))
def place(nm):
    sc=reset()
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    b=sc.world.node_tree.nodes['Background']; rs=np.random.RandomState(5); night=nm=='camp'; one=lambda n,c:np.tile(C(c),(n,1))
    def sun(rx,rz,e,col,soft=.25): l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=col; l.angle=soft; o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=(rx,0,rz)
    b.inputs[0].default_value=(*((.3,.36,.9) if night else (.85,.93,1)),1); b.inputs[1].default_value=.22 if night else .62
    if nm=='garden':
        backdrop('#d8f3ff','#7cc8f7'); sun(.75,-.5,2.6,(1,.95,.85)); hill=lambda x,y:.55*np.exp(-((x+3.2)/2.2)**2-((y-5.5)/1.4)**2)+.75*np.exp(-((x-2.6)/2.6)**2-((y-6.5)/1.5)**2); ground(lambda x,y:(hill(x,y),mix(one(len(x),'#7fc65a'),one(len(x),'#a8dd74'),st(y+noise(np.c_[x,y,x],1.2),0,6))))
        grass('#5fae45','#a4dc6a'); w=mat('w',C('#ffffff'),.5)
        for i in range(19): x=-3.6+i*.4; box((x,2.15,.34),(.13,.05,.68),w,.02); lathe([(.092,0),(0,.1)],(x,2.15,.67),w,4)
        for z in(.22,.5): box((0,2.19,z),(7.6,.04,.08),w,.01)
        tree(-2.35,1.5,1.25,.95,'#3f9a48','#8fd662'); [fuzz((x,1.85,.16),(r,r*.8,r*.8),'#4aa64e','#93d868',6000,.07,.01,int(x*7)+40) for x,r in((1.0,.3),(1.5,.36),(2.5,.33),(-1.1,.27),(-.6,.2))]; cloud(-.4,12,3.1,.8); cloud(3.2,12,3.5,1.); cloud(-4.2,12,3.7,.7)
        flowers([(x,y,c) for x,y,c in((-1.95,.35,'#ff7fae'),(-1.75,.62,'#ffffff'),(-1.5,.9,'#ffb23a'),(1.75,.3,'#b98aff'),(1.95,.62,'#ff7fae'),(1.55,.8,'#ffffff'),(2.2,.95,'#ff7f7f'),(-2.2,.9,'#b98aff'),(1.2,1.2,'#ffb23a'),(-1.0,1.3,'#ff7fae'),(-1.65,-.75,'#ffffff'),(1.7,-.85,'#ff7fae'),(.5,1.45,'#ffffff'))])
    elif nm=='beach':
        backdrop('#e6fbff','#5cc3f5'); sun(.7,-.6,2.9,(1,.93,.8)); sh=lambda x:2.1+.16*np.sin(x*1.3)+.07*np.sin(x*3.1); 
        def f(x,y): e=y-sh(x); c=mix(one(len(x),'#f6dca6'),one(len(x),'#e3bf82'),st(e,-.7,-.1)); c=mix(c,one(len(x),'#ffffff'),st(e,-.1,.0)); c=mix(c,one(len(x),'#7fe3e4'),st(e,.1,.22)); c=mix(c,one(len(x),'#2aa9dd'),st(e,.4,3.2)); wv=st(np.sin(e*7+np.sin(x*2)*.8),.9,1)*st(e,.5,.8); return np.where(e<0,.02*noise(np.c_[x,y,x],5),0),mix(c,one(len(x),'#e8ffff'),wv*.7)*(1+.03*rs.normal(size=len(x)))[:,None]
        ground(f,n=420); cloud(-3.4,12,2.6,.9); cloud(3.6,12,3.2,.8); t=mat('pt',C('#b98a55'),.9); P=[V(-2.45+.32*(k/9)**2,1.45,2.05*k/9) for k in range(10)]; tube(P,np.linspace(.11,.065,10),t); top=P[-1]; g=mat('pl',C('#3fae5a'),.6)
        for i in range(9):
            a=i*2*math.pi/9; d=V(math.cos(a),math.sin(a),0); q=np.linspace(0,1,9); L=np.array([top+d*u*.95+V(0,0,.32*u-.85*u*u) for u in q]); sd=np.cross(d,V(0,0,1)); wd=.15*np.sin(np.pi*np.clip(q*.9+.08,0,1)); v=np.concatenate([L+sd*wd[:,None]-V(0,0,.05),L+V(0,0,.03),L-sd*wd[:,None]-V(0,0,.05)]); fs=[(k*9+j,k*9+j+1,(k+1)*9+j+1,(k+1)*9+j) for k in range(2) for j in range(8)]; addmesh(v,np.array(fs),g)
        [ball(top+V(a,-.1,-.06),(.075,)*3,mat('co',C('#7a4a2a'),.7),None,np.eye(3),16) for a in(-.08,.07)]
        tube([V(2.0,1.0,0),V(1.9,1.0,1.55)],.025,mat('po',V(1,1,1),.4)); n=96; pr=np.linspace(0,1,14); v=np.concatenate([np.stack([1.9+np.cos(np.linspace(0,2*np.pi,n,endpoint=False))*.92*r,1.0+np.sin(np.linspace(0,2*np.pi,n,endpoint=False))*.92*r,np.full(n,1.66-.42*r**1.7)],1) for r in pr]); fs=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(13) for j in range(n)]; an=np.tile(np.arange(n)//12%2,14); addmesh(v,np.array(fs),mat('um',rough=.7,attr=True),np.where(an[:,None]==0,C('#ff6f8f'),V(1,1,1)))
        sd=mat('sd',C('#e9c78a'),1); [lathe([(0,h),(r*.92,h),(r,0)],(x,y,0),sd) for x,y,r,h in((1.25,.75,.17,.26),(1.62,.72,.13,.2),(.95,.78,.12,.18))]; lathe([(.1,0),(0,.16)],(1.25,.75,.26),mat('rf',C('#ff8fab'),.7)); m=mat('sf',C('#ff9a5a'),.8)
        for i in range(5): a=i*2*math.pi/5+.3; tube([V(-1.5,.2,.03),V(-1.5+math.cos(a)*.15,.2+math.sin(a)*.15,.02)],np.array([.045,.015]),m)
        def cf(q): return np.where((np.floor((np.arctan2(q[:,1],q[:,0])+np.pi)/(np.pi/3))%2==0)[:,None],C('#4aa8f5'),V(1,1,1))
        ball(V(-1.15,.95,.2),(.2,.2,.2),mat('bb',rough=.3,coat=.5,attr=True),cf,rot(0,.6,.5),60)
    elif nm=='snow':
        backdrop('#f2f4ff','#a9cdf3'); sun(.85,.5,1.9,(1,.95,.9)); hill=lambda x,y:.6*np.exp(-((x-3)/2.4)**2-((y-5.5)/1.5)**2)+.5*np.exp(-((x+3)/2.6)**2-((y-6)/1.6)**2); ground(lambda x,y:(hill(x,y)+.018*noise(np.c_[x,y,x],2.5),mix(one(len(x),'#ffffff'),one(len(x),'#dfeaff'),st(noise(np.c_[x,y,y],1.6),-.6,.9))))
        [pine(x,y,s,snow=True) for x,y,s in((-2.7,2.2,1.35),(-1.9,3.2,1.2),(2.9,3.,1.4),(.6,4.6,1.15),(-.5,4.2,1.),(2.1,4.4,1.2))]
        w=mat('sn',V(.97,.98,1),.9); x,y=1.75,1.05; [ball(V(x,y,z),(r,r,r*.93),w,None,np.eye(3),32) for z,r in((.3,.34),(.78,.25),(1.15,.185))]; k=mat('k',C('#2a2430'),.5); [ball(V(x+a,y-.175,1.2),(.024,.014,.024),k,None,np.eye(3),10) for a in(-.065,.065)]; tube([V(x,y-.17,1.14),V(x-.05,y-.34,1.12)],np.array([.026,.006]),mat('ca',C('#ff8a2a'),.6)); [ball(V(x,y-.245+.0,z),(.022,.014,.022),k,None,np.eye(3),10) for z in(.72,.84)]
        a=np.linspace(0,2*np.pi,40); r=mat('sc',C('#e8425a'),.9); tube(np.stack([x+np.cos(a)*.17,y+np.sin(a)*.17,np.full(40,.99)],1),.045,r); tube([V(x+.1,y-.17,.97),V(x+.14,y-.26,.72)],.045,r); lathe([(.2,0),(.2,.03),(.12,.035),(.115,.2),(0,.2)],(x,y,1.3),mat('ht',C('#4a5fc0'),.8)); br=mat('br',C('#7a5236'),.9); [tube([V(x+q*.2,y,.85),V(x+q*.52,y-.03,1.05)],.016,br) for q in(-1,1)]
        cloud(-2.6,12,3.4,.9); cloud(2.2,12,3.7,.8); [box((-1.9+i*.0,1.1,.0),(.01,.01,.01),w) for i in(0,)]; [ball(V(px,py,.07),(pr,pr,pr*.8),w,None,np.eye(3),20) for px,py,pr in((-1.7,.7,.15),(-1.45,.8,.12),(-1.58,.74,.1))]
    elif nm=='sakura':
        backdrop('#ffeaf3','#a9d8f7'); sun(.75,-.45,2.4,(1,.93,.88)); ground(lambda x,y:(np.zeros(len(x)),mix(one(len(x),'#8fcf72'),one(len(x),'#c4e79a'),st(y+noise(np.c_[x,y,x],1.2),0,6)))); grass('#74bd58','#bde48a')
        lathe([(3.3*(1-t)**1.35+.32,3.*t) for t in np.linspace(0,1,24)],(1.2,12.5,0),mat('fj',rough=1,attr=True),90,lambda v:mix(one(len(v),'#8aa6dc'),one(len(v),'#ffffff'),st(v[:,2]+.12*np.sin(np.arctan2(v[:,1]-12.5,v[:,0]-1.2)*13),1.75,1.95)))
        [tree(x,y,h,r,'#f58ab5','#ffd3e5','#7a5040',s,.07) for x,y,h,r,s in((-2.3,1.5,1.4,1.05,1),(2.45,1.9,1.45,1.05,2),(-1.1,5.2,1.1,.95,3),(3.4,5.6,1.2,1.,4),(.9,6.2,1.0,.9,5))]
        n=2600; p=np.stack([rs.uniform(-3,3,n),rs.uniform(-2.6,3,n),np.full(n,.07)],1); d=rs.normal(size=(n,3))*V(1,1,.15); strands(p,d,d,np.full(n,.03),np.full(n,.011),np.tile(C('#ffb3cf'),(n,1))*rs.uniform(.9,1.1,n)[:,None],hairmat(),3,.6)
        rd=mat('rd',C('#d8433a'),.5,.2); x,y=.75,3.2; [tube([V(x+q*.62,y,0),V(x+q*.55,y,1.35)],.06,rd) for q in(-1,1)]; box((x,y,1.13),(1.4,.08,.09),rd,.01); box((x,y,1.4),(1.75,.12,.11),rd,.03); box((x,y,1.48),(1.85,.16,.05),mat('dk',C('#3a2a3a'),.6),.02)
        gs=mat('gs',C('#b4b0b8'),.95); u,v2=-1.55,.95; lathe([(0,0),(.17,0),(.17,.06),(.07,.09),(.06,.42),(.15,.46),(.15,.5),(0,.5)],(u,v2,0),gs,6); lathe([(.1,0),(.1,.17)],(u,v2,.5),mat('lt',C('#ffdf9a'),.6,emit=.8),6); lathe([(.24,0),(.1,.13),(.03,.16),(.03,.2),(0,.23)],(u,v2,.67),gs,6)
        flowers([(-1.9,.2,'#ffffff'),(1.8,.4,'#ff8fb8'),(2.05,.75,'#ffffff'),(1.6,-.8,'#ffffff')])
    else:
        backdrop('#5a4fa8','#141a4a',.75); ground(lambda x,y:(.5*np.exp(-((x+2.5)/3)**2-((y-6)/1.5)**2)+.6*np.exp(-((x-3)/2.5)**2-((y-6.5)/1.5)**2),one(len(x),'#3f7a58'))); grass('#2f6b4a','#6aa86a')
        [pine(x,y,s,'#1a4a4a','#3a7a6a') for x,y,s in((-3.0,3.,1.5),(-2.2,4.4,1.4),(3.1,3.2,1.5),(1.1,5.2,1.25),(-.6,5.,1.2),(2.2,4.8,1.35))]
        ball(V(-1.6,12.5,3.55),(.42,.05,.42),mat('mn',C('#fff3c0'),.9,emit=1.6),None,np.eye(3),30); sm=mat('sr',V(1,1,.92),.9,emit=2.2); [ball(V(rs.uniform(-5.5,5.5),12.6,rs.uniform(1.6,4.6)),(q,.02,q),sm,None,np.eye(3),8) for q in rs.uniform(.012,.034,75)]
        # tent
        x,y,h,wd,dp=-1.5,1.5,1.15,.85,1.; tc=mat('tn',C('#ff9a4a'),.85); t2=mat('t2',C('#ffd27a'),.85); A=V(x,y-.5,h);B=V(x,y+dp,h); [addmesh(np.array([A,B,V(x+q*wd,y+dp,0),V(x+q*wd,y-.5,0)]),np.array([(0,1,2,3)]),tc) for q in(-1,1)]; [addmesh(np.array([A,V(x+q*wd,y-.5,0),V(x+q*.3,y-.62,0)]),np.array([(0,1,2)]),t2) for q in(-1,1)]; addmesh(np.array([V(x,y+.4,h),V(x-wd,y+.4,0),V(x+wd,y+.4,0)]),np.array([(0,1,2)]),mat('in',C('#ffcf7a'),.9,emit=.6)); tube([A+V(0,0,-.02),A+V(0,0,.12)],.018,mat('p',C('#7a5236'),.8))
        # fire
        fx,fy=1.45,.95; lg=mat('lg',C('#7a4a2c'),.9); [tube([V(fx+math.cos(a)*.24,fy+math.sin(a)*.24,.05),V(fx-math.cos(a)*.05,fy-math.sin(a)*.05,.2)],.042,lg) for a in np.arange(5)*1.257+.3]; rk=mat('rk',C('#8a8a98'),.95); [ball(V(fx+math.cos(a)*.36,fy+math.sin(a)*.36,.04),(.08,.07,.065),rk,None,rot(a),12) for a in np.arange(10)*.628]
        for r,h,c,e in((.17,.55,'#ff5a1a',2.2),(.12,.42,'#ff9a1f',3.),(.07,.28,'#ffe46a',4.5)): lathe([(r*math.sin(math.pi*min(1,.12+.88*t))**.8*(1-t*.45)+.002,h*t) for t in np.linspace(0,1,18)],(fx,fy-.02*(1/r)*.2,.12),mat('f',C(c),.9,emit=e),24)
        l=bpy.data.lights.new('f','POINT'); l.energy=70; l.color=(1,.56,.22); l.shadow_soft_size=.25; o=bpy.data.objects.new('f',l); sc.collection.objects.link(o); o.location=(fx,fy-.25,.6); sun(.7,.55,.75,(.62,.7,1)); [box((fx+q,fy+.05,.12),(.2,.55,.2),lg,.08,q*.3) for q in(.85,)]
    cam=sc.camera; cam.data.type='PERSP'; cam.data.lens=50; cam.data.sensor_width=36; p=Vector((0,-6.1,1.62)); t=Vector((0,0,.86)); cam.location=p; cam.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler(); sc.cycles.samples=40; sc.cycles.max_bounces=5; sc.render.film_transparent=False; sc.render.resolution_x=960; sc.render.resolution_y=630; sc.render.filepath='s_%s.png'%nm; bpy.ops.render.render(write_still=True)
w=sys.argv[1]
if w=='eggs': [egg(4,t) for t in range(4)]
elif w=='bowls': bowls()
elif w in('0','1'): room(int(w))
else: place(w)

# The living room of the game rooms: python lounge.py <night 0|1> [samples] [scale%]. One metre is 200 px at the back wall; the camera looks straight on from above, so uprights stay upright.
import sys; ARG=sys.argv[1:]; sys.argv=['props.py','none']
src=open('props.py').read().split("w=sys.argv[1]")[0]; exec(src)
night=int(ARG[0]); SMP=int(ARG[1]) if len(ARG)>1 else 64; PCT=int(ARG[2]) if len(ARG)>2 else 100
D,H=9.,3.6; N=lambda a,b:C(b if night else a)
def px(x,y,z): k=200*D/(D+y); return 800+x*k, -120+(H-z)*k
sc=reset()
for o in list(bpy.data.objects):
    if o.type=='LIGHT': bpy.data.objects.remove(o)
b=sc.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*((.42,.44,1.) if night else (1,.96,.93)),1); b.inputs[1].default_value=.18 if night else .36
white=mat('white',C('#ffffff'),.45); wood=mat('wood',C('#c08048'),.4,.2); dark=mat('dark',C('#8a5530'),.45); gold=mat('gold',C('#e0a848'),.28,metal=.7)
I=np.eye(3)
# wall: striped above, panels below
box((0,.05,1.6),(10,.1,3.6),mat('wall',N('#ffdfe8','#cbb8ee'),.92),.001)
st_=mat('st',N('#fff0f4','#d9c9f6'),.92)
for i in range(26): box((-4.6+i*.37,-.004,2.1),(.17,.012,2.6),st_,.001)
pan=mat('pan',N('#fff8f6','#b9a6e2'),.55)
box((0,-.02,.42),(10,.05,.84),pan,.004); box((0,-.05,.87),(10,.1,.06),pan,.015); box((0,-.05,.08),(10,.1,.16),pan,.02)
for i in range(13): box((-4.5+i*.75,-.05,.48),(.6,.03,.5),pan,.02)
box((0,-.08,3.02),(10,.16,.1),pan,.03)
rs=np.random.RandomState(1)
for i in range(30):
    y=-.13-i*.26; x=-5.2+rs.rand()*.8
    while x<5: l=.9+rs.rand()*.6; t=rs.uniform(.86,1.1); box((x+l/2,y,-.03),(l-.012,.25,.06),mat('f',C('#dba263')*t,.36,.18),.008); x+=l
# window over the sofa
wx,wz,ww,wh=0,2.02,2.7,1.3
if night:
    n=40; zz=np.linspace(-.65,.65,n); vv=np.concatenate([[[wx-ww/2,-.02,wz+z],[wx+ww/2,-.02,wz+z]] for z in zz]); f=np.array([[2*i,2*i+1,2*i+3,2*i+2] for i in range(n-1)]); q=np.repeat((zz+.65)/1.3,2)[:,None]; em=mat('sky',rough=1,attr=True); col=(1-q)*C('#6a4bb0')+q*C('#0e1444'); addmesh(vv,f,mat('skyb',C('#23276e'),1,emit=.7))
    ball(V(.75,-.05,2.36),(.16,.012,.16),mat('mo',C('#fff0b0'),.5,emit=2.4),None,I,30)
    for _ in range(46): ball(V(rs.uniform(-1.3,1.3),-.045,rs.uniform(1.75,2.62)),(.009,.005,.009)if rs.rand()<.8 else (.016,.005,.016),mat('s',V(1,1,1),.5,emit=3),None,I,8)
    for cx,cz,r,c in((-.62,2.3,.3,'#ffcf6a'),(.12,2.42,.2,'#ff8fc8'),(-1.05,2.02,.17,'#7fe4ff')): # fireworks, as in the wings' picture
        for i in range(18):
            a=i*2*np.pi/18; c0,s0=math.cos(a),math.sin(a); tube([V(cx+c0*r*.35,-.05,cz+s0*r*.35),V(cx+c0*r,-.05,cz+s0*r)],.007,mat('fw',C(c),.5,emit=4)); ball(V(cx+c0*r,-.05,cz+s0*r),(.014,.006,.014),mat('fe',C('#ffffff'),.5,emit=5),None,I,8)
    for i in range(22): h=rs.uniform(.12,.42); x=-1.3+i*.124; box((x,-.04,1.37+h/2),(.118,.01,h),mat('b',C('#191c4a'),.9),.001); [ball(V(x+rs.uniform(-.04,.04),-.05,1.4+rs.rand()*h*.85),(.009,.004,.009),mat('bl',C('#ffd98a'),.5,emit=3),None,I,6) for _ in range(5)]
else:
    box((wx,-.01,wz),(ww,.02,wh),mat('sky',C('#8fd4ff'),.9,emit=.75),.001)
    for a,c,r in((-.95,.32,.13),(-.8,.38,.17),(-.62,.33,.13),(.5,.2,.12),(.66,.27,.17),(.85,.21,.13),(-.15,.44,.09),(-.05,.46,.11)): ball(V(wx+a,-.05,wz+c),(r,.012,r*.72),mat('cl',V(1,1,1),.9,emit=.8),None,I,16)
    for a,r,h,c in((-.9,.8,.34,'#9be08c'),(.95,.9,.4,'#8bd67f'),(0,1.0,.26,'#74c96e')): tt=np.linspace(0,np.pi,30); vv=np.stack([np.clip(wx+a+np.cos(tt)*r*.75,-1.36,1.36),np.full(30,-.052-.004*abs(a)),1.36+np.sin(tt)*h],1); addmesh(np.concatenate([vv,[[wx+a,-.052-.004*abs(a),1.36]]]),np.array([[30,i,i+1] for i in range(29)]),mat('hl',C(c),.9,emit=.45))
    for x in(-1.1,-.9,-.35,.4,.62,1.12): h=1.55+.07*math.sin(x*9); ball(V(x,-.08,h+.13),(.13,.012,.13),mat('tr',C('#ffb7d3'),.9,emit=.65),None,I,16); box((x,-.075,h-.06),(.03,.01,.2),mat('tk',C('#a9714b'),.9,emit=.3),.002)
for x,z,a,c in((0,wz+.68,ww+.22,.1),(0,wz-.68,ww+.34,.11),(-ww/2-.03,wz,.1,wh+.2),(ww/2+.03,wz,.1,wh+.2),(-.45,wz,.06,wh),(.45,wz,.06,wh),(0,wz+.2,ww,.05)): box((x,-.1,z),(a,.14,c),white,.025)
cu=mat('cu',N('#ff9fbf','#a47fe0'),.85)
for sg in(-1,1):
    n=110;x=np.linspace(-.27,.27,n); v=np.concatenate([np.stack([sg*1.55+x*(1+.22*(z<1.2)),-.24+.045*np.sin(x*62),np.full(n,z)],1) for z in np.linspace(.62,2.84,14)]); f=[(i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j) for i in range(13) for j in range(n-1)]; addmesh(v,np.array(f),cu); tube([V(sg*1.8,-.3,1.42),V(sg*1.55,-.34,1.36),V(sg*1.3,-.3,1.42)],.025,gold)
tube([V(-1.98,-.24,2.86),V(1.98,-.24,2.86)],.03,gold); [ball(V(s*2.02,-.24,2.86),(.06,.06,.06),gold,None,I,16) for s in(-1,1)]
# little bulbs along the ceiling
cs=['#ffd84a','#ff7fae','#7fd8ff','#a8f08a','#ffb066']
P=[V(-4.2+i*.05,-.2,2.93-.14*abs(math.sin((-4.2+i*.05)*1.9))) for i in range(169)]; tube(P,.008,mat('wire',C('#6b4a8a'),.6))
for i in range(4,169,7): ball(P[i]-V(0,.01,.05),(.034,.034,.045),mat('bu',C(cs[i//7%5]),.3,emit=5 if night else 1.2),None,I,12)
# sofa for four
so=mat('so',N('#93aef0','#7f93e6'),.95); sq=mat('sq',N('#a9c0f7','#93a5ee'),.95)
def pillow(c,s,col,rz=0): 
    o=box(c,s,mat('pl',C(col),.95),min(s)*.44,rz); o.rotation_euler=(-.32,0,rz)
box((0,-.62,.2),(3.44,.86,.22),so,.06); box((0,-.3,.55),(3.44,.3,.8),so,.13)
for s in(-1,1): box((s*1.62,-.66,.36),(.3,.98,.56),so,.13)
for i in range(4): box((-1.1+i*.735,-.72,.335),(.72,.74,.19),sq,.085); o=box((-1.1+i*.735,-.44,.66),(.71,.24,.5),sq,.11); o.rotation_euler=(-.12,0,0)
for s in(-1,1):
    for y in(-.3,-1.): lathe([(0,0),(.035,0),(.05,.1),(0,.1)],(s*1.6,y,0),dark,16)
pillow((-1.32,-.66,.6),(.42,.16,.4),'#ff8fb5',.25); pillow((1.32,-.66,.6),(.42,.16,.4),'#ffd45a',-.25)
# an armchair on either side
def chair(cx,rz,c1,c2):
    n0=set(bpy.data.objects); a=mat('ca',C(c1),.95); d=mat('cd',C(c2),.95)
    box((0,0,.2),(.94,.8,.22),a,.06); box((0,.32,.56),(.94,.26,.84),a,.13); o=box((0,-.06,.335),(.6,.7,.19),d,.085); o=box((0,.17,.66),(.62,.2,.48),d,.09); o.rotation_euler=(-.12,0,0)
    for s in(-1,1): box((s*.4,-.04,.37),(.22,.86,.5),a,.1); [lathe([(0,0),(.035,0),(.045,.1),(0,.1)],(s*.36,y,0),dark,16) for y in(-.32,.32)]
    e=bpy.data.objects.new('e',None); sc.collection.objects.link(e)
    for o in set(bpy.data.objects)-n0-{e}: o.parent=e
    e.location=(cx,-1.12,0); e.rotation_euler=(0,0,rz)
chair(-2.33,.22,'#ffb0a0','#ffc8ba'); chair(2.33,-.22,'#8fd3b4','#aee5cb')
# shelf with books, games and toys on the left
X=-3.22; box((X,-.1,1.22),(1.5,.06,2.4),mat('sb',C('#e8c79a'),.6),.01)
for z in(.06,.62,1.14,1.66,2.42): box((X,-.26,z),(1.5,.36,.05),wood,.015)
for s in(-1,1): box((X+s*.74,-.26,1.24),(.05,.36,2.4),wood,.015)
bc=['#ff7f9f','#6fa8f5','#ffd24a','#7fcf9a','#b58af0','#ff9f5a','#5fc8d8','#fff0e0']
for z,x0,x1 in((.645,-.68,.68),(1.165,-.68,.05),(1.685,.12,.68)):
    x=X+x0
    while x<X+x1: w=rs.uniform(.05,.085); h=rs.uniform(.28,.41); box((x+w/2,-.26,z+h/2),(w-.006,.24,h),mat('bk',C(bc[rs.randint(8)]),.6),.012); x+=w
for i,(c,h) in enumerate((('#ff8f5a',.1),('#5a9af0',.08),('#ffd24a',.09))): box((X+.4,-.26,1.165+.05+i*.095),(.44-.04*i,.27,.085),mat('gm',C(c),.55),.012,.06*i)
def bear(c,s,col,em):
    m=mat('be',C(col),.95); l=mat('bm',C(em),.95); k=mat('bk0',C('#2a1a1a'),.2,1); c=V(*c)
    for d,r in(((0,0,.13),(.12,.1,.13)),((0,-.01,.34),(.125,.11,.115)),((-.1,0,.44),(.045,.03,.045)),((.1,0,.44),(.045,.03,.045)),((-.12,-.05,.18),(.045,.05,.08)),((.12,-.05,.18),(.045,.05,.08)),((-.08,-.11,.05),(.05,.08,.05)),((.08,-.11,.05),(.05,.08,.05))): ball(c+V(*d)*s,V(*r)*s,m,None,I,24)
    ball(c+V(0,-.1,.31)*s,V(.055,.04,.042)*s,l,None,I,20); ball(c+V(0,-.14,.325)*s,V(.017,.012,.013)*s,k,None,I,12); [ball(c+V(q,-.105,.365)*s,V(.014,.01,.017)*s,k,None,I,12) for q in(-.05,.05)]
bear((X-.38,-.28,1.685),1.15,'#c98a52','#f6dcb4'); bear((X+.3,-.26,2.445),1.0,'#ffffff','#ffe3ee')
pt=mat('pt',C('#ee8a5a'),.6); lf=mat('lf',C('#4fb35a'),.45,.2)
def plant(x,y,z,s,n=26,big=1.):
    lathe([(0,0),(.1*s,0),(.14*s,.2*s),(.12*s,.2*s),(.1*s,.15*s),(0,.15*s)],(x,y,z),pt)
    for i in range(n): a=i*2.4; e=.25+.75*((i*.618)%1); L=.2*s*big*(1.15-.35*e); p=V(math.cos(a)*math.sin(e)*L*1.1,math.sin(a)*math.sin(e)*L*.8,.2*s+math.cos(e)*L*1.3); ball(V(x,y,z)+p,(.05*s*big**.5,.014*s,.16*s*big),lf,None,rot(a,e,0),12)
plant(X-.45,-.26,2.445,.95); plant(-3.45,-.8,0,1.6,34,1.4)
# fireplace on the right
F=3.2; br=mat('br',C('#fff4ee'),.7); box((F,-.2,.62),(1.5,.4,1.24),br,.02); box((F,-.24,1.28),(1.7,.52,.1),wood,.03); box((F,-.1,2.1),(1.2,.2,1.7),br,.02)
for r in range(6):
    for i in range(8):
        x=F-.72+i*.2+(r%2)*.1; z=.12+r*.19
        if x<F+.74 and not(abs(x-F)<.46 and z<.86): box((x,-.41,z),(.185,.03,.17),mat('bi',C('#f2a58c')*rs.uniform(.88,1.08),.85),.02)
box((F,-.405,.45),(.86,.03,.82),mat('hole',C('#3a1c1c'),.95),.06)
for a,z,rz in((-.12,.12,.12),(.13,.12,-.1),(0,.21,.03)): tube([V(F+a-.2,-.46,z+rz*.3),V(F+a+.2,-.46,z-rz*.3)],.05,dark)
for x,h,w,c,e in((-.17,.34,.1,'#ff7a1a',5),(.0,.5,.14,'#ff8a1f',5),(.17,.36,.1,'#ff7a1a',5),(-.06,.3,.075,'#ffd23b',9),(.08,.27,.07,'#ffd23b',9),(.0,.18,.06,'#fff3b0',12)):
    q=np.linspace(0,1,16); lathe([(w*math.sin(u**.6*math.pi)**.9+.001,u*h) for u in q],(F+x,-.44,.22),mat('fi',C(c),.5,emit=e if night else e*.7),24)
box((F,-.62,.03),(1.5,.5,.06),mat('he',C('#d9c3bd'),.6),.02)
box((F,-.24,1.98),(.78,.05,.62),gold,.03); box((F,-.27,1.98),(.66,.03,.5),mat('pi',C('#bfe6ff'),.7),.005); ball(V(F-.02,-.29,1.88),(.24,.01,.16),mat('p1',C('#ffffff'),.8),None,I,24); [ball(V(F-.02+s*.13,-.292,2.02),(.055,.008,.07),mat('p1',C('#ffffff'),.8),None,I,16) for s in(-1,1)]; [ball(V(F-.02+s*.08,-.302,1.92),(.017,.005,.022),mat('p2',C('#40304a'),.4),None,I,10) for s in(-1,1)]; ball(V(F-.02,-.302,1.87),(.018,.005,.012),mat('p3',C('#ff8fb0'),.5),None,I,10)
for s,h in((-.62,.24),(-.5,.17),(.6,.2)): lathe([(0,0),(.045,0),(.045,h),(0,h)],(F+s,-.28,1.33),mat('cn',C('#fff6e8'),.4,sss=.3),20); ball(V(F+s,-.28,1.33+h+.05),(.018,.018,.04),mat('cf',C('#ffb52e'),.5,emit=9),None,I,10)
bear((F+.38,-.3,1.33),.62,'#ffb3cb','#ffffff')
# lamp, clock, pictures
lx=2.5; lathe([(0,0),(.18,0),(.18,.03),(.03,.05),(.022,1.52),(0,1.52)],(lx,-.4,0),gold,32); lathe([(.29,1.42),(.17,1.86)],(lx,-.4,0),mat('la',C('#ffe9c0'),.9,emit=2.2 if night else .5),40)
for x,z,w,h,c in((-2.16,2.3,.34,.42,'#ffd6e6'),(-2.16,1.78,.3,.3,'#cfe8ff')): box((x,-.03,z),(w,.05,h),wood,.02); box((x,-.06,z),(w-.08,.02,h-.08),mat('q',C(c),.8),.004); ball(V(x,-.075,z-.02),(w*.2,.006,w*.18),mat('qh',C('#ff7fa6' if z>2 else '#ffd24a'),.7),None,I,16)
lathe([(0,0),(.19,0),(.19,.05),(.16,.06),(0,.05)],(0,0,0),gold,40); o=bpy.context.scene.collection.objects[-1] if False else [q for q in bpy.data.objects][-1]; o.rotation_euler=(math.pi/2,0,0); o.location=(2.12,-.02,2.28); ball(V(2.12,-.075,2.28),(.155,.006,.155),mat('cw',C('#fffaf0'),.6),None,I,30); tube([V(2.12,-.09,2.28),V(2.12,-.09,2.39)],.009,dark); tube([V(2.12,-.09,2.28),V(2.2,-.09,2.25)],.009,dark)
# rug
rc=V(0,-2.75,0); A,B=2.05,1.12; q=90000 if PCT>60 else 20000; r=np.sqrt(rs.rand(q)); a=rs.rand(q)*6.283; wob=1+.035*np.cos(a*14); Pp=np.stack([np.cos(a)*r*A*wob,np.sin(a)*r*B*wob+rc[1],np.full(q,.03)],1); d=rs.normal(0,.5,(q,3)); d[:,2]=1; d/=np.linalg.norm(d,axis=1)[:,None]
co=np.tile(N('#ffb3cb','#b996ee'),(q,1)); ring=((r>.8)&(r<.9))|((r>.44)&(r<.5)); co[ring]=V(1,1,1); co[r<.3]=N('#ffd7e4','#d5bdf8'); strands(Pp,d,d,np.full(q,.062),np.full(q,.0058),co*rs.uniform(.86,1.05,q)[:,None],hairmat(),3)
th=np.linspace(0,2*np.pi,100,endpoint=False); vv=np.concatenate([[[0,rc[1],.028]],np.stack([np.cos(th)*A*(1+.035*np.cos(th*14)),np.sin(th)*B*(1+.035*np.cos(th*14))+rc[1],np.full(100,.02)],1)]); addmesh(vv,np.array([[0,1+i,1+(i+1)%100] for i in range(100)]),mat('ru',N('#ffb3cb','#b996ee'),1.))
def area(loc,to,e,size,col): l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
if night: area((-1.,-3.6,4.4),(0,-1.4,.2),150,2.2,(1,.8,.62)); area((lx,-.75,1.6),(lx-.3,-1.5,.2),26,.4,(1,.7,.4)); area((F,-1.,.5),(F-1.,-3.,.1),30,.7,(1,.5,.2)); area((0,-.5,2.2),(0,-3,0),22,2.2,(.55,.62,1))
else: area((-2.4,-5.4,5.2),(0,-.8,.4),235,3.4,(1,.95,.88)); area((0,-.5,2.3),(.2,-3.,0),42,2.4,(1,.97,.86)); area((F,-1.,.5),(F-1,-3,.1),8,.7,(1,.6,.3))
cam=sc.camera; cam.data.type='PERSP'; cam.data.sensor_width=36; cam.data.sensor_fit='HORIZONTAL'; cam.data.lens=36*200*D/1600; cam.data.shift_x=0; cam.data.shift_y=-670/1600; cam.location=(0,-D,H); cam.rotation_euler=(math.pi/2,0,0)
sc.cycles.samples=SMP; sc.cycles.max_bounces=6; sc.render.film_transparent=False; sc.render.resolution_x=1600; sc.render.resolution_y=1100; sc.render.resolution_percentage=PCT; sc.render.filepath='lounge%d.png'%night; bpy.ops.render.render(write_still=True)
print('SEATS',[tuple(round(v) for v in px(-1.1+i*.735,-1.05,.42)) for i in range(4)],[tuple(round(v) for v in px(s*2.25,-1.45,.42)) for s in(-1,1)],'floor back',px(0,-1.3,0))

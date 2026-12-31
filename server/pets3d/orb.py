# The jewel that hides a very good gacha prize. python orb.py [0 rose|1 gold|2 night] [samples] [pixels] -> orb0.png
import sys; A_=sys.argv[1:]; KI=int(A_[0]); SM=A_[1] if len(A_)>1 else '48'; PX=A_[2] if len(A_)>2 else '420'
src=open('frame100.py').read(); head=src[:src.index("for i in range(72):")]; tail=src[src.index("def area("):]
sys.argv=['frame100.py',SM,PX]; exec(head)
mirror_at=lambda d,r:at(d,r)
main,second,glow=[('#ff5fa8','#ffffff','#ffd0ea'),('#ffb21e','#ff3b5c','#fff0b0'),('#4a5cff','#38e8ff','#b8e8ff')][KI]
jewel=mat('jewel',C(main),.05,1,emit=.12); jew2=mat('jew2',C(second),.05,1,emit=.1)
# the crystal: a faceted dome that fills the ring
n=16; rings=[(.415,0.),(.375,-.085),(.29,-.165),(.17,-.215)]; vv=[]; f=[]
for j,(r,y) in enumerate(rings):
    for i in range(n): a=(i+(j%2)*.5)*2*np.pi/n; vv.append([CX+math.cos(a)*r,y,CZ+math.sin(a)*r])
for j in range(3):
    for i in range(n):
        k=(i+1)%n; a,b=j*n+i,j*n+k; c,d=(j+1)*n+i,(j+1)*n+k
        f+=[[a,b,c],[c,b,d]] if j%2==0 else [[a,b,d],[a,d,c]]
f.append([3*n+i for i in range(n)])
cr=bpy.data.materials.new('cr'); cr.use_nodes=True; nt=cr.node_tree; b_=nt.nodes['Principled BSDF']; b_.inputs['Roughness'].default_value=.03; b_.inputs['Metallic'].default_value=.25; b_.inputs['Coat Weight'].default_value=1; b_.inputs['Coat Roughness'].default_value=.02
at_=nt.nodes.new('ShaderNodeAttribute'); at_.attribute_name='col'; nt.links.new(at_.outputs['Color'],b_.inputs['Base Color']); nt.links.new(at_.outputs['Color'],b_.inputs['Emission Color']); b_.inputs['Emission Strength'].default_value=.38
me=bpy.data.meshes.new('d'); me.from_pydata([tuple(q) for q in vv],[],f); ca=me.color_attributes.new('col','FLOAT_COLOR','CORNER'); m0,m1,m2=np.array(C(main)),np.array(C(glow)),np.array(C(second)); rng=np.random.default_rng(4)
for p in me.polygons:
    c=np.mean([me.vertices[i].co[:] for i in p.vertices],0); t=(c[2]-CZ)/.42*.5+.5; w=rng.random(); col=(m0*(1-w*1.3)+m1*w*1.3 if w<.72 else m1*.8+.2) if w>.3 else m0*(.35+1.3*w); col=col*(1-.4*max(0,.5-t))+m2*.12*(1-t)
    if len(p.vertices)>4: col=m0*.8+m1*.1
    for l in p.loop_indices: ca.data[l].color=(*col[:3],1)
me.materials.append(cr); o=bpy.data.objects.new('d',me); sc.collection.objects.link(o)
for i in range(60): x,z=at(i*6+3,R0+.036); ball(V(x,-.034,z),(.0085,)*3,pearl if i%2 else pale,None,I,12)
for i in range(8): x,z=at(i*45,R0+.036); gem(x,z,.036 if i%2==0 else .028,jewel if i%2==0 else dia,-.04)
def leaf(x,z,deg,L,wd,m,y=0):
    n,k=9,14; t=np.linspace(0,1,k); q=np.linspace(-1,1,n); a=math.radians(deg); ux,uz=math.sin(a),math.cos(a); vv=[]
    for T in t:
        w_=wd*math.sin(math.pi*T**.8)**.9*(1-.15*T); bend=.16*L*T*T
        for Q in q: px=Q*w_+bend; pz=T*L; vv.append([x+ux*pz+uz*px,y-.02*math.sin(T*math.pi)-.012*(1-Q*Q)+.006*(abs(Q)<.13),z+uz*pz-ux*px])
    f=[[i*n+j,i*n+j+1,(i+1)*n+j+1,(i+1)*n+j] for i in range(k-1) for j in range(n-1)]; addmesh(np.array(vv),np.array(f),m)
# a golden star with a jewel lies on the crystal, and a crown sits on top
def star5(R1,R2,y,h,m):
    a=np.arange(10)*np.pi/5; P=[[CX+math.sin(q)*(R1 if i%2==0 else R2),y,CZ+math.cos(q)*(R1 if i%2==0 else R2)] for i,q in enumerate(a)]+[[CX,y-h,CZ]]
    me=bpy.data.meshes.new('s'); me.from_pydata([tuple(q) for q in P],[],[[i,(i+1)%10,10] for i in range(10)]); me.materials.append(m); o=bpy.data.objects.new('s',me); sc.collection.objects.link(o); tube(np.array(P[:10]+P[:1]),.0085,pale)
star5(.215,.1,-.225,.07,mat('st',C('#ffd45e'),.22,1,metal=.6,emit=.3)); gem(CX,CZ,.05,jewel if KI!=1 else jew2,-.285)
exec(src[src.index("# crown\n"):src.index("# ribbon and the number")])
# golden rays and leaves all round
for i in range(24):
    d=i*15
    if i in(0,1,23): continue
    x,z=at(d,R0+.06); big=i%6==0
    if big: leaf(x,z,d,.13,.034,gold,.01)
    elif i%2: leaf(x,z,d,.075,.02,pale,.02)
    else: leaf(x,z,d,.1,.024,gold,.015)
    if i%6 in(2,4): x,z=at(d,R0+.17); ball(V(x,0,z),(.012,)*3,jew2,None,I,14)
exec(tail.replace('f100.png',f'orb{KI}.png').replace('ortho_scale=1.26','ortho_scale=1.22').replace("cam.location=(0,-8,0)","cam.location=(0,-8,.012)").replace('area((-.2,-2.6,.4),(0,0,0),12','area((-.2,-2.6,.4),(0,0,0),6').replace('area((-1.2,-1.6,1.5),(0,0,0),26,.7,.7','area((-1.2,-1.6,1.5),(0,0,0),20,.5,.5'))

import numpy as np, bpy, math, sys, os, time
from skimage import measure
V=lambda *a:np.array(a,float)
def ell(p,c,r):
    q=(p-c); r=V(*r); a=np.linalg.norm(q/r,axis=1); b=np.linalg.norm(q/r**2,axis=1)+1e-9; return a*(a-1)/b
def cone(p,a,b,ra,rb):
    a=V(*a);b=V(*b);ba=b-a;h=np.clip(((p-a)@ba)/(ba@ba),0,1);return np.linalg.norm(p-a-h[:,None]*ba,axis=1)-(ra+(rb-ra)*h)
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def rot(yaw=0,pitch=0,roll=0):
    c,s=math.cos,math.sin; Z=np.array([[c(yaw),-s(yaw),0],[s(yaw),c(yaw),0],[0,0,1]]);Y=np.array([[c(pitch),0,s(pitch)],[0,1,0],[-s(pitch),0,c(pitch)]]);X=np.array([[1,0,0],[0,c(roll),-s(roll)],[0,s(roll),c(roll)]]);return Z@Y@X
def hexc(h): h=h.lstrip('#'); c=np.array([int(h[i:i+2],16) for i in(0,2,4)])/255.; return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def mix(a,b,k): k=np.clip(k,0,1)[:,None]; return a*(1-k)+b*k
def st(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise(p,f,seed=0):
    r=np.random.RandomState(seed); o=0
    for i in range(6):
        d=r.normal(size=3); d/=np.linalg.norm(d); o=o+np.sin(p@d*f*(1+r.rand())+r.rand()*6.28)
    return o/3.
# how a form is built: head, legs, length, thickness, neck, eyes, muzzle, chest fur, picture size
FORMS=dict(baby=(1.27,.66,.72,1,-.025,1.06,1,1,1),teen=(1.2,.8,.82,1,0,1,1,1,1),adult=(1.17,.84,.86,1,0,1,1,1,1),big=(1.12,1.1,.94,1.02,.02,.97,1.08,1.25,1.1),full=(1.03,1.32,1.06,1.1,.06,.9,1.22,1.9,1.27))
class Pet:
    def __init__(s,cfg,form='adult',mood='open',walk=None): s.c=cfg; s.form=form; s.mood=mood; s.walk=walk; s.build()
    def build(s):
        c=s.c; baby=s.form=='baby'; k=c['kind']; s.F=F=FORMS[s.form]; hs=F[0]; lg=c.get('leg',1.)*F[1]*(.3 if s.mood=='sleep' else 1)
        L=.40*lg; s.L=L; bz=L+.17; bl=F[2]*c.get('long',1.); fat=c.get('fat',1.)*F[3]
        s.parts=[]; A=lambda n,f,kk=.1:s.parts.append((n,f,kk)); sleep=s.mood=='sleep'; teen=s.form=='teen'
        if k=='bird': return s.bird(A,sleep)
        A('body',lambda p:ell(p,V(.17*bl,0,bz+.02),(.25*bl,.215*fat,.245*fat)))
        A('body',lambda p:ell(p,V(-.22*bl,0,bz-.01),(.27*bl,.235*fat,.25*fat)),.16)
        # legs
        ph=None if s.walk is None else s.walk*math.pi/4; s.ph=ph
        for nm,x,y,q in [('fr',.27*bl,-.125,0),('fl',.27*bl,.125,math.pi),('br',-.33*bl,-.135,math.pi),('bl',-.33*bl,.135,0)]:
            dx=dz=0
            if ph is not None: dx=.14*math.sin(ph+q)*max(lg,.7); dz=.075*max(0,math.cos(ph+q))
            fx=x+dx+(.0 if nm[0]=='f' else -.02); top=V(x,y*.9,bz-.02); foot=V(fx,y,.085+dz); back=nm[0]=='b'
            if back:
                kn=V(x+.05+dx*.4,y*1.08,L*.62+dz*.5); A('leg',lambda p,a=top,b=kn:cone(p,a,b,.17 if k!='bun' else .19,.105),.08); A('leg',lambda p,a=kn,b=foot:cone(p,a,b,.1,.068),.06)
            else: A('leg',lambda p,a=top,b=foot:cone(p,a,b,.115,.07),.08)
            A('paw',lambda p,f=foot:ell(p,f+V(.035,0,-.018),((.115 if k!='bun' or not back else .15),.082,.068)),.04)
        # tail
        T=c.get('tail','long'); tz=bz+.08; tx=-.44*bl
        if T=='long': pts=[V(tx+.06,0,tz),V(tx-.13,0,tz+.02),V(tx-.24,0,tz+.17),V(tx-.24,0,tz+.36),V(tx-.17,0,tz+.5)]; rr=[.06,.055,.052,.05,.042]
        elif T=='brush': pts=[V(tx+.06,0,tz),V(tx-.12,0,tz+.04),V(tx-.22,0,tz+.2),V(tx-.2,0,tz+.38)]; rr=[.055,.075,.085,.04]
        elif T=='curl': pts=[V(tx+.05,0,tz+.03),V(tx-.07,0,tz+.14),V(tx-.05,-.02,tz+.29),V(tx+.09,-.06,tz+.32),V(tx+.16,-.09,tz+.22)]; rr=[.065,.075,.08,.075,.045]
        elif T=='up': pts=[V(tx+.05,0,tz+.03),V(tx-.09,0,tz+.14),V(tx-.15,0,tz+.3),V(tx-.14,0,tz+.44)]; rr=[.055,.048,.042,.03]
        elif T=='pom': pts=[V(tx+.06,0,tz+.02),V(tx-.02,0,tz+.15),V(tx-.03,0,tz+.22)]; rr=[.05,.06,.1]
        else: pts=[V(tx+.03,0,tz-.02),V(tx-.06,0,tz+.03)]; rr=[.07,.085]
        if baby: pts=[pts[0]+(q-pts[0])*.68 for q in pts]
        if s.form in('big','full'): pts=[pts[0]+(q-pts[0])*(1.12 if s.form=='big' else 1.28) for q in pts]; rr=[x*(1.05 if s.form=='big' else 1.15) for x in rr]
        if ph is not None: pts=[q+V(0,.10*(i/(len(pts)-1))**1.5*math.sin(ph),0) for i,q in enumerate(pts)]
        for a,b,ra,rb in zip(pts,pts[1:],rr,rr[1:]): A('tail',lambda p,a=a,b=b,ra=ra,rb=rb:cone(p,a,b,ra,rb),.05)
        s.tail=pts
        # head
        s.H=V(.37*bl+(.1 if sleep else 0),0,bz+.435+F[4]-(.17 if sleep else 0)+(0 if ph is None else .012*math.cos(2*ph))); sad=s.mood=='sad'; s.R=rot(-.5,.02+(.16 if sad else .12 if sleep else 0),.07 if not sad else -.05); s.hs=hs; loc=lambda p:((p-s.H)@s.R)/hs; s.loc=loc
        A('body',lambda p:cone(p,V(.2*bl,0,bz+.08),s.H+V(-.08,0,-.08),.19,.19),.14)
        hr=c.get('head',(.31,.345,.295)); s.hr=hr
        A('head',lambda p:ell(loc(p),V(0,0,0),hr)*hs,.05)
        for sg in(-1,1): A('head',lambda p,sg=sg:ell(loc(p),V(.1,sg*.17,-.1),(.19,.17,.15))*hs,.08)
        mz=c.get('muz',(.24,.1,.085,-.09)); mz=(mz[0]+(F[6]-1)*.13,mz[1]*F[6]**.5,mz[2],mz[3]); s.mz=mz
        A('muz',lambda p:ell(loc(p),V(mz[0],0,mz[3]),(mz[1]+.02,mz[1]*1.15,mz[2]))*hs,.07)
        for sg in(-1,1): A('muz',lambda p,sg=sg:ell(loc(p),V(mz[0]+.035,sg*.05,mz[3]-.012),(mz[1]*.8,.068,mz[2]*.78))*hs,.035)
        E=c['ear']; s.earf=[]
        for sg in(-1,1):
            sd=.34 if sad else 0
            def ear(p,sg=sg):
                q=loc(p)
                if E in('cat','up','big','small'):
                    h={'cat':.27,'up':.25,'big':.36,'small':.17}[E]; w={'cat':.125,'up':.11,'big':.135,'small':.095}[E]; a=.38+sd*1.2; b0=V(-.02,sg*.185,.17); d=V(-.02,sg*math.sin(a),math.cos(a)); q=q-b0; u=q@d; t=np.clip(u/h,0,1); n1=V(1,0,0); v=q@n1; wv=q-u[:,None]*d-v[:,None]*n1; ww=np.linalg.norm(wv,axis=1); rad=w*(1-t)**.75+.012; du=u-np.clip(u,-.06,h); f=np.sqrt(ww**2+(v*2.6)**2+(du*1.3)**2)-rad; hol=np.sqrt(ww**2+((v-.055)*2)**2+(du)**2)-rad*.72; return np.maximum(f,-hol)*.5*hs
                if E in('flop','lop'):
                    ln={'flop':.33,'lop':.44}[E]; a0=V(-.03,sg*.24,.2); a1=V(.02,sg*.37,.1); a2=V(.06,sg*.375,.1-ln*.6); a3=V(.08,sg*.35,.1-ln); q2=q.copy(); f=np.minimum(cone(q2,a0,a1,.06,.07),np.minimum(cone(q2,a1,a2,.075,.1),cone(q2,a2,a3,.1,.06))); flat=np.abs(q[:,1]*sg-(.36))-.04; return smin(np.maximum(f,flat),cone(q2,a0,a1,.05,.045),.03)*hs*.8
                if E=='puff': return smin(cone(q,V(0,sg*.27,.12),V(.03,sg*.35,-.05),.09,.12),ell(q,V(.04,sg*.36,-.12),(.11,.09,.13)),.05)*hs
                if E=='fold':
                    q=q-V(.06,sg*.2,.21); q=q@rot(0,.5,-sg*.35); return ell(q,V(0,0,0),(.1,.12,.045))*hs*.8
                if E in('bun','tuft'):
                    a=.13+sd*2; h=.5*(.8 if baby else 1); b0=V(-.04,sg*.115,.22); d=V(-.12,sg*math.sin(a),math.cos(a)); d/=np.linalg.norm(d); q=q-b0; u=q@d; t=np.clip(u/h,0,1); v=q@V(1,0,0); wv=q-u[:,None]*d; wv[:,0]=0; ww=np.linalg.norm(wv,axis=1); rad=.05+.055*np.sin(np.pi*np.clip(t*.92+.1,0,1))**.8; du=u-np.clip(u,-.04,h); f=np.sqrt(ww**2+(v*2.1)**2+du**2)-rad; hol=np.sqrt(ww**2+((v-.07)*1.6)**2+du**2)-rad*.75; return np.maximum(f,-hol)*.6*hs
            A('ear',ear,.035)
        def inner(p):
            q0=s.loc(p); m=np.zeros(len(p),bool)
            for sg in(-1,1):
                sd=.34 if sad else 0
                if E in('cat','up','big','small'): h={'cat':.27,'up':.25,'big':.36,'small':.17}[E]; w={'cat':.125,'up':.11,'big':.135,'small':.095}[E]; a=.38+sd*1.2; b0=V(-.02,sg*.185,.17); d=V(-.02,sg*math.sin(a),math.cos(a)); q=q0-b0; u=q@d; t=np.clip(u/h,0,1); ww=np.linalg.norm(q-u[:,None]*d-(q[:,:1])*V(1,0,0),axis=1); m|=(ww<w*(1-t)**.75*.62)&(q[:,0]>-.02)&(u>.02)&(t<.8)
                elif E in('bun','tuft'): a=.13+sd*2; h=.5*(.8 if baby else 1); b0=V(-.04,sg*.115,.22); d=V(-.12,sg*math.sin(a),math.cos(a)); d/=np.linalg.norm(d); q=q0-b0; u=q@d; t=np.clip(u/h,0,1); wv=q-u[:,None]*d; ww=np.abs(wv[:,1]); rad=.05+.055*np.sin(np.pi*np.clip(t*.92+.1,0,1))**.8; m|=(ww<rad*.6)&(wv[:,0]>.0)&(u>.03)&(t<.9)
            return m
        s.inner=inner; s.eye=c.get('eye',(.215,.155,-.015,.104)); s.eyeC=[V(s.eye[0],sg*s.eye[1],s.eye[2]) for sg in(-1,1)]
        s.baby=baby; s.bz=bz; s.bl=bl
    def bird(s,A,sleep):
        c=s.c; baby=s.form=='baby'; s.F=F=FORMS[s.form]; full=s.form=='full'; big=s.form=='big'; hs=1.12 if baby else .97 if big else .9 if full else 1.; s.hs=hs; s.baby=baby; s.bl=1; up=(.13 if not sleep else .02)*(1.35 if big else 1.8 if full else 1); s.bz=bz=up+.33; w=s.walk; tilt=0; sad=s.mood=='sad'
        ph=None if w is None else w*math.pi/4; s.ph=ph; hop=0 if ph is None else .045*abs(math.sin(ph)); s.hop=hop; s.bz=bz=bz+hop; s.L=up; bw=1.0 if baby else 1.05; tall=1.1 if big else 1.24 if full else 1; bz=s.bz=bz+(tall-1)*.3
        A('body',lambda p:ell(p,V(-.02,0,bz),(.33*bw,.31*bw,.32*tall)))
        s.H=V(.05,0,bz+(.27 if not sleep else .2)*tall*(1.1 if full and not sleep else 1)); s.R=rot(-.5,.02+(.14 if sad or sleep else 0),.05); s.hr=hr=(.27,.29,.265); loc=lambda p:((p-s.H)@s.R)/hs; s.loc=loc
        A('head',lambda p:ell(loc(p),V(0,0,0),hr)*hs,.2)
        for sg in(-1,1): A('head',lambda p,sg=sg:ell(loc(p),V(.08,sg*.13,-.08),(.17,.15,.14))*hs,.08)
        ln=c.get('taill',.34)*(.5 if baby else 1.2 if big else 1.55 if full else 1); s.tail=[V(-.26,0,bz-.05),V(-.26-ln,0,bz-.05+ln*(.35 if not sad else -.3))]
        for j in range(-1,2):
            a,b=s.tail; e=b+V(.03*abs(j),j*.07*(ln/.34),0); A('tail',lambda p,a=a,e=e:np.maximum(cone(p,a,e,.07,.055),np.abs(p[:,2]-(a[2]+(e[2]-a[2])*np.clip((p[:,0]-a[0])/(e[0]-a[0]),0,1)))-.03)*.8,.05)
        fl=.95 if s.mood=='happy' else .16*abs(math.sin(ph)) if ph is not None else 0; s.wing=[]
        for sg in(-1,1):
            r0=V(.0,sg*.285*bw,bz+.12); d=rot(sg*.12,0,0)@V(-.72,sg*(.16+math.sin(fl)*1.25),-.62+fl*.85); d/=np.linalg.norm(d); l=.37*(.7 if baby else 1.1 if big else 1.25 if full else 1); e=r0+d*l; n=np.cross(d,V(1,0,.55) if fl<.5 else V(.9,0,-.2)); n=V(0,sg,0) if fl<.5 else n/np.linalg.norm(n); n=n-(n@d)*d; n/=np.linalg.norm(n); s.wing.append((r0,d,n,l)); m=(r0+e)/2; wv=np.cross(d,n)
            A('wing',lambda p,m=m,d=d,n=n,wv=wv,l=l:ell(np.stack([(p-m)@d,(p-m)@wv,(p-m)@n],1),V(0,0,0),(l*.62,.15*(.8 if baby else 1),.055)),.03)
        if c.get('horn'):
            for sg in(-1,1): A('ear',lambda p,sg=sg:cone(loc(p),V(0,sg*.16,.18),V(-.02,sg*.23,.36),.07,.015)*hs,.05)
        s.mz=(.22,.07,.06,-.075); s.eye=c.get('eye',(.18,.142,.0,.088)); s.eyeC=[V(s.eye[0],sg*s.eye[1],s.eye[2]) for sg in(-1,1)]; s.inner=lambda p:np.zeros(len(p),bool)
    def sdf(s,p,ids=False):
        d=None; best=None; idx=None
        for i,(n,f,k) in enumerate(s.parts):
            v=f(p)
            if d is None: d=v; best=v.copy(); idx=np.zeros(len(p),int); continue
            if ids: m=v<best; best=np.where(m,v,best); idx=np.where(m,i,idx)
            d=smin(d,v,k)
        return (d,idx) if ids else d
    def mesh(s,cell=.022):
        lo=V(-.95,-.75,-.04);hi=V(.95,.75,1.75); n=((hi-lo)/cell).astype(int); g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*cell for i in range(3)],indexing='ij'),-1).reshape(-1,3)
        d=s.sdf(g).reshape(n); v,f,_,_=measure.marching_cubes(d,0,spacing=(cell,)*3); v=v+lo; return v,f[:,::-1]
    def normal(s,p):
        e=.006; return (lambda g:g/(np.linalg.norm(g,axis=1)[:,None]+1e-9))(np.stack([s.sdf(p+V(*(e*np.eye(3)[i])))-s.sdf(p-V(*(e*np.eye(3)[i]))) for i in range(3)],1))
    def front(s,y,z):  # head-local point on the surface, seen from the front
        y=np.atleast_1d(y).astype(float);z=np.atleast_1d(z).astype(float); x=np.full_like(y,.62)
        for _ in range(60): x-=.8*s.sdf((np.stack([x,y,z],1)*s.hs)@s.R.T+s.H)/s.hs
        return np.stack([x,y,z],1)
    def world(s,q): return (np.atleast_2d(q)*s.hs)@s.R.T+s.H
# ---- blender ----
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.cycles.use_denoising=True; sc.cycles.max_bounces=4; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.05; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.use_persistent_data=False
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.93,.95,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.85
    def area(loc,e,size,col):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc
        from mathutils import Vector; o.rotation_euler=(Vector((0,0,.6))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    area((.2,-3.4,3.2),105,1.6,(1,.96,.9)); area((3.2,-.6,1.6),32,2.,(.92,.95,1)); area((-2.2,2.4,2.8),90,1.3,(1,.93,.85))
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; o=bpy.data.objects.new('c',cam); sc.collection.objects.link(o); sc.camera=o; return sc
def aim(sc,scale,cz,cx=0,res=320,az=50,el=9):
    from mathutils import Vector; a,e=math.radians(az),math.radians(el); d=Vector((math.cos(a)*math.cos(e),-math.sin(a)*math.cos(e),math.sin(e))); c=Vector((cx*math.sin(a),cx*math.cos(a),cz)); o=sc.camera; o.location=c+d*6; o.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); o.data.ortho_scale=scale; sc.render.resolution_x=sc.render.resolution_y=res
def mat(name,col=None,rough=.5,coat=0,attr=False,emit=0,metal=0,sss=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Roughness'].default_value=.03
    if attr: a=n.nodes.new('ShaderNodeAttribute'); a.attribute_name='col'; n.links.new(a.outputs['Color'],b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=(*col,1)
    if emit: b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=emit
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.05,.02,.012)
    return m
def hairmat(rough=.45):
    m=bpy.data.materials.new('hair'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); o=n.nodes.new('ShaderNodeOutputMaterial'); a=n.nodes.new('ShaderNodeAttribute'); a.attribute_name='col'; h=n.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization='COLOR'; h.inputs['Roughness'].default_value=rough; h.inputs['Radial Roughness'].default_value=.6; n.links.new(a.outputs['Color'],h.inputs['Color'])
    d=n.nodes.new('ShaderNodeBsdfDiffuse'); n.links.new(a.outputs['Color'],d.inputs['Color']); mx=n.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.55; n.links.new(h.outputs[0],mx.inputs[1]); n.links.new(d.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs['Surface']); return m
def addmesh(v,f,m,col=None):
    me=bpy.data.meshes.new('m'); me.from_pydata(v.tolist(),[],f.tolist()); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool)); 
    if col is not None: a=me.color_attributes.new('col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col,np.ones(len(col))].ravel().astype(np.float32))
    me.materials.append(m); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); return o
def ball(c,r,m,colf=None,R=np.eye(3),n=40):
    u=np.linspace(0,np.pi,n);w=np.linspace(0,2*np.pi,n*2,endpoint=False); q=np.stack([np.outer(np.sin(u),np.cos(w)),np.outer(np.sin(u),np.sin(w)),np.outer(np.cos(u),np.ones_like(w))],-1).reshape(-1,3); f=[]
    N=n*2
    for i in range(n-1):
        for j in range(N): a=i*N+j;b=i*N+(j+1)%N; f.append((a,a+N,b+N,b))
    v=(q*np.array(r))@R.T+c; return addmesh(v,np.array(f),m,colf(q) if colf else None)
def tube(P,r,m):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=3; cu.use_fill_caps=True; sp=cu.splines.new('POLY'); sp.points.add(len(P)-1)
    rr=np.broadcast_to(r,(len(P),))
    for i,p in enumerate(P): sp.points[i].co=(*p,1); sp.points[i].radius=float(rr[i])
    cu.materials.append(m); o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o)
def strands(roots,dirs1,dirs2,ln,rad,col,m,K=5,taper=.12):
    n=len(roots); hc=bpy.data.hair_curves.new('h'); hc.add_curves([K]*n); t=np.linspace(0,1,K); pos=np.empty((n,K,3)); p=roots.copy(); pos[:,0]=p
    for i in range(1,K): d=dirs1*(1-t[i])+dirs2*t[i]; d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; p=p+d*(ln/(K-1))[:,None]; pos[:,i]=p
    hc.attributes['position'].data.foreach_set('vector',pos.astype(np.float32).ravel()); R=(rad[:,None]*(1-t*(1-taper))).astype(np.float32).ravel(); (hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT')).data.foreach_set('value',R)
    a=hc.attributes.new('col','FLOAT_COLOR','CURVE'); a.data.foreach_set('color',np.c_[col,np.ones(n)].astype(np.float32).ravel()); hc.materials.append(m); o=bpy.data.objects.new('h',hc); bpy.context.scene.collection.objects.link(o)
def sample(v,f,n,rs):
    a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1); i=rs.choice(len(f),n,p=ar/ar.sum()); u,w=rs.rand(n),rs.rand(n); q=u+w>1; u[q],w[q]=1-u[q],1-w[q]; return a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*w[:,None]
def eyes(s,m_eye,m_dark,m_hi):
    c=s.c; r=s.eye[3]*s.F[5]; iris=hexc(c['iris']); mood=s.mood
    for sg,E in zip((-1,1),s.eyeC):
        if mood in('open','sad'):
            g=V(1,sg*.13-.0,.03); g/=np.linalg.norm(g); up=V(0,0,1)
            def colf(q):
                a=np.arccos(np.clip(q@g,-1,1)); n=len(q); o=np.tile(hexc('#120a0c'),(n,1)); k=st(a,1.2,1.05)*st(a,c.get('pupil',.6),c.get('pupil',.6)+.14); br=1.2-1.25*(q[:,2]); return mix(o,iris*np.clip(br,.18,2.4)[:,None],k)
            ball(s.world(E)[0],(r*s.hs,)*3,m_eye,colf,s.R,60)
            for (a,b,rr) in [(.34,.40,.29),(-.36,-.34,.13)]:
                d=V(1,-a*.0+(-.36 if a>0 else .34)*1.0,b); d/=np.linalg.norm(d); ball(s.world(E+d*r*.99)[0],(r*rr*.35*s.hs,r*rr*s.hs,r*rr*s.hs),m_hi,None,s.R@rot(math.atan2(d[1],d[0]),-math.asin(d[2])),16)
        else:
            u=np.linspace(-1,1,17); hap=mood=='happy'; y=E[1]+u*.085; z=E[2]+((-.02+.075*(1-u*u)) if hap else (.0-.055*(1-u*u))); P=s.front(y,z); P[:,0]+=.03+c.get('fluff',0)*.01; tube(s.world(P),.0125*np.sqrt(np.clip(1.08-u*u,.05,1)),m_dark)
        if mood=='sad':
            u=np.linspace(-1,1,9); y=E[1]+u*.06; z=E[2]+.145-u*sg*.03; P=s.front(y,z); P[:,0]+=.03; tube(s.world(P),.009,m_dark)
def birdbits(s,c,mood,m_dark,gape=0):
    zn=-.055; N=s.front(0,zn)[0]; bk=mat('beak',hexc(c.get('beak','#f2a23a')),.3,.4,sss=.2); hook=c.get('hook'); w=.05 if not hook else .058; op=.026*gape
    n=14; t=np.linspace(0,1,n); a=np.linspace(0,2*np.pi,28,endpoint=False)
    def bill(up):
        l=.12 if not hook else .105; v=[]
        for i in t:
            wd=w*(1-i**(1.6 if hook else 1.15))+.002; hh=(.044 if up else .026)*(1-i**1.4)+.002; cz=(-(.05 if hook else .012)*i**2 if up else .012*i)+(op*.4 if up else -op*(.6+1.6*i)); ll=l if up else l*.72
            v.append(np.stack([np.full(28,-.035+(ll+.035)*i),np.cos(a)*wd,np.sin(a)*hh+cz+(.012 if up else -.016)],1))
        v=np.concatenate(v); f=[(i*28+j,i*28+(j+1)%28,(i+1)*28+(j+1)%28,(i+1)*28+j) for i in range(n-1) for j in range(28)]; addmesh(s.world(N+v),np.array(f),bk)
    bill(True); bill(False)
    if op: ball(s.world(N+V(.01,0,-.012))[0],(.03,.036,.02),mat('mo',hexc('#a02a3a'),.5),None,s.R,16)
    ft=mat('foot',hexc(c.get('foot','#e08a3a')),.45,.2)
    if mood!='sleep':
        for sg in(-1,1):
            a=0 if s.ph is None else s.ph; ph=.1*math.sin(a)*sg*(1 if s.ph is not None else 0); z=.07*max(0,math.cos(a)*sg) if s.ph is not None else 0; b=V(.03+ph,sg*.13,.022+z); tube([V(.0,sg*.12,s.bz-.24*(1.1 if s.form=='big' else 1.2 if s.form=='full' else 1)),b+V(-.01,0,.02)],.018,ft)
            for an in(-.5,0,.5): tube([b,b+V(math.cos(an)*.1,math.sin(an)*.1,-.004)],np.array([.02,.013]),ft)
            tube([b,b+V(-.055,0,-.004)],np.array([.018,.011]),ft)
    if c.get('crest') and s.form!='baby':
        rs=np.random.RandomState(1); n=500; b=np.stack([rs.uniform(-.1,.06,n),rs.normal(0,.03,n),np.full(n,.24)],1); d=np.stack([-.55+b[:,0]*3,rs.normal(0,.12,n),np.ones(n)],1); d/=np.linalg.norm(d,axis=1)[:,None]; g=np.array([hexc(x) for x in c['crest']]); strands(s.world(b),d@s.R.T,(d+V(-.75,0,.0))@s.R.T,rs.uniform(.16,.3,n)*(.7 if s.form=='teen' else .85 if s.form=='big' else 1.15 if s.form=='full' else 1),np.full(n,.009),g[rs.randint(len(g),size=n)],hairmat(),6,.2)
# what a face is made of: the eyes and how far the mouth is open
FACE=dict(open=('open',0),closed=('closed',0),talk=('open',.6),smile=('happy',.45),happy=('happy',1),sad=('sad',0),sleep=('sleep',0))
def render_beast(cfg,form,mood,walk,path,res=320,samples=40,dens=1.):
    mood,gape=FACE[mood]
    t0=time.time(); rs=np.random.RandomState(3); sc=reset(); sc.cycles.samples=samples; s=Pet(cfg,form,mood,walk); c=cfg; fl=c.get('fluff',0)+(.35 if s.baby else 0); v,f=s.mesh()
    names=np.array([p[0] for p in s.parts])
    def paint(p):
        q=s.loc(p); _,i=s.sdf(p,True); part=names[i]; col=c['paint'](p,q,part,s); inner=(part=='ear')&s.inner(p)
        col=np.where(inner[:,None],hexc(c.get('inner','#ffb0b0')),col); nb=np.minimum(*[np.linalg.norm(q-e,axis=1) for e in s.eyeC])/(s.eye[3]*min(1,s.F[5]))
        if mood in('open','sad'): col=mix(col,np.tile(hexc(c.get('rim','#3a2420')),(len(p),1)),st(nb,1.17,1.05))
        return col,part,q,inner,nb
    col,part,q,inner,nb=paint(v); addmesh(v,f,mat('skin',rough=.7,attr=True,sss=0),col*.8)
    n=int(95000*dens*(1+fl*.25)); p=sample(v,f,n,rs); nr=s.normal(p); col,part,q,inner,nb=paint(p)
    if c['kind']=='bird': fl=0
    ln=np.select([part=='wing',part=='body',part=='leg',part=='paw',part=='tail',part=='head',part=='muz',part=='ear'],[.085,.06,.04,.026,.06,.04,.02,.026],.04)*(1+fl*np.select([part=='body',part=='leg',part=='paw',part=='tail',part=='head',part=='muz',part=='ear'],[1.7,1.2,.6,2.4,1.1,.3,1.],1.))
    ruff=(c['kind']!='bird')&(part=='body')&(p[:,0]>.12)&(p[:,2]>s.bz-.1); ln=np.where(ruff,ln*c.get('ruff',1.25)*s.F[7],ln); cheek=(part=='head')&(q[:,2]<.02)&(np.abs(q[:,1])>.2); ln=np.where(cheek,ln*c.get('cheek',1.35)*s.F[7]**.5,ln)
    ed=nb if mood in('open','sad') else np.full(len(p),9.); ln*=st(ed,1.0,1.9)*.7+.3; nose=V(s.mz[0]+s.mz[1],0,s.mz[3]+.055); dn=np.linalg.norm(q-nose,axis=1); ln*=st(dn,.02,.2)*.8+.2; ln=np.where(inner,ln*1.5*rs.rand(len(p)),ln); front=np.clip((nr@s.R)[:,0],0,1); ln*=np.where(part=='head',1-.35*front,1)
    hd=np.isin(part,['head','muz']); flow=np.where(hd[:,None],0,V(-.75,0,-.55)); flow=np.where((part=='leg')[:,None]|(part=='paw')[:,None],V(-.1,0,-1),flow); ql=q-V(.33,0,-.03); ql[:,0]-=.12; ql/=np.linalg.norm(ql,axis=1)[:,None]; flow=np.where(hd[:,None],ql@s.R.T+V(0,0,-.12),flow)
    ty=s.tail[-1]-s.tail[0]; flow=np.where((part=='tail')[:,None],ty/np.linalg.norm(ty)*.9,flow); flow=np.where((part=='ear')[:,None],V(-.3,0,.7) if c.get('ear') not in('flop','lop','puff') else V(0,0,-1),flow); flow=flow-(flow*nr).sum(1)[:,None]*nr; flow/=np.linalg.norm(flow,axis=1)[:,None]+1e-6
    if c['kind']=='bird':
        for (r0,d,nn,l),sg in zip(s.wing,(-1,1)): m=(part=='wing')&(np.sign(p[:,1])==sg); f2=d-(nr[m]@d)[:,None]*nr[m]; flow[m]=f2/(np.linalg.norm(f2,axis=1)[:,None]+1e-6)
        tt=np.clip((s.tail[0][0]-p[:,0])/(s.tail[0][0]-s.tail[1][0]),0,1); ln=np.where(part=='tail',.05+.07*tt,ln)
    cl=noise(p,26,5)[:,None]*np.cross(nr,flow)*.35; d1=nr*(.75+.35*min(fl,1))+flow*.75+cl+rs.normal(size=p.shape)*.13; d2=nr*(.12+.3*min(fl,1))+flow*1.1+cl+rs.normal(size=p.shape)*.2+V(0,0,-.12)
    if c.get('curly'): d1=nr+rs.normal(size=p.shape)*.35; w=noise(p,38,2); d2=nr*.2+np.cross(nr,rs.normal(size=p.shape))*.6+np.cross(nr,V(0,0,1))*np.sign(w)[:,None]*1.4
    keep=(ed>1.0)&(dn>.045)&(p[:,2]>.004); zt=s.mz[3]-.015; keep&=~((gape>0)&hd&(q[:,0]>.15)&(np.abs(q[:,1])<.066)&(q[:,2]<zt+.004)&(q[:,2]>zt-.03-.085*gape)); ln*=rs.uniform(.7,1.12,len(p)); cc=np.clip(col*rs.normal(1,.09,len(p))[:,None],0,1)
    k=keep; strands(p[k]-nr[k]*.004,(d1/np.linalg.norm(d1,axis=1)[:,None])[k],(d2/np.linalg.norm(d2,axis=1)[:,None])[k],ln[k],np.full(k.sum(),.0042 if c['kind']!='bird' else .0062)*np.where(np.isin(part[k],['wing','tail']),1.7 if c['kind']=='bird' else 1,1),cc[k],hairmat())
    m_eye=mat('eye',rough=.12,coat=.25,attr=True); m_eye.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.12; m_dark=mat('dark',hexc(c.get('line','#2a1714')),.4); m_hi=mat('hi',V(1,1,1),.3,emit=2.2); eyes(s,m_eye,m_dark,m_hi)
    if c['kind']=='bird': birdbits(s,c,mood,m_dark,gape)
    else:
        # nose, mouth, whiskers
        N=s.front(0,s.mz[3]+.055)[0]; nc=mat('nose',hexc(c.get('nose','#2b1d1d')),.25,.6,sss=.2); w=c.get('nosew',.05); ball(s.world(N+V(.002,0,.0))[0],(.028*s.hs,w*s.hs,w*.72*s.hs),nc,None,s.R,24); ball(s.world(N+V(.0,0,-.018))[0],(.024*s.hs,w*.6*s.hs,w*.62*s.hs),nc,None,s.R,20)
        zn=s.mz[3]+.055; sad=mood=='sad'; lift=.012
        # One mouth: the upper lip is always the same line; open, the lower lip comes down from it and what is between them is the inside.
        lip=lambda u:zn-.07+(-.028*np.sin(np.abs(u)*np.pi*.85)+.012*np.abs(u) if not sad else -.035*u*u); W=.70
        P=s.front(np.zeros(6),np.linspace(zn-.03,zn-.07,6)); P[:,0]+=lift; tube(s.world(P),.0062,m_dark)
        for sg in(-1,1): u=np.linspace(0,1,10); P=s.front(sg*u*.085,lip(u)); P[:,0]+=lift; tube(s.world(P),.0062*(1-.45*u),m_dark)
        if gape:
            nu,nv=33,13; u=np.linspace(-1,1,nu); v=np.linspace(0,1,nv); deep=.088*gape*(1-np.abs(u)**2.4)**.75
            def patch(m,a,b,off):
                U=np.repeat(u,nv); D=np.repeat(deep,nv); T0=np.tile(a+(b-a)*v,nu); X=s.front(U*W*.085,lip(U*W)*1.-D*T0); X[:,0]+=off; f=[(i*nv+j,i*nv+j+1,(i+1)*nv+j+1,(i+1)*nv+j) for i in range(nu-1) for j in range(nv-1)]; addmesh(s.world(X),np.array(f),m); return X.reshape(nu,nv,3)
            X=patch(mat('mo',hexc('#7a1c2c'),.6),0,1,lift-.004); low=X[:,-1]; low[:,0]+=.003; tube(s.world(low),.0052,m_dark)
            tn=mat('to',hexc('#ff8296'),.35,.3,sss=.3); w2=np.linspace(-1,1,25); g=np.linspace(0,1,9); U=np.repeat(w2,9)*.56; G=np.tile(g,25); dd=.088*gape*(1-np.abs(U)**2.4)**.75; top=.52+.16*np.repeat(w2,9)**2; X=s.front(U*W*.085,lip(U*W)-dd*(top+(.93-top)*G)); X[:,0]+=lift; addmesh(s.world(X),np.array([(i*9+j,i*9+j+1,(i+1)*9+j+1,(i+1)*9+j) for i in range(24) for j in range(8)]),tn)
        if c['kind'] in('cat','bun'):
            mw=mat('wh',V(.95,.95,.95) if c.get('wh',1) else V(.1,.1,.1),.4)
            for sg in(-1,1):
                for j in range(3): b=s.front(sg*.075,s.mz[3]+.005-j*.018)[0]; u=np.linspace(0,1,8); P=b+np.stack([u*.02-.08*u*u,sg*u*.27,(.05-.045*j)*u-.05*u*u],1); tube(s.world(P),.0022*(1-u*.8),mw)
    if form in('adult','big','full') and mood!='sleep' and c.get('collar'):
        a=np.linspace(0,2*np.pi,48,endpoint=True); C=s.H+V(-.07,0,-.285); ax=rot(-.25,.40); r=.232*(1+(s.F[3]-1)*.6)+fl*.06+(.02 if form=='full' else 0); 
        if form=='full': n0=V(.2*s.bl,0,s.bz+.08); n1=s.H+V(-.08,0,-.08); d=(n1-n0)/np.linalg.norm(n1-n0); C=n0+(n1-n0)*.5+V(.012,0,0); r=.222+fl*.05; e2=V(0,1,0); e1=np.cross(e2,d); ax=np.stack([e1,e2,d],1)
        P=np.stack([np.cos(a)*r*.98,np.sin(a)*r,0*a],1)@ax.T+C; tube(P,.026,mat('col',hexc(c['collar']),.35,.4)); bell=P[int(48*.93)]+V(.03,-.012,-.05); g=mat('bell',hexc('#ffc23a'),.18,metal=1); ball(bell,(.05,.05,.05),g,None,np.eye(3),24)
    if form in('adult','full') and c.get('extra'): c['extra'](s,mat,ball,tube,addmesh)
    z=s.F[8]; aim(sc,c.get('scale',1.92)*z,c.get('cz',.79)*z,c.get('cx',.0),res); sc.render.filepath=path; bpy.ops.render.render(write_still=True); print(path,round(time.time()-t0,1),'s',flush=True)

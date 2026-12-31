# The big fluffy animal heads that are worn (wear/hd1..5): python heads.py <n> <view f|s|b> <out.png> [res] [samples] [density]
# One unit is 170 pixels of the starter figure; 0,0,0 lies 80 below the top line of its head. Forward is +x, up is +z.
import sys; sys.path.insert(0,'.')
from gen import *
W=lambda h:hexc(h)
KINDS={
 1:dict(n='bear',base='#a9713f',pale='#f3dcb8',ear='round',inner='#f0b9a0',eye=(.33,.32,.125),muz=(.235,.165,.13),nose='#3a2420'),
 2:dict(n='cat',base='#fdf6ee',pale='#fffdf8',ear='cat',inner='#ffb3c1',eye=(.33,.31,.135),muz=(.16,.10,.12),nose='#f58ea0',spot='#f2b36b',iris='#4ba3c9'),
 3:dict(n='dog',base='#eab16a',pale='#fff6e6',ear='flop',inner='#d98f52',eye=(.32,.33,.125),muz=(.225,.17,.13),nose='#33211f',earc='#b9713a'),
 4:dict(n='frog',base='#86cf63',pale='#f4f8d4',ear='frog',inner='#86cf63',eye=(.44,.80,.19),muz=None),
 5:dict(n='penguin',base='#4a5f92',pale='#ffffff',ear='tuft',inner='#4a5f92',eye=(.31,.29,.115),muz=None,beak='#ffab3d')}
class Hood:
    def __init__(s,c,view): s.c=c; s.view=view
    def hole(s,p):   # below zero inside the opening for the face
        x,y,z=p.T
        if s.view=='s': return np.maximum(-(x-.03-.22*st(z,-.3,-.05)),z+.13)*.9
        zz=np.where(z>-.5,(z+.5)/.37,np.maximum(0,0*z)); return (np.sqrt((y/.535)**2+zz**2)-1)*.4
    def solid(s,p,ids=False):
        c=s.c; q=p; x,y,z=p.T; parts=[('head',ell(q,V(0,0,0),(.86,.93,.88)))]
        for sg in(-1,1): parts.append(('head',ell(q,V(.12,sg*.42,-.28),(.62,.52,.52))))
        if c['muz']: e=c['muz']; parts.append(('muz',ell(q,V(.80,0,.07),(.20,e[0]+.03,e[1]))))
        for sg in(-1,1):
            b=q*V(1,sg,1); E=c['ear']
            if E=='round': d=ell(b,V(-.02,.62,.70),(.15,.29,.29)); d=np.maximum(d,-ell(b,V(.13,.62,.70),(.12,.19,.19)))
            elif E=='cat':
                a=.42; b0=V(-.02,.50,.58); d0=V(0,math.sin(a),math.cos(a)); r=b-b0; u=r@d0; t=np.clip(u/.58,0,1); w=r-u[:,None]*d0; rad=.31*(1-t)**.8+.02; du=u-np.clip(u,-.1,.55); f=np.sqrt((w[:,1]**2+w[:,2]**2)+(w[:,0]*2.2)**2+du**2)-rad; ho=np.sqrt((w[:,1]**2+w[:,2]**2)+((w[:,0]-.13)*1.8)**2+du**2)-rad*.7; d=np.maximum(f,-ho)*.5
            elif E=='flop': d=np.minimum(cone(b,V(-.02,.52,.66),V(.0,.86,.52),.13,.16),cone(b,V(.0,.86,.52),V(.05,1.02,-.02),.16,.20)); d=np.maximum(d,np.abs((b-V(0,.86,.5))@V(0,.80,.6))-.16)*.8 if False else d
            elif E=='frog': d=ell(b,V(.22,.46,.80),(.30,.31,.31))
            else: d=np.full(len(p),9.)
            parts.append(('ear',d))
        if c['ear']=='tuft': parts.append(('head',ell(q,V(-.05,0,.86),(.16,.13,.13))))
        k={'head':.12,'muz':.07,'ear':.06}; d=None
        for i,(n,v) in enumerate(parts):
            if d is None: d=v; best=v.copy(); idx=np.zeros(len(p),int); continue
            m=v<best; best=np.where(m,v,best); idx=np.where(m,i,idx); d=smin(d,v,k[n])
        return (d,np.array([n for n,_ in parts])[idx]) if ids else d
    def sdf(s,p):
        d=s.solid(p); h=-s.hole(p)
        if s.view!='s': h=np.minimum(h,(p[:,0]-.0)*.9)
        d=-smin(-d,-h,.16); return np.maximum(d,-(p[:,2]+.80))
    def normal(s,p): e=.008; g=np.stack([s.sdf(p+V(*(e*np.eye(3)[i])))-s.sdf(p-V(*(e*np.eye(3)[i]))) for i in range(3)],1); return g/(np.linalg.norm(g,axis=1)[:,None]+1e-9)
    def front(s,y,z,ear=False):
        y=np.atleast_1d(y).astype(float); z=np.atleast_1d(z).astype(float); x=np.full_like(y,1.25)
        for _ in range(90): x-=.7*s.solid(np.stack([x,y,z],1))
        return np.stack([x,y,z],1)
    def paint(s,p,part):
        c=s.c; x,y,z=p.T; n=c['n']; col=np.tile(W(c['base']),(len(p),1)); pale=W(c['pale']); P=lambda k:mix(col,np.tile(pale,(len(p),1)),k)
        rim=st(np.abs(s.hole(p)),.075,.03)*(x>(-.12 if s.view=='s' else .0))*(z<.0)
        if n in('bear','dog'): col=P((part=='muz')*1.)
        if n=='dog':
            col=P(np.maximum(st(np.abs(y)-.10,.05,-.02)*(x>.2)*(z>.0),(part=='muz')*1.)); col=mix(col,np.tile(W(c['earc']),(len(p),1)),(part=='ear')*1.)
        if n=='cat':
            g=np.sin(y*24)*1.; col=mix(col,np.tile(W(c['spot']),(len(p),1)),st(ell(p,V(.45,.50,.62),(.5,.36,.36)),.03,-.05)*(part!='ear')+(part=='ear')*(y>0)); col=mix(col,np.tile(W('#a9a3ad'),(len(p),1)),st(ell(p,V(-.45,-.45,.45),(.5,.42,.42)),.03,-.05)*(part!='ear')+(part=='ear')*(y<0)*1.)
        if n=='frog': col=P(st(z,-.02,-.12)*(x>.0)*.0); col=mix(col,np.tile(W('#6fb94e'),(len(p),1)),np.clip(sum(st(np.linalg.norm(p-V(*q),axis=1),.17,.12) for q in[(-.55,.35,.62),(-.75,-.25,.40),(-.8,.35,.05),(-.35,-.6,.55),(-.6,-.62,-.02),(0,.88,.28),(.05,-.88,.2)]),0,1))
        if n=='penguin':
            m=np.zeros(len(p))
            for sg in(-1,1): m=np.maximum(m,st(((y-sg*.27)/.33)**2+((z-.18)/.40)**2,1.05,.9))
            col=P(m*(x>.1))
        col=mix(col,np.tile(pale,(len(p),1)),rim)
        if n!='frog':
            for sg in(-1,1):
                b=p*V(1,sg,1)
                if c['ear']=='round': i=st(np.linalg.norm((b-V(0,.62,.70))[:,1:],axis=1),.19,.15)*(x>.02)*(part=='ear')
                elif c['ear']=='cat': r=b-V(-.02,.50,.58); d0=V(0,math.sin(.42),math.cos(.42)); u=r@d0; w=np.linalg.norm((r-u[:,None]*d0)[:,1:],axis=1); i=(w<.31*(1-np.clip(u/.58,0,1))**.8*.62)*(x>.0)*(u>-.02)*(u<.45)*(part=='ear')*1.
                else: continue
                col=mix(col,np.tile(W(c['inner']),(len(p),1)),i)
        ck=0
        for sg in(-1,1): ck=np.maximum(ck,st(np.sqrt(((y-sg*(.56 if n!='frog' else .56))/.13)**2+((z-(.12 if n!='frog' else .22))/.085)**2),1.15,.55)*(x>.2)*(part!='ear'))
        return mix(col,np.tile(W('#ff9aa5'),(len(p),1)),ck*.6)
def eyeball(s,E,g,r,m_hi):
    c=s.c; g=g/np.linalg.norm(g); iris=c.get('iris')
    def colf(q):
        o=np.tile(W('#1a0f10'),(len(q),1)); a=np.arccos(np.clip(q@g,-1,1)); k=st(a,1.0,.8)*st(a,.35,.55); return mix(o,W(iris or '#6a4030')*np.clip(1.25-1.4*q[:,2],.2,2.4)[:,None],k*(1 if iris else .8))
    m=mat('eye',rough=.12,coat=.3,attr=True); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.15; ball(E,(r,)*3,m,colf,np.eye(3),50)
    side=np.cross(V(0,0,1),g); side/=np.linalg.norm(side); up=np.cross(g,side)
    for a,b,k in((-.36,.38,.27),(.34,-.36,.13)): d=g+side*a+up*b; d/=np.linalg.norm(d); ball(E+d*r*.97,(r*k,)*3,m_hi,None,np.eye(3),14)
def make(n,view,path,res=560,samples=48,dens=1.):
    c=KINDS[n]; rs=np.random.RandomState(4); sc=reset(); sc.cycles.samples=samples; s=Hood(c,view)
    for o in list(bpy.data.objects):
        if o.type=='LIGHT': bpy.data.objects.remove(o)
    from mathutils import Vector
    az=dict(f=0,s=math.pi/2,b=math.pi)[view]; F=V(math.cos(az),-math.sin(az),0); Rr=np.cross(-F,V(0,0,1))
    def area(a,u,f,e,size,col):
        loc=F*f+Rr*a+V(0,0,u); l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    area(-1.6,3.2,3.6,190,2.6,(1,.96,.9)); area(3.2,.6,2.,60,2.6,(.92,.95,1)); area(.6,2.6,-3.,150,2.,(1,.94,.86))
    lo=V(-1.15,-1.4,-1.0);hi=V(1.25,1.4,1.45); cell=.03; k=((hi-lo)/cell).astype(int); g=np.stack(np.meshgrid(*[lo[i]+np.arange(k[i])*cell for i in range(3)],indexing='ij'),-1).reshape(-1,3)
    v,f,_,_=measure.marching_cubes(s.sdf(g).reshape(k),0,spacing=(cell,)*3); v=v+lo; f=f[:,::-1]
    E=[]; er=c['eye'][2]
    for sg in(-1,1):
        if n==4: E.append((V(.22,sg*.46,.80)+V(.93,sg*.12,.10)*.215,V(1,sg*.10,.04)))
        else: P=s.front(sg*c['eye'][0],c['eye'][1])[0]; E.append((P-V(er*.42,0,0),V(1,sg*.16,.05)))
    def look(p): _,part=s.solid(p,True); return s.paint(p,part),part
    col,part=look(v); addmesh(v,f,mat('skin',rough=.8,attr=True),col*.75)
    nn=int(150000*dens); p=sample(v,f,nn,rs); nr=s.normal(p); col,part=look(p); x,y,z=p.T
    ln=np.select([part=='muz',part=='ear'],[.05,.085 if n not in(4,3) else .06 if n==4 else .13],.15)
    nb=np.min([np.linalg.norm(p-e,axis=1) for e,_ in E],0)/er; ln*=st(nb,1.0,2.2)*.75+.25
    if c['muz']: ln*=st(np.linalg.norm((p-V(1.0,0,.12))/V(1,1.3,1),axis=1),.06,.34)*.75+.25
    if n==5: ln*=st(np.linalg.norm((p-V(.9,0,.13)),axis=1),.1,.35)*.7+.3
    if n==4: ln*=st(np.abs(z-.13-.25*y*y),.02,.12)*.6+.4*1. if False else 1
    hood=np.abs(s.hole(p))<.05; ln=np.where(hood&(z<0),ln*.8,ln)
    down=V(0,0,-1.); out=p-V(.55,0,.12); out/=np.linalg.norm(out,axis=1)[:,None]; flow=out*.7+down*.6; flow=np.where((part=='ear')[:,None],V(0,0,.5) if c['ear']!='flop' else V(0,0,-1.2),flow); flow-= (flow*nr).sum(1)[:,None]*nr; flow/=np.linalg.norm(flow,axis=1)[:,None]+1e-6
    cl=(noise(p,13,5)[:,None]*np.cross(nr,flow)+noise(p,17,8)[:,None]*flow*.5)*.55
    d1=nr*1.05+flow*.55+cl+rs.normal(size=p.shape)*.14; d2=nr*.35+flow*1.0+cl*1.5+rs.normal(size=p.shape)*.22+V(0,0,-.2)
    ln*=rs.uniform(.65,1.15,len(p)); cc=np.clip(col*rs.normal(1.03,.08,len(p))[:,None],0,1); ok=nb>1.02
    strands(p[ok]-nr[ok]*.005,(d1/np.linalg.norm(d1,axis=1)[:,None])[ok],(d2/np.linalg.norm(d2,axis=1)[:,None])[ok],ln[ok],np.full(ok.sum(),.0062),cc[ok],hairmat(.5),6)
    hi_=mat('hi',V(1,1,1),.3,emit=2.2); dk=mat('dark',hexc('#33201d'),.45)
    for e,gz in E: eyeball(s,e,gz,er,hi_)
    if c['muz']:
        N=s.front(0,.15)[0]; ball(N+V(.015,0,0),(.05,.085 if n!=2 else .055,.058 if n!=2 else .04),mat('nose',hexc(c['nose']),.25,.6),None,np.eye(3),24)
        P=s.front(np.zeros(5),np.linspace(.12,.045,5)); P[:,0]+=.04; tube(P,.011,dk)
        for sg in(-1,1): u=np.linspace(0,1,12); P=s.front(sg*u*.12,.045-.045*np.sin(u*np.pi*.8)); P[:,0]+=.04; tube(P,.011*(1-.4*u),dk)
        if n==2:
            for sg in(-1,1):
                for j in range(3): b=s.front(sg*.17,.09-j*.035)[0]; u=np.linspace(0,1,8); tube(b+np.stack([u*.06-.1*u*u,sg*u*.42,(.07-.07*j)*u-.05*u*u],1)+V(.03,0,0),.006*(1-u*.7),mat('wh',V(.55,.5,.5),.4))
    if n==4:
        u=np.linspace(-1,1,40); P=s.front(u*.36,.10+.10*u*u+.0); P[:,0]+=.115; tube(P,.016*np.sqrt(np.clip(1.05-u**6,.1,1)),dk)
        for sg in(-1,1): P=s.front([sg*.05],[.32]); ball(P[0]+V(.09,0,0),(.02,.018,.014),dk,None,np.eye(3),12)
    if n==5:
        b=mat('beak',hexc(c['beak']),.35,.4); m=30; r=np.linspace(0,1,14); a=np.linspace(0,2*np.pi,m,endpoint=False); N=s.front(0,.13)[0]
        for hh,cz,l in((.075,.02,.27),(.045,-.03,.20)):
            q=np.concatenate([np.stack([np.full(m,-.05+(l+.05)*i),np.cos(a)*(.15*(1-i**1.8)+.004),np.sin(a)*(hh*(1-i**1.8)+.003)+cz-.03*i*i],1) for i in r])+N; addmesh(q,np.array([(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(13) for j in range(m)]),b)
    if view=='f': # nothing of the hood's inside is seen through the opening: there the face shows
        m=bpy.data.materials.new('hold'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); h=t.nodes.new('ShaderNodeHoldout'); t.links.new(h.outputs[0],o.inputs['Surface']); ball(V(.17,0,-.62),(.02,.62,.52),m,None,np.eye(3),30)
        q=np.array([[.17,-.56,-.55],[.17,.56,-.55],[.17,.56,-1.4],[.17,-.56,-1.4]]); addmesh(q,np.array([[0,1,2,3]]),m)
    aim(sc,2.75,.22,0,res,dict(f=0,s=90,b=180)[view],0); sc.render.filepath=path; bpy.ops.render.render(write_still=True); print(path,flush=True)
if __name__=='__main__': a=sys.argv; make(int(a[1]),a[2],a[3],*(int(x) for x in a[4:6]),*(float(x) for x in a[6:7]))

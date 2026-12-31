from gen import *
C=hexc
def T(h,n): return np.tile(C(h),(n,1))
HD=lambda part:np.isin(part,['head','muz'])
def seeds(p,cs,r,amp=.02,f=26): d=np.min([np.linalg.norm(p-V(*c),axis=1) for c in cs],axis=0); return st(d+noise(p,f)*amp,r,r*.8)
def belly(p,q,part,s,lo=.05,hi=.17,face=.17,leg=0):
    b=np.where(HD(part),st(np.linalg.norm((q-V(.3,0,-.13))/V(1,1.15,.8),axis=1)+noise(p,30)*.01,face+.03,face-.04),st(-(p[:,2]-s.bz)+.45*np.clip(p[:,0]-.05,0,1)+noise(p,24)*.02,lo,hi)*(part=='body')); 
    return np.maximum(b,np.where((part=='paw')|(part=='leg'),st(-p[:,2],-.05-leg,-.02-leg),0)) if leg is not None else b
def solid(c,w=None,face=.17,leg=0,lo=.05,**k):
    def f(p,q,part,s): n=len(p); return T(c,n) if not w else mix(T(c,n),T(w,n),belly(p,q,part,s,lo,lo+.12,face,leg))
    return f
def shiba(p,q,part,s):
    n=len(p); hd=HD(part); k=np.where(hd,st(-q[:,2]+.35*(np.abs(q[:,1])-.1)+.25*(q[:,0]-.2)+noise(p,30)*.012,.05,.12),belly(p,q,part,s,leg=.09))
    for sg in(-1,1): k=np.maximum(k,np.where(hd,st(np.linalg.norm((q-V(.25,sg*.12,.13))/V(1,1,.7),axis=1),.055,.03),0))
    return mix(T('#dd8a3e',n),T('#fff6ea',n),k)
def beagle(p,q,part,s):
    n=len(p); hd=HD(part); c=T('#fffaf2',n); bl=st(q[:,0]*0+np.abs(q[:,1])+noise(p,30)*.012,.035+.0,.075)*st(q[:,2],-.1,-.03); br=T('#b86a32',n); c=np.where((hd)[:,None],mix(c,br,np.where(hd,np.clip(bl*st(np.linalg.norm((q-V(.33,0,-.12))/V(1,1.1,.9),axis=1),.13,.18),0,1),0)),c); c=np.where((part=='ear')[:,None],T('#9c5424',n),c)
    b=np.where(np.isin(part,['body','tail']),st(p[:,2]-s.bz+noise(p,16)*.05,-.02,.06),0); c=mix(c,T('#b86a32',n),b*(p[:,0]<.16)); return mix(c,T('#2e2320',n),b*st(p[:,2]-s.bz+noise(p,14,3)*.06,.08,.16)*st(-np.abs(p[:,0]+.08),-.26,-.18)*(part=='body'))
def husky(p,q,part,s):
    n=len(p); hd=HD(part); w=belly(p,q,part,s,.0,.12,leg=.14); e=np.minimum(np.linalg.norm((q-V(.26,.13,.02))/V(1.2,1,1.25),axis=1),np.linalg.norm((q-V(.26,-.13,.02))/V(1.2,1,1.25),axis=1)); m=np.maximum(st(-q[:,2]+noise(p,30)*.012,.03,.09),st(e+noise(p,30)*.01,.17,.12)); m*=1-st(np.abs(q[:,1]),.045,.015)*st(q[:,2],.02,.06); w=np.where(hd,m,w); w=np.where(part=='tail',st(p[:,2],s.bz+.42,s.bz+.52),w); return mix(T('#5d6b80',n),T('#ffffff',n),w)
def corgi(p,q,part,s):
    n=len(p); hd=HD(part); w=belly(p,q,part,s,.02,.12,leg=.12); w=np.where(part=='body',np.maximum(w,st(p[:,0],.16,.24)),w); w=np.where(hd,np.maximum(st(np.abs(q[:,1])-.13*st(-q[:,2],-.12,.06)+noise(p,30)*.008,.045,.015),st(np.linalg.norm((q-V(.33,0,-.13))/V(1,1.3,.9),axis=1),.18,.13)),w); return mix(T('#e08d3c',n),T('#ffffff',n),w)
def dalm(p,q,part,s):
    n=len(p); r=np.random.RandomState(4); cs=np.c_[r.uniform(-.55,.7,230),r.uniform(-.36,.36,230),r.uniform(.05,1.3,230)]; k=seeds(p,cs,.044,.006); k=np.where(HD(part)&(q[:,0]>.2),k*.6,k); k=np.where(part=='ear',1,k); return mix(T('#ffffff',n),T('#26242b',n),k)
def sun(p,q,part,s):
    n=len(p); c=mix(T('#ff7a1c',n),T('#ffc93d',n),st(p[:,2],.05,s.bz+.25)); hd=HD(part); c=mix(c,T('#fff2c2',n),np.where(hd,st(np.linalg.norm((q-V(.32,0,-.1))/V(1,1.4,1),axis=1),.24,.14),belly(p,q,part,s,leg=None))); c=np.where((part=='tail')[:,None],mix(T('#ffb52a',n),T('#ff3d12',n),st(p[:,2],s.bz+.15,s.bz+.45)),c); c=np.where((part=='ear')[:,None],T('#ff8a24',n),c); ch=(part=='head')&(np.abs(q[:,1])>.24)&(q[:,2]<.08); return mix(c,T('#ff6a18',n),np.maximum(ch*.8,np.where(hd,st(np.linalg.norm(q-V(.27,0,.2),axis=1),.06,.035),0)))
def tabby(c,d,w,leg=0,face=.17):
    def f(p,q,part,s):
        n=len(p); hd=HD(part); a=np.sin(p[:,0]*36+noise(p,8)*1.2+p[:,2]*5); k=np.where(part=='body',st(a,.2,.75)*st(p[:,2],s.bz-.12,s.bz+.05),0); k=np.where(part=='tail',st(np.sin(p[:,2]*42+p[:,0]*14),.1,.6),k); k=np.where(part=='leg',st(np.sin(p[:,2]*48),.4,.9)*.8,k); fs=st(np.cos(q[:,1]*52),.35,.85)*st(q[:,2],.1,.17)*(np.abs(q[:,1])<.16); ck=st(np.sin(q[:,2]*55+np.abs(q[:,1])*22),.3,.8)*st(np.abs(q[:,1]),.22,.28); k=np.where(hd,np.maximum(fs,ck),k); return mix(mix(T(c,n),T(d,n),k*.85),T(w,n),belly(p,q,part,s,.08,.17,face,leg))
    return f
def calico(p,q,part,s):
    n=len(p); hd=HD(part); o=np.where(hd,st(np.linalg.norm(q-V(.02,.24,.2),axis=1)+noise(p,14)*.02,.24,.2),st(np.linalg.norm(p-V(-.3,-.2,s.bz+.05),axis=1)+noise(p,12)*.03,.24,.2)); k=np.where(hd,st(np.linalg.norm(q-V(.02,-.25,.2),axis=1)+noise(p,14,2)*.02,.24,.2),st(np.linalg.norm(p-V(.08,-.1,s.bz+.24),axis=1)+noise(p,12,2)*.03,.2,.16)); k=np.where(part=='tail',st(p[:,2],s.bz+.3,s.bz+.36),k); o=np.where(part=='tail',st(p[:,2],s.bz+.34,s.bz+.28)*.9,o); return mix(mix(T('#fffaf3',n),T('#e98f36',n),o),T('#2f2a30',n),k)
def siam(p,q,part,s):
    n=len(p); k=np.where(HD(part),st(np.linalg.norm((q-V(.3,0,-.05))/V(1,1.05,1.1),axis=1)+noise(p,30)*.008,.25,.1),0); k=np.where(part=='ear',1,k); k=np.where((part=='leg')|(part=='paw'),st(-p[:,2],-.2,-.06),k); k=np.where(part=='tail',st(-p[:,0],.36,.5),k); return mix(T('#f6e6cd',n),T('#4a3129',n),k)
def moon(p,q,part,s):
    n=len(p); c=mix(T('#3b1fa0',n),T('#9a72ff',n),st(p[:,2]+noise(p,9)*.05,.1,s.bz+.5)); c=mix(c,T('#ffc2f2',n),np.where(part=='tail',st(p[:,2],s.bz+.3,s.bz+.52),0)); c=mix(c,T('#efe2ff',n),np.where(HD(part),st(np.linalg.norm((q-V(.32,0,-.12))/V(1,1.2,.85),axis=1),.2,.12),belly(p,q,part,s,.1,.2,leg=.02))); m=np.linalg.norm(q-V(.27,0,.2),axis=1); m2=np.linalg.norm(q-V(.27,.03,.222),axis=1); return mix(c,T('#ffe27a',n),(HD(part)*st(m,.062,.052)*st(m2,.044,.054)))
def dutch(p,q,part,s):
    n=len(p); hd=HD(part); w=np.where(hd,np.maximum(st(np.abs(q[:,1])-.1*st(-q[:,2],-.1,.08)+noise(p,30)*.008,.05,.02),st(np.linalg.norm((q-V(.3,0,-.13))/V(1,1.2,.9),axis=1),.17,.12)),0); w=np.where(part=='body',st(p[:,0]+noise(p,16)*.02,-.02,.04),w); w=np.where((part=='paw')|((part=='leg')&(p[:,0]>0)),1,w); return mix(T('#37323b',n),T('#ffffff',n),w)
def sakura(p,q,part,s):
    n=len(p); c=mix(T('#ffa3c4',n),T('#fff2f7',n),belly(p,q,part,s,.03,.15,.18,.03)); a=np.arctan2(q[:,2]-.2,q[:,1]); r=np.hypot(q[:,2]-.2,q[:,1]); return mix(c,T('#ff4f92',n),HD(part)*(q[:,0]>0)*st(r-.055*(.55+.45*np.abs(np.cos(a*2.5+.0))),.006,-.004))
def starb(p,q,part,s):
    n=len(p); c=mix(T('#2f9fe8',n),T('#b9f3ff',n),st(p[:,2]+noise(p,9)*.05,.05,s.bz+.35)); c=mix(c,T('#f3c9ff',n),np.where(part=='ear',st(p[:,2],s.H[2]+.45,s.H[2]+.75),0)); return mix(c,T('#ffffff',n),belly(p,q,part,s,.04,.16,.18,.05))
# birds
def bird(c,w,b,face=None,cap=None,bib=None,cheek=None,tail=None,bars=None):
    def f(p,q,part,s):
        n=len(p); hd=part=='head'; o=T(c,n); o=mix(o,T(b,n),np.where(part=='body',st(p[:,0]*.9-(p[:,2]-s.bz)*.5-np.abs(p[:,1])*.35+noise(p,18)*.02,.0,.1),0)); 
        if face: o=mix(o,T(face,n),np.where(hd,st(np.linalg.norm((q-V(.26,0,-.04))/V(1,1.15,.95),axis=1)+noise(p,24)*.01,.27,.21),0))
        if cap: o=mix(o,T(cap,n),np.where(hd|(part=='ear'),st(q[:,2]-.12*np.abs(q[:,1])+noise(p,22)*.01,.1,.14),0))
        if bib: o=mix(o,T(bib,n),np.where((part=='body')|hd,st(np.linalg.norm((p-V(.3,-.05,s.bz+.04))/V(1.2,1.2,.75),axis=1),.24,.17)*(q[:,2]<-.17),0))
        if cheek:
            for sg in(-1,1): o=mix(o,T(cheek,n),np.where(hd,st(np.linalg.norm(q-V(.17,sg*.215,-.09),axis=1),.075,.05),0))
        if bars: r=np.random.RandomState(2); cs=np.c_[r.uniform(-.4,.4,420),r.uniform(-.4,.4,420),r.uniform(.15,1.2,420)]; o=mix(o,T(bars,n),seeds(p,cs,.03,.003)*np.where(hd,q[:,2]>.08,.85))
        o=np.where((part=='wing')[:,None],T(w,n),o); o=np.where((part=='tail')[:,None],T(tail or w,n),o); return o
    return f
def phx(p,q,part,s):
    n=len(p); c=mix(T('#e8241c',n),T('#ffb52a',n),st(p[:,2]+noise(p,12)*.04,s.bz-.2,s.bz+.35)); c=mix(c,T('#fff1b0',n),np.where(part=='head',st(np.linalg.norm((q-V(.27,0,-.05))/V(1,1.2,1),axis=1),.24,.16),0)); R=np.array([C(x) for x in['#ff3b3b','#ff9a1f','#ffe52e','#3fd873','#2fb4ff','#9a5cff']]); u=np.clip((p[:,1]+.13)/.26,0,.999)*5; i=u.astype(int); rb=R[i]*(1-(u-i))[:,None]+R[i+1]*(u-i)[:,None]; c=np.where((part=='tail')[:,None],rb,c); 
    return np.where((part=='wing')[:,None],mix(T('#ff4a1c',n),T('#ffd23f',n),st(noise(p,20)+(s.bz-p[:,2])*6,-.6,1.)),c)
# what the grown ones wear
def bow(col):
    def f(s,mat,ball,tube,addmesh):
        m=mat('bow',C(col),.35,.3); c=s.front(-.19,.2)[0]+V(.03,0,.03); 
        for sg in(-1,1): ball(s.world(c+V(.0,sg*.06,.015))[0],(.03*s.hs,.062*s.hs,.045*s.hs),m,None,s.R@rot(0,0,sg*.35),20)
        ball(s.world(c+V(.012,0,.005))[0],(.03,.026,.03),m,None,s.R,16)
    return f
def flower(col):
    def f(s,mat,ball,tube,addmesh):
        m=mat('fl',C(col),.5,.1,sss=.2); c=s.front(-.19,.2)[0]+V(.035,0,.02)
        for i in range(5): a=i*2*math.pi/5+.3; ball(s.world(c+V(0,math.cos(a)*.045,math.sin(a)*.045))[0],(.014*s.hs,.036*s.hs,.03*s.hs),m,None,s.R@rot(0,0,a),16)
        ball(s.world(c+V(.012,0,0))[0],(.02,.022,.022),mat('fc',C('#ffc93a'),.4),None,s.R,12)
    return f
def crown(col):
    def f(s,mat,ball,tube,addmesh):
        g=mat('gold',C('#ffb52e'),.2,metal=1); j=mat('gem',C(col),.05,1); top=.285 if s.c['kind']!='bird' else .27; n=60; a=np.linspace(0,2*np.pi,n,endpoint=False); v=[];r=.105
        for k,(z,rr) in enumerate([(0,r),(1,r*1.22),(1,r*1.16),(0,r*.94)]): h=np.where(z,.05+.055*np.abs(np.cos(a*2.5))**1.6,0); v.append(np.stack([np.cos(a)*rr,np.sin(a)*rr,h+top-.012],1))
        v=np.concatenate(v); f=[(k*n+i,k*n+(i+1)%n,((k+1)%4)*n+(i+1)%n,((k+1)%4)*n+i) for k in range(4) for i in range(n)]; addmesh(s.world(v),np.array(f),g)
        for i in range(5): t=i*2*math.pi/5; ball(s.world(V(math.cos(t)*r*1.2,math.sin(t)*r*1.2,top+.098))[0],(.016,)*3,g,None,np.eye(3),12); t+=math.pi/5; ball(s.world(V(math.cos(t)*r*1.08,math.sin(t)*r*1.08,top+.018))[0],(.017,)*3,j,None,np.eye(3),12)
    return f
D=dict(kind='dog',scale=1.74,cz=.7,ear='up',iris='#7a4420',inner='#f3c3b0',muz=(.27,.112,.092,-.105),nosew=.055)
K=dict(kind='cat',scale=1.74,cz=.7,ear='cat',tail='long',inner='#f2b3a8',nose='#e8808a',nosew=.036,muz=(.225,.085,.075,-.105),pupil=.52,eye=(.203,.158,-.012,.108))
B=dict(kind='bun',ear='bun',tail='cot',inner='#f7b4b9',nose='#f08a9c',nosew=.034,muz=(.21,.085,.08,-.11),fluff=.25,long=.9,leg=.82,eye=(.182,.182,.0,.104),pupil=.66,cz=.86,scale=1.95)
R=dict(kind='bird',iris='#5a3216',pupil=.75,scale=1.55,cz=.55,cx=-.03)
ALL={
1:dict(D,tail='curl',paint=shiba,collar='#d3263f'),2:dict(D,ear='flop',tail='up',paint=beagle,collar='#2f78d0'),3:dict(D,ear='puff',tail='pom',paint=solid('#b8733f'),fluff=.85,curly=1,collar='#1f9a74',eye=(.225,.145,-.015,.1)),
4:dict(D,tail='brush',paint=husky,iris='#35a4f0',collar='#d3263f',fluff=.2,pupil=.45,extra=bow('#e8447e')),5:dict(D,ear='big',tail='cot',leg=.6,long=1.14,paint=corgi,collar='#2f78d0',extra=bow('#e8447e')),
6:dict(D,ear='small',tail='pom',paint=solid('#ffffff'),fluff=1.25,muz=(.24,.09,.08,-.105),collar=None,extra=flower('#ff8fb8')),7:dict(D,ear='flop',tail='up',paint=dalm,collar='#d3263f',extra=flower('#ff8fb8')),8:dict(D,tail='brush',paint=sun,iris='#ff7a1c',inner='#ffd9a0',fluff=.95,pupil=.45,extra=crown('#ff2f5a')),
11:dict(K,paint=tabby('#ea963d','#b4571a','#fff2df'),iris='#6fae3c',collar='#2f78d0'),12:dict(K,paint=solid('#28252e'),iris='#ffc21f',inner='#b8707e',nose='#3a3038',collar='#d3263f',line='#0d0a10',rim='#0d0a10',wh=1),13:dict(K,paint=tabby('#a6adb8','#5b6472','#ffffff'),iris='#5db06a',collar='#8a5cd8'),
14:dict(K,paint=calico,iris='#c98a1e',collar='#d3263f',extra=bow('#e8447e')),15:dict(K,paint=siam,iris='#2f9cf5',inner='#7a5348',nose='#3a2622',collar='#2f78d0',pupil=.42,extra=bow('#e8447e')),16:dict(K,ear='small',tail='brush',paint=solid('#ffffff'),iris='#3fa4f0',fluff=1.1,pupil=.45,extra=flower('#ff8fb8')),17:dict(K,ear='fold',paint=tabby('#b7a897','#85735f','#fffaf2',.05,.19),iris='#e8961e',collar='#1f9a74',fluff=.2,extra=flower('#ff8fb8')),
18:dict(K,tail='brush',paint=moon,iris='#ffd02e',inner='#ffa8e8',fluff=.75,nose='#ff8fd0',pupil=.42,extra=crown('#b04aff')),
21:dict(B,paint=solid('#ffffff'),iris='#d8385f',collar='#d3263f'),22:dict(B,paint=solid('#a9713f','#f3dcbc'),iris='#5a3216',collar='#1f9a74'),23:dict(B,paint=solid('#939ba8','#f4f6fa'),iris='#4a5668',collar='#8a5cd8'),24:dict(B,ear='lop',paint=solid('#eac48c','#fff8ea'),iris='#6b3a1a',collar='#2f78d0',cz=.76,scale=1.85,extra=bow('#e8447e')),25:dict(B,paint=dutch,iris='#6b3a1a',collar='#d3263f',extra=bow('#e8447e')),
26:dict(B,ear='tuft',paint=solid('#fff6e8','#ffffff'),iris='#7a4a2e',fluff=1.25,extra=flower('#ff8fb8')),27:dict(B,paint=sakura,iris='#d83a80',inner='#ff86b0',collar='#ffffff',extra=flower('#ffffff')),28:dict(B,paint=starb,iris='#8a4cf0',inner='#ffb8ea',fluff=.8,pupil=.5,extra=crown('#3fb4ff')),
31:dict(R,paint=bird('#a8703f','#7a4a26','#fdeed6',face='#fdeed6',cap='#80502a'),beak='#e8a040'),32:dict(R,paint=bird('#58c03e','#2f9a3e','#b9ec66',cap='#f0483a'),hook=1,beak='#f58a4a'),33:dict(R,paint=bird('#3f9cec','#1f6fc8','#ffffff',face='#ffffff',cap='#2f86dc',bib='#ff9a5a')),
34:dict(R,paint=bird('#b9bec9','#8d94a3','#eceef3',face='#ffe35a',cheek='#ff6a3a'),hook=1,beak='#c9a98a',crest=['#ffe35a','#ffd02e'],extra=None),35:dict(R,paint=bird('#58b848','#2f9450','#ffd84a',face='#ff8048',tail='#2f8fd0'),hook=1,beak='#e8484a'),
36:dict(R,paint=bird('#ffffff','#f2f4f8','#ffffff',bars='#79808f'),hook=1,beak='#4a4654',iris='#ffb81e',pupil=.45,horn=1,eye=(.175,.142,.0,.1),foot='#8d94a3',taill=.24),37:dict(R,paint=bird('#ff9fc2','#f2689c','#fff4f8',face='#fff4f8',cheek='#ff6a9a'),beak='#ffb23a',crest=['#ff5f9a','#ffb8d4'],iris='#8a2f5c'),
38:dict(R,paint=phx,iris='#8a2fe0',pupil=.5,beak='#ffc02e',taill=.52,crest=['#ff4a4a','#ffc02e','#3fc8ff','#b06aff','#ff8fe0'],extra=crown('#ff3fb0'))}

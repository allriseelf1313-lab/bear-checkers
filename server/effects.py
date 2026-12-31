"""The five legendary effects (fx29 to fx33): takes the green out of the painted picture and cuts it into the moving pieces, one sheet each: wear/fx<n>.webp.
   python3 server/effects.py picture.webp   (from the folder of the site; needs numpy, scipy and pillow); prints the table GREAT for fx.js."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
src={}
P=sys.argv[1]
a=np.asarray(Image.open(P).convert('RGB')).astype(float); bg=np.median(a[:8].reshape(-1,3),0)
# x0,y0,x1,y1, colour of its light, how much of red and blue the green may reach
E={29:(0,0,600,445,(255,205,110),(.72,.28)),30:(600,0,1175,445,(172,112,255),(.5,.5)),31:(1190,0,1774,440,(110,195,255),(.25,.75)),32:(230,440,880,887,(200,130,255),(.3,.7)),33:(905,440,1520,887,(255,205,120),(.7,.3))}
for n,(x0,y0,x1,y1,pal,(wr,wb)) in E.items():
    c=a[y0:y1,x0:x1]; R,G,B=c[...,0],c[...,1],c[...,2]
    lim=wr*R+wb*B; m=np.maximum(lim,np.minimum(R,B))
    al=1-np.clip((G-np.maximum(R,B))/(bg[1]-max(bg[0],bg[2])),0,1); al=np.clip((al-.045)/.955,0,1)
    f=(c-(1-al)[...,None]*bg)/np.maximum(al,.02)[...,None]; f=np.clip(f,0,255)
    r,g,b=f[...,0],f[...,1],f[...,2]; f[...,1]=np.minimum(g,wr*r+wb*b)
    if n==30: f[...,0]=np.maximum(f[...,0],.64*f[...,2]); f[...,1]=np.minimum(f[...,1],np.maximum(.86*f[...,0],f[...,0]-(255-f[...,0])*.3))
    mx=np.maximum(f.max(2),1); k=np.clip((1-al)*3.2,0,1); q=1+(255/mx-1)*k; f=np.clip(f*q[...,None],0,255); al2=al*(1/q)**.75
    p=np.array(pal,float); t=np.clip((1-al)*1.35-.1,0,1)[...,None]*(.85 if n!=32 else .55); f=f*(1-t)+p*t
    if n==30: al2=al2*np.where(al<.5,.55+.9*al,1)
    o=np.dstack([f,al2*255]).round().astype(np.uint8); src[n]=o.astype(float)
# the pieces
OFF={29:(0,0),30:(600,0),31:(1190,0),32:(230,440),33:(905,440)}
C={29:(303,366),30:(875,372),31:(1499,366),32:(569,787),33:(1221,806)}
def mask(n,polys,blur=1.6):
    h,w=src[n].shape[:2]; m=Image.new('L',(w,h)); d=ImageDraw.Draw(m); ox,oy=OFF[n]
    for p in polys:
        if len(p)==3: x,y,r=p; d.ellipse((x-ox-r,y-oy-r,x-ox+r,y-oy+r),fill=255)
        elif len(p)==4 and not isinstance(p[0],tuple): d.rectangle((p[0]-ox,p[1]-oy,p[2]-ox,p[3]-oy),fill=255)
        else: d.polygon([(a-ox,b-oy) for a,b in p],fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur))).astype(float)/255
def ramp(n,y0,y1): # 0 above y0, 1 below y1
    h,w=src[n].shape[:2]; y=np.arange(h)+OFF[n][1]; t=np.clip((y-y0)/(y1-y0),0,1); return np.repeat((t*t*(3-2*t))[:,None],w,1)
def piece(n,m,warp=None):
    a=src[n].copy(); a[...,3]*=m; ox,oy=OFF[n]; X0,Y0=ox-C[n][0],oy-C[n][1]
    if warp: a,X0,Y0=warp(a,X0,Y0)
    q=a[...,3]>7; ys=np.where(q.any(1))[0]; xs=np.where(q.any(0))[0]; y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1
    return a[y0:y1,x0:x1],X0+x0,Y0+y0
def solid(p,a=.34,b=.5): p[0][...,3]=np.clip((p[0][...,3]/255-a)/b,0,1)*255; return p
def tall(n,y0,y1,f,shift=0,s0=None,s1=None): # rows from y0 to y1 of the picture are stretched f times, smoothly; what is above goes up, and moves aside by shift
    def go(a,X0,Y0):
        h,w=a.shape[:2]; oy=OFF[n][1]; ys=np.arange(h)+oy; t=np.clip((ys-y0)/(y1-y0),0,1); g=1+(f-1)*np.sin(np.pi*t)**1.0*np.pi/2*((ys>=y0)&(ys<=y1)); pos=np.cumsum(g); H=int(np.ceil(pos[-1])); q=np.interp(np.arange(H),pos,np.arange(h)); i=np.clip(q.astype(int),0,h-2); r=(q-i)[:,None,None]
        p=a.copy(); p[...,:3]*=p[...,3:]/255; o=p[i]*(1-r)+p[i+1]*r
        pad=abs(shift); o=np.pad(o,((0,0),(pad,pad),(0,0)))
        if shift:
            sy=np.interp(np.arange(H),pos,ys); u=np.clip((s1-sy)/(s1-s0),0,1); u=u*u*(3-2*u)
            for k in range(H):
                d=u[k]*shift; j=int(np.floor(d)); e=d-j; o[k]=np.roll(o[k],j,0)*(1-e)+np.roll(o[k],j+1,0)*e
        o[...,:3]/=np.maximum(o[...,3:]/255,1e-3); return np.clip(o,0,255),X0-pad,Y0-(H-h)
    return go
def fill(p,s=9,q=1): # closes the holes that other pieces left, with what is round them
    a=p[0]; w=(a[...,3]/255); hole=p[3]; g=lambda v: gaussian_filter(v*1.,s)
    k=g(1-hole)+1e-3; A=g(w*(1-hole))/k; c=[g(a[...,i]*w*(1-hole))/np.maximum(g(w*(1-hole)),1e-3) for i in range(3)]; h=hole[...,None]; o=np.dstack(c+[np.minimum(A,1)*255*q]); a[:]=np.dstack([np.where(hole>.02,o[...,i]*np.minimum(1,hole*1.2)+a[...,i]*(1-np.minimum(1,hole*1.2)),a[...,i]) for i in range(4)]); return p[:3]
def holes(n,p,m): # the same part of a mask as the piece has of the picture
    X,Y=p[1]+C[n][0]-OFF[n][0],p[2]+C[n][1]-OFF[n][1]; h,w=p[0].shape[:2]; return (*p,m[Y:Y+h,X:X+w].copy())
P={}
# 29 the angel
hal=mask(29,[(108,0,497,205),(288,195,318,285)],5)*(1-mask(29,[(0,60,150,330),(455,60,600,330)],3)*np.clip(1-ramp(29,95,96),0,1)*0)
wing=[(18,150),(30,88),(60,120),(120,165),(180,212),(192,240),(188,262),(240,268),(226,304),(130,304),(60,262),(28,215)]
P[29]={'floor':piece(29,ramp(29,300,345)*(1-mask(29,[(0,270,85,330),(495,280,600,335)]))),
 'halo':piece(29,mask(29,[(150,0,455,185),(108,35,497,118),(288,180,318,285)],3)*(1-mask(29,[[(0,60),(118,140),(190,212),(190,330),(0,330)],[(600,60),(488,140),(414,212),(414,330),(600,330)]],3))),
 'wing':piece(29,mask(29,[wing],2)),
 'f0':piece(29,mask(29,[(28,272,80,326)])),'f1':piece(29,mask(29,[(494,283,541,334)])),'f2':piece(29,mask(29,[(530,214,582,263)]))}
# 30 the dragon
rib=[(762,146),(735,152),(660,188),(628,238),(650,290),(700,296),(800,276),(900,262),(960,250),(1040,222),(1110,186),(1156,132),(1130,140),(1040,180),(960,212),(900,230),(800,250),(710,252),(684,236),(700,196)]
P[30]={'floor':piece(30,np.maximum(ramp(30,325,355),mask(30,[[(1000,330),(1050,300),(1080,225),(1130,225),(1175,300),(1175,440),(1000,440)]],4))),
 'dragon':piece(30,(1-ramp(30,285,345))*(1-mask(30,[rib,[(1048,320),(1075,215),(1175,120),(1175,360),(1040,360)]],1.5))*(1-mask(30,[(600,0,752,226),(600,206,890,292),(600,290,684,360)],2)),tall(30,215,335,2.45,-96,205,335)),
 'rib':piece(30,mask(30,[rib],1.5))}
# 31 the moon over the lotus pond
bf=[[(1594,48),(1680,58),(1676,122),(1600,112)],(1284,108,1354,162),(1552,200,1612,247)]; lot=[[(1268,285),(1300,262),(1355,248),(1410,262),(1434,300),(1400,345),(1355,352),(1300,345)],[(1598,335),(1655,306),(1722,340),(1700,388),(1620,388)],[(1636,205),(1682,176),(1716,205),(1700,240),(1650,238)]]
pet=(1234,132,1280,178); moon=(1488,106,101)
P[31]={'floor':piece(31,ramp(31,318,350)*(1-mask(31,lot))),'moon':piece(31,mask(31,[moon],1.2)),
 'l0':piece(31,mask(31,[lot[0]])),'l1':piece(31,mask(31,[lot[1]])),'l2':piece(31,mask(31,[lot[2]])),'b0':piece(31,mask(31,[bf[0]])),'b1':piece(31,mask(31,[bf[1]])),'pet':piece(31,mask(31,[pet])),
 'rib':piece(31,(1-ramp(31,318,350))*ramp(31,55,75)*(1-mask(31,[moon]+bf+lot+[pet],2))*(1-.75*mask(31,[(1395,185,1610,340)],14)),tall(31,130,330,1.75))}
# 32 the pixel heart
w0=[(317,512),(480,464),(482,546),(322,594)]; w1=(740,666,852,728); hrt=(511,514,627,602); cur=[(717,594),(760,604),(792,640),(790,674),(760,674),(738,656),(722,640)]; bar=(700,464,740,592)
P[32]={'floor':piece(32,ramp(32,728,765)),'w0':piece(32,mask(32,[w0])),'w1':piece(32,mask(32,[w1])),'heart':piece(32,mask(32,[hrt])),'cur':piece(32,mask(32,[cur])),
 'rib':piece(32,(1-ramp(32,728,765))*(1-mask(32,[w0,w1,hrt,cur,(640,550,705,620)],2))*(1-.6*mask(32,[(440,600,700,770)],16))*ramp(32,500,540),tall(32,545,745,1.5))}
# 33 the clock
hg=(1164,556,1298,760); s0=[(955,470),(1086,470),(1086,590),(1040,640),(990,664),(950,664)]; s1=[(1392,440),(1442,440),(1442,560),(1490,560),(1490,705),(1440,705),(1430,560),(1392,520)]; g=(1408,718,34)
rb=[(1492,478),(1440,470),(1380,508),(1448,494),(1462,508),(1380,560),(1290,612),(1200,652),(1080,696),(960,730),(944,722),(985,672),(1060,628),(1100,600),(1060,612),(960,665),(918,712),(924,742),(975,752),(1090,716),(1220,672),(1310,632),(1400,580),(1470,530)]
P[33]={'floor':piece(33,ramp(33,748,785)),'dial':piece(33,mask(33,[(1226,606,180)],3)*(1-ramp(33,735,768))*(1-mask(33,[hg,rb],1.5))),'hg':piece(33,mask(33,[[(1166,560),(1294,560),(1292,582),(1280,600),(1276,630),(1236,662),(1284,705),(1284,736),(1296,744),(1296,760),(1168,760),(1168,744),(1182,736),(1182,705),(1226,662),(1186,630),(1178,600),(1168,582)]],1.2)),'gear':piece(33,mask(33,[g])),
 'st0':piece(33,mask(33,[[(955,440),(1086,440),(1086,590),(1030,600),(1030,690),(955,690)]])*(1-mask(33,[rb,(1052,560,1090,600)]))),'st1':piece(33,mask(33,[(1434,528,1488,706)])*(1-mask(33,[rb]))),'rib':piece(33,mask(33,[rb],1.5))}
for n,ks in {29:['wing','f0','f1','f2'],31:['l0','l1','l2','b0','b1','pet'],32:['heart','cur'],33:['gear']}.items():
    for k in ks: solid(P[n][k])
for n,k,a,b in [(31,'rib',.3,.45),(32,'rib',.36,.4),(30,'dragon',.2,.4),(30,'rib',.2,.4),(33,'hg',.12,.3),(33,'st0',.25,.4),(33,'st1',.25,.4)]: solid(P[n][k],a,b)
P[31]['floor']=fill(holes(31,P[31]['floor'],mask(31,lot)*ramp(31,318,350)),12); P[33]['dial']=fill(holes(33,P[33]['dial'],mask(33,[hg,rb],1.5)*mask(33,[(1226,606,150)],6)),16,.3)
T={}
for n,ps in P.items():
    W=max(620,max(p[0].shape[1] for p in ps.values())+4); x=y=2; rh=0; at={}
    for k,(a,X,Y) in sorted(ps.items(),key=lambda q:-q[1][0].shape[0]):
        h,w=a.shape[:2]
        if x+w+2>W: x=2; y+=rh+4; rh=0
        at[k]=(x,y,w,h,int(round(X)),int(round(Y))); x+=w+4; rh=max(rh,h)
    O=np.zeros((y+rh+2,W,4),np.uint8)
    for k,(a,X,Y) in ps.items(): u,v,w,h=at[k][:4]; O[v:v+h,u:u+w]=a.round()
    Image.fromarray(O,'RGBA').save(f'{'wear'}/fx{n}.webp',quality=86,alpha_quality=90,method=6); T[n]={k:at[k] for k in ps}
print(json.dumps(T,separators=(',',':')))

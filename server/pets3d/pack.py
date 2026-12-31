"""Puts the rendered pictures together: pet/<number>-<age>.webp (4 by 4 poses), pet/t<number>-<age>.webp (for lists) and the places. Run after all.py: python pack.py [folder of the site]"""
from PIL import Image
import os,sys
from concurrent.futures import ProcessPoolExecutor
R=(sys.argv[1] if len(sys.argv)>1 else '/home/user/bear-checkers-repo')+'/pet/'; N=['open','closed','talk','smile','happy','sad','sleep']+['w%d'%i for i in range(8)]; F=['baby','teen','big','full']
def one(q):
    i,st=q; f=F[st-1]; P=[f'p/{i}_{f}_{n}.png' for n in N]
    if not all(map(os.path.exists,P)): return 0
    if os.path.exists(R+f'{i}-{st}.webp') and os.path.getmtime(R+f'{i}-{st}.webp')>max(map(os.path.getmtime,P)): return 1
    I=[Image.open(p).convert('RGBA') for p in P]; z=I[0].width; S=Image.new('RGBA',(4*z,4*z))
    for k,m in enumerate(I): S.paste(m,(k%4*z,k//4*z))
    S.save(R+f'{i}-{st}.webp',quality=80,alpha_quality=85,method=5)
    m=I[0]; b=m.getchannel('A').point(lambda v:255*(v>30)).getbbox(); s=max(b[2]-b[0],b[3]-b[1])+8; cx=(b[0]+b[2])//2; y=b[3]+4; q=m.crop((cx-s//2,y-s,cx-s//2+s,y)); e=int(144*[0,.66,.78,.9,1][st]); T=Image.new('RGBA',(144,144)); T.paste(q.resize((e,e),Image.LANCZOS),((144-e)//2,144-e)); T.save(R+f't{i}-{st}.webp',quality=86,method=6); return 1
if __name__=='__main__':
    for n in ('garden','beach','snow','sakura','camp'):
        if not os.path.exists(R+f's_{n}.webp'): Image.open(f's_{n}.png').convert('RGB').save(R+f's_{n}.webp',quality=82,method=6)
    J=[(k*10+j,st) for k in range(4) for j in range(1,9) for st in (1,2,3,4)]
    with ProcessPoolExecutor(2) as E: r=list(E.map(one,J))
    print(sum(r),'of',len(J),'missing',[j for j,x in zip(J,r) if not x][:12])

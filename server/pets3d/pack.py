from PIL import Image
import os,sys
R='/home/user/bear-checkers-repo/pet/'; os.makedirs(R,exist_ok=True); N=['open','w0','w1','w2','w3','closed','happy','sad','sleep']; O=['adult_'+n for n in N]+['baby_'+n for n in N if n[0]!='w']+['teen_'+n for n in N]; miss=0; tot=0
for i in [k*10+j for k in range(4) for j in range(1,9)]:
    S=Image.new('RGBA',(6*288,4*288)); g=lambda n:(f'o/{i}_{n}.png' if os.path.exists(f'o/{i}_{n}.png') else None)
    for k,n in enumerate(O):
        p=g(n)
        if not p: miss+=1; p=g('adult_open') or 'o/1_adult_open.png'
        S.paste(Image.open(p).convert('RGBA'),(k%6*288,k//6*288))
    S.save(R+f'{i}.webp',quality=84,alpha_quality=88,method=5); tot+=os.path.getsize(R+f'{i}.webp')
    for st,f in((1,'baby'),(2,'teen'),(3,'adult')):
        m=Image.open(g(f+'_open') or g('adult_open') or 'o/1_adult_open.png').convert('RGBA'); b=m.getchannel('A').point(lambda v:255*(v>30)).getbbox(); s=max(b[2]-b[0],b[3]-b[1])+8; cx=(b[0]+b[2])//2; y=b[3]+4; q=m.crop((cx-s//2,y-s,cx-s//2+s,y)); z=[0,.72,.88,1][st]; e=int(144*z); T=Image.new('RGBA',(144,144)); T.paste(q.resize((e,e),Image.LANCZOS),((144-e)//2,144-e)); T.save(R+f't{i}-{st}.webp',quality=86,method=6)
for k in range(4):
    for t in range(4):
        if os.path.exists(f'e{k}{t}.png'): Image.open(f'e{k}{t}.png').save(R+f'e{k}{t}.webp',quality=88,method=6)
for n in('bf','bw','ball'): Image.open(n+'.png').save(R+n+'.webp',quality=88,method=6)
for n in(0,1): Image.open(f'room{n}.png').convert('RGB').save(R+f'room{n}.webp',quality=86,method=6)
print('missing',miss,'KB',tot//1024)

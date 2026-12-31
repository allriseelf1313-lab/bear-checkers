import sys,os; sys.path.insert(0,'.')
# Every picture of every pet, four of these side by side (python all.py 0 .. 3). A form has 15: open, closed, talk, smile, happy, sad, sleep and 8 steps.
from kinds import *
k=int(sys.argv[1]); os.makedirs('p',exist_ok=True)
N=['open','closed','talk','smile','happy','sad','sleep']+['w%d'%i for i in range(8)]
I=[1,13,22,31]+[i for i in ALL if i not in(1,13,22,31)]
J=[(i,f,n) for i in I for f in('full','big','teen','baby') for n in N]
for i,form,n in J[k::4]:
    p=f'p/{i}_{form}_{n}.png'
    if os.path.exists(p): continue
    w=int(n[1]) if n[0]=='w' else None
    render_beast(dict(ALL[i]),form,'open' if w is not None else n,w,p+'.t.png',320 if form in('full','big') else 288,12,.6); os.rename(p+'.t.png',p)

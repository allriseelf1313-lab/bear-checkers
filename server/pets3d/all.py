import sys,os; sys.path.insert(0,'.')
from kinds import *
k=int(sys.argv[1]); os.makedirs('o',exist_ok=True)
F=[('adult','open',None)]+[('adult','open',w) for w in range(4)]+[('adult',m,None) for m in('closed','happy','sad','sleep')]
F+=[('baby',m,None) for m in('open','closed','happy','sad','sleep')]+[('teen','open',None)]+[('teen','open',w) for w in range(4)]+[('teen',m,None) for m in('closed','happy','sad','sleep')]
J=[(i,*f) for f in F for i in ALL]
for i,form,mood,w in J[k::4]:
    p=f'o/{i}_{form}_{mood if w is None else "w%d"%w}.png'
    if os.path.exists(p) or any(q.startswith(os.path.basename(p)) for q in os.listdir('o')): continue
    render_beast(dict(ALL[i]),form,mood,w,p+'.t.png',288,12,.6); os.rename(p+'.t.png',p)

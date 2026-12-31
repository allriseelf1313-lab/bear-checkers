"""Gives every file the mark of its own contents, so that an update only makes browsers fetch what really changed.
   python3 server/stamp.py 20261231-71   (the number of the update: goes to version.txt and to the page)
A mark of ten figures is the start of the file's SHA-256: sw.js checks it. A mark that begins with g stands for a whole folder of pictures."""
import hashlib, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); ver = sys.argv[1]; assert re.fullmatch(r'\d{8}-\d+', ver)
one = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()[:10]
def folder(*ds):
    h = hashlib.sha256()
    for d in ds:
        for f in sorted(os.listdir(d)): h.update(f.encode()); h.update(open(os.path.join(d, f), 'rb').read())
    return 'g' + h.hexdigest()[:9]
read = lambda f: open(f, encoding='utf-8').read()
def write(f, s):
    if s != read(f): open(f, 'w', encoding='utf-8').write(s)
def put(f, pat, v):
    s, n = re.subn(pat, lambda m: m.group(1) + v + m.group(2), read(f)); assert n, (f, pat); write(f, s)
wear, spa, pet, home = folder('wear'), folder('spa', 'wear'), folder('pet'), folder('home')
put('outfit.js', r"(VER = ')[^']+(')", wear); put('hair.js', r"(VER = ')[^']+(')", wear); put('spa.js', r"(\bv:')[g\d][\w-]+(')", spa); put('pets.js', r"(VER = ')[^']+(')", pet); put('game.js', r"(Home\(calm, ')[^']+(')", home)
marks = lambda f, pat: write(f, re.sub(pat, lambda m: f'{m.group(1)}?v={one(m.group(1))}', read(f)))
marks('style.css', r'((?:home|wear)/[\w-]+\.webp)(?:\?v=[\w-]+)?')
JS = r'((?<![\w/.-])[a-z][\w.-]*\.js)\?v=[\w-]+'
for f in ('net.js', 'frames.js', 'topup.js'): marks(f, JS) # what these fetch by themselves changes first
for f in ('index.html', 'owner.html'): marks(f, r'((?<![\w/.-])(?:[a-z][\w.-]*\.js|style\.css))\?v=[\w-]+')
marks('index.html', r'(?<=src=")(home/[\w-]+\.webp)(?:\?v=[\w-]+)?')
put('index.html', r'(data-v=")[^"]+(")', ver); open('version.txt', 'w').write(ver + '\n')

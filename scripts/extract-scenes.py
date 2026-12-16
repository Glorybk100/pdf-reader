# Dev-only: pulls the animated SVG scenes out of the design canvas pages into src/features/home/scenes.ts
import json, re, sys, glob, os
src = sys.argv[1]
names = {'Rainy': ('rainyNook', 'Rainy nook'), 'Sunny': ('sunnyWindow', 'Sunny window'), 'Cabin': ('cabin', 'Snowy cabin'), 'Night': ('nightHill', 'Night hill'), 'Cafe': ('cafe', 'Café corner'), 'Library': ('libraryTower', 'Library tower'), 'Seaside': ('seaside', 'Seaside'), 'Garden': ('garden', 'Garden')}
out = {}
for f in sorted(glob.glob(os.path.join(src, 'Scene*.dc.html'))):
    k = os.path.basename(f)[5:-8]
    if k not in names: continue
    s = open(f).read()
    css = s[s.index('<style>') + 7:s.index('</style>')].replace('body{margin:0}', '').replace('button{font-family:inherit}', '').strip()
    i = s.index('<svg width="390"')
    j = s.index('</svg>', i) + 6
    svg = s[i:j]
    m = re.match(r'<svg width="390" height="(\d+)" viewBox="0 0 390 (\d+)"', svg)
    h = int(m.group(2))
    svg = re.sub(r'^<svg width="390" height="\d+"', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice"', svg)
    out[names[k][0]] = {'name': names[k][1], 'height': h, 'css': css, 'svg': svg}
order = ['rainyNook', 'sunnyWindow', 'cabin', 'nightHill', 'cafe', 'libraryTower', 'seaside', 'garden']
with open('src/features/home/scenes.ts', 'w') as w:
    w.write('// Generated from the design canvas by scripts/extract-scenes.py. Animated with CSS inside a WebView.\n')
    w.write('export type Scene = { name: string; height: number; css: string; svg: string };\n')
    w.write('export const SCENES: Record<string, Scene> = ' + json.dumps({k: out[k] for k in order if k in out}, ensure_ascii=False, indent=1) + ';\n')
    w.write('export const SCENE_IDS = Object.keys(SCENES);\n')
print(list(out))
